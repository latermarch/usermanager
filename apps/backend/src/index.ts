import express from 'express';
import cors from 'cors';
import { z } from 'zod';
import { prisma } from './db.js';
import { env } from './env.js';
import { createAlipayPagePayUrl, isAlipayConfigured, verifyAlipayNotify } from './alipay.js';
import { AuthedRequest, hashPassword, requireAuth, signToken, verifyPassword } from './auth.js';

const app = express();

app.use(cors({ origin: env.frontendUrl, credentials: true }));
app.use(express.json());
app.use(express.urlencoded({ extended: false }));

function orderNo(): string {
  const rand = Math.random().toString(36).slice(2, 8).toUpperCase();
  return `UC${Date.now()}${rand}`;
}

const registerSchema = z.object({
  email: z.string().email(),
  name: z.string().min(2).max(50),
  password: z.string().min(8).max(80)
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1)
});

app.get('/health', (_req, res) => {
  res.json({ ok: true, alipayMode: isAlipayConfigured() ? 'alipay' : 'mock' });
});

app.post('/api/auth/register', async (req, res) => {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });

  const existed = await prisma.user.findUnique({ where: { email: parsed.data.email } });
  if (existed) return res.status(409).json({ error: 'Email already registered' });

  const user = await prisma.user.create({
    data: {
      email: parsed.data.email,
      name: parsed.data.name,
      passwordHash: await hashPassword(parsed.data.password),
      points: 0,
      credits: 0,
      cloudGb: 0
    }
  });

  const token = signToken({ id: user.id, email: user.email, name: user.name });
  res.status(201).json({ token, user: safeUser(user) });
});

app.post('/api/auth/login', async (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });

  const user = await prisma.user.findUnique({ where: { email: parsed.data.email } });
  if (!user || !(await verifyPassword(parsed.data.password, user.passwordHash))) {
    return res.status(401).json({ error: 'Invalid email or password' });
  }

  const token = signToken({ id: user.id, email: user.email, name: user.name });
  res.json({ token, user: safeUser(user) });
});

app.get('/api/me', requireAuth, async (req: AuthedRequest, res) => {
  const user = await prisma.user.findUnique({ where: { id: req.user!.id } });
  if (!user) return res.status(404).json({ error: 'User not found' });
  res.json({
    user: safeUser(user),
    recommendations: [
      { name: 'Virbo', desc: 'Easily convert text into spokesperson videos in 120+ voices and languages.' },
      { name: 'HiPDF', desc: 'Free all-in-one online PDF tool.' },
      { name: 'Pixpic', desc: 'Create themed profile photos with AI.' },
      { name: 'Media.io', desc: 'Online video converter, editor and compressor.' },
      { name: 'Presentory', desc: 'Create impactful virtual presentations.' },
      { name: 'VirtuLook', desc: 'Fit products into saleable AI backgrounds.' }
    ]
  });
});

app.get('/api/products', requireAuth, async (_req, res) => {
  const products = await prisma.product.findMany({ where: { isActive: true }, orderBy: { priceCents: 'asc' } });
  res.json({ products });
});

app.get('/api/rewards', requireAuth, async (_req, res) => {
  const rewards = await prisma.reward.findMany({ where: { isActive: true }, orderBy: { pointsCost: 'desc' } });
  res.json({ rewards });
});

app.post('/api/rewards/:id/redeem', requireAuth, async (req: AuthedRequest, res) => {
  const reward = await prisma.reward.findUnique({ where: { id: req.params.id } });
  if (!reward || !reward.isActive) return res.status(404).json({ error: 'Reward not found' });

  const user = await prisma.user.findUnique({ where: { id: req.user!.id } });
  if (!user) return res.status(404).json({ error: 'User not found' });
  if (user.points < reward.pointsCost) return res.status(400).json({ error: 'Not enough points' });

  const updated = await prisma.$transaction(async (tx) => {
    await tx.pointLedger.create({
      data: { userId: user.id, change: -reward.pointsCost, reason: `Redeem ${reward.title}`, refNo: reward.id }
    });
    return tx.user.update({
      where: { id: user.id },
      data: {
        points: { decrement: reward.pointsCost },
        credits: { increment: reward.credits },
        cloudGb: { increment: reward.cloudGb }
      }
    });
  });

  res.json({ user: safeUser(updated) });
});

app.get('/api/orders', requireAuth, async (req: AuthedRequest, res) => {
  const orders = await prisma.order.findMany({
    where: { userId: req.user!.id },
    orderBy: { createdAt: 'desc' },
    include: { product: true }
  });
  res.json({ orders });
});

app.post('/api/payments/alipay/create', requireAuth, async (req: AuthedRequest, res) => {
  const schema = z.object({ productId: z.string() });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });

  const product = await prisma.product.findFirst({ where: { id: parsed.data.productId, isActive: true } });
  if (!product) return res.status(404).json({ error: 'Product not found' });

  const no = orderNo();
  const payUrl = createAlipayPagePayUrl({
    orderNo: no,
    subject: product.name,
    amountCents: product.priceCents
  });

  const order = await prisma.order.create({
    data: {
      orderNo: no,
      userId: req.user!.id,
      productId: product.id,
      amountCents: product.priceCents,
      payUrl
    },
    include: { product: true }
  });

  res.json({ order, payUrl, mode: isAlipayConfigured() ? 'alipay' : 'mock' });
});

app.post('/api/payments/alipay/notify', async (req, res) => {
  const params = req.body as Record<string, string>;
  if (!verifyAlipayNotify(params)) return res.status(400).send('failure');

  const tradeStatus = params.trade_status;
  const orderNo = params.out_trade_no;
  if (!orderNo || !['TRADE_SUCCESS', 'TRADE_FINISHED'].includes(tradeStatus)) return res.send('success');

  await markOrderPaid(orderNo, params.trade_no, params);
  res.send('success');
});

app.get('/api/mock-pay/:orderNo/complete', async (req, res) => {
  await markOrderPaid(req.params.orderNo, `MOCK-${Date.now()}`, { mock: 'true' });
  res.redirect(`${env.frontendUrl}/?paid=1`);
});

async function markOrderPaid(orderNo: string, providerTradeNo?: string, raw?: unknown) {
  const order = await prisma.order.findUnique({ where: { orderNo }, include: { product: true } });
  if (!order || order.status === 'PAID') return;

  await prisma.$transaction(async (tx) => {
    await tx.order.update({
      where: { id: order.id },
      data: {
        status: 'PAID',
        providerTradeNo,
        rawNotify: JSON.stringify(raw || {}),
        paidAt: new Date()
      }
    });
    await tx.user.update({
      where: { id: order.userId },
      data: {
        credits: { increment: order.product.credits },
        cloudGb: { increment: order.product.cloudGb },
        points: { increment: Math.floor(order.amountCents / 100) }
      }
    });
    await tx.pointLedger.create({
      data: {
        userId: order.userId,
        change: Math.floor(order.amountCents / 100),
        reason: `Purchase ${order.product.name}`,
        refNo: order.orderNo
      }
    });
  });
}

function safeUser(user: { id: string; email: string; name: string; points: number; credits: number; cloudGb: number; createdAt: Date }) {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    points: user.points,
    credits: user.credits,
    cloudGb: user.cloudGb,
    createdAt: user.createdAt
  };
}

app.listen(env.port, () => {
  console.log(`Backend listening on http://localhost:${env.port}`);
});
