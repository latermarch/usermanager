const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:4000';
const DEMO_MODE = import.meta.env.VITE_DEMO_MODE === 'true' || window.location.hostname.endsWith('github.io');

export type User = {
  id: string;
  name: string;
  email: string;
  points: number;
  credits: number;
  cloudGb: number;
};

export type Product = {
  id: string;
  name: string;
  description: string;
  type: string;
  credits: number;
  cloudGb: number;
  priceCents: number;
  validityDays: number;
};

export type Reward = {
  id: string;
  title: string;
  description: string;
  pointsCost: number;
  credits: number;
  cloudGb: number;
  scope: string;
};

export type Order = {
  id: string;
  orderNo: string;
  amountCents: number;
  status: string;
  createdAt: string;
  paidAt?: string;
  product: Product;
};

export async function api<T>(path: string, options: RequestInit = {}): Promise<T> {
  if (DEMO_MODE) return mockApi<T>(path, options);

  const token = localStorage.getItem('token');
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> | undefined)
  };
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${API_BASE}${path}`, { ...options, headers });
  const contentType = res.headers.get('content-type') || '';
  const payload = contentType.includes('application/json') ? await res.json() : await res.text();
  if (!res.ok) throw new Error(typeof payload === 'string' ? payload : payload.error || 'Request failed');
  return payload as T;
}

export const yuan = (cents: number) => `¥${(cents / 100).toFixed(2)}`;

const demoProducts: Product[] = [
  {
    id: 'prod-ai-300',
    name: '300 Filmora AI Credits',
    description: 'Filmora AI credits for desktop and web, valid for 1 month.',
    type: 'credits',
    credits: 300,
    cloudGb: 0,
    priceCents: 990,
    validityDays: 30
  },
  {
    id: 'prod-ai-1000',
    name: '1000 Filmora AI Credits',
    description: 'Best value AI credits pack, valid for 1 month.',
    type: 'credits',
    credits: 1000,
    cloudGb: 0,
    priceCents: 2990,
    validityDays: 30
  },
  {
    id: 'prod-cloud-10gb',
    name: '10 GB Cloud Storage',
    description: 'Extra cloud storage, valid for 1 month.',
    type: 'cloud',
    credits: 0,
    cloudGb: 10,
    priceCents: 590,
    validityDays: 30
  }
];

const demoRewards: Reward[] = [
  ['reward-600-mobile', '600 Filmora AI Credits', 2500, 600, 0, 'mobile'],
  ['reward-300-mobile', '300 Filmora AI Credits', 1800, 300, 0, 'mobile'],
  ['reward-150-mobile', '150 Filmora AI Credits', 1200, 150, 0, 'mobile'],
  ['reward-50-mobile', '50 Filmora AI Credits', 500, 50, 0, 'mobile'],
  ['reward-30-mobile', '30 Filmora AI Credits', 300, 30, 0, 'mobile'],
  ['reward-1000-desktop', '1000 Filmora AI Credits', 1500, 1000, 0, 'desktop'],
  ['reward-500-desktop', '500 Filmora AI Credits', 750, 500, 0, 'desktop'],
  ['reward-300-desktop', '300 Filmora AI Credits', 450, 300, 0, 'desktop'],
  ['reward-cloud-10gb', '10 GB of FREE Cloud Storage', 500, 0, 10, 'cloud']
].map(([id, title, pointsCost, credits, cloudGb, scope]) => ({
  id: String(id),
  title: String(title),
  description: `${title} valid for 1 month`,
  pointsCost: Number(pointsCost),
  credits: Number(credits),
  cloudGb: Number(cloudGb),
  scope: String(scope)
}));

function defaultUser(): User {
  return {
    id: 'demo-user',
    name: 'nicholas zhang',
    email: 'demo@example.com',
    points: 1800,
    credits: 120,
    cloudGb: 2
  };
}

function getUser(): User {
  const raw = localStorage.getItem('demo:user');
  if (!raw) return defaultUser();
  try {
    return JSON.parse(raw) as User;
  } catch {
    return defaultUser();
  }
}

function setUser(user: User) {
  localStorage.setItem('demo:user', JSON.stringify(user));
}

function getOrders(): Order[] {
  const raw = localStorage.getItem('demo:orders');
  if (!raw) return [];
  try {
    return JSON.parse(raw) as Order[];
  } catch {
    return [];
  }
}

function setOrders(orders: Order[]) {
  localStorage.setItem('demo:orders', JSON.stringify(orders));
}

async function mockApi<T>(path: string, options: RequestInit = {}): Promise<T> {
  await new Promise((resolve) => setTimeout(resolve, 150));
  const method = (options.method || 'GET').toUpperCase();
  const body = options.body ? JSON.parse(String(options.body)) : {};

  if (path === '/api/auth/login' && method === 'POST') {
    const user = getUser();
    return { token: 'demo-token', user } as T;
  }

  if (path === '/api/auth/register' && method === 'POST') {
    const user: User = {
      id: `demo-${Date.now()}`,
      name: body.name || 'Demo User',
      email: body.email || 'demo@example.com',
      points: 0,
      credits: 0,
      cloudGb: 0
    };
    setUser(user);
    setOrders([]);
    return { token: 'demo-token', user } as T;
  }

  if (path === '/api/me') {
    return {
      user: getUser(),
      recommendations: [
        { name: 'Virbo', desc: 'Easily convert text into spokesperson videos in 120+ voices and languages.' },
        { name: 'HiPDF', desc: 'Free all-in-one online PDF tool.' },
        { name: 'Pixpic', desc: 'Create themed profile photos with AI.' },
        { name: 'Media.io', desc: 'Online video converter, editor and compressor.' },
        { name: 'Presentory', desc: 'Create impactful virtual presentations.' },
        { name: 'VirtuLook', desc: 'Fit products into saleable AI backgrounds.' }
      ]
    } as T;
  }

  if (path === '/api/products') return { products: demoProducts } as T;
  if (path === '/api/rewards') return { rewards: demoRewards } as T;
  if (path === '/api/orders') return { orders: getOrders() } as T;

  if (path.startsWith('/api/rewards/') && path.endsWith('/redeem') && method === 'POST') {
    const id = path.split('/')[3];
    const reward = demoRewards.find((item) => item.id === id);
    if (!reward) throw new Error('Reward not found');
    const user = getUser();
    if (user.points < reward.pointsCost) throw new Error('Not enough points');
    const updated = {
      ...user,
      points: user.points - reward.pointsCost,
      credits: user.credits + reward.credits,
      cloudGb: user.cloudGb + reward.cloudGb
    };
    setUser(updated);
    return { user: updated } as T;
  }

  if (path === '/api/payments/alipay/create' && method === 'POST') {
    const product = demoProducts.find((item) => item.id === body.productId);
    if (!product) throw new Error('Product not found');
    const user = getUser();
    const updated = {
      ...user,
      credits: user.credits + product.credits,
      cloudGb: user.cloudGb + product.cloudGb,
      points: user.points + Math.floor(product.priceCents / 100)
    };
    setUser(updated);

    const now = new Date().toISOString();
    const order: Order = {
      id: `order-${Date.now()}`,
      orderNo: `DEMO${Date.now()}`,
      amountCents: product.priceCents,
      status: 'PAID',
      createdAt: now,
      paidAt: now,
      product
    };
    setOrders([order, ...getOrders()]);
    return {
      order,
      payUrl: `${window.location.origin}${import.meta.env.BASE_URL}?paid=1`,
      mode: 'mock'
    } as T;
  }

  throw new Error(`Demo API route is not implemented: ${path}`);
}
