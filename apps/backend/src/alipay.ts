import crypto from 'node:crypto';
import { env } from './env.js';

export type CreateAlipayPaymentInput = {
  orderNo: string;
  subject: string;
  amountCents: number;
};

export type AlipayNotify = Record<string, string>;

function money(amountCents: number): string {
  return (amountCents / 100).toFixed(2);
}

function timestamp(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

function sortedQuery(params: Record<string, string>): string {
  return Object.keys(params)
    .filter((key) => params[key] !== undefined && params[key] !== '')
    .sort()
    .map((key) => `${key}=${params[key]}`)
    .join('&');
}

function sign(params: Record<string, string>, privateKey: string): string {
  const signer = crypto.createSign('RSA-SHA256');
  signer.update(sortedQuery(params), 'utf8');
  signer.end();
  return signer.sign(privateKey, 'base64');
}

export function isAlipayConfigured(): boolean {
  return Boolean(env.alipay.appId && env.alipay.privateKey && env.alipay.publicKey);
}

export function createAlipayPagePayUrl(input: CreateAlipayPaymentInput): string {
  if (!isAlipayConfigured()) {
    return `http://localhost:${env.port}/api/mock-pay/${input.orderNo}/complete`;
  }

  const bizContent = JSON.stringify({
    out_trade_no: input.orderNo,
    product_code: 'FAST_INSTANT_TRADE_PAY',
    total_amount: money(input.amountCents),
    subject: input.subject
  });

  const params: Record<string, string> = {
    app_id: env.alipay.appId,
    method: 'alipay.trade.page.pay',
    charset: 'utf-8',
    sign_type: 'RSA2',
    timestamp: timestamp(),
    version: '1.0',
    notify_url: env.alipay.notifyUrl,
    return_url: env.alipay.returnUrl,
    biz_content: bizContent
  };

  params.sign = sign(params, env.alipay.privateKey);
  const query = new URLSearchParams(params).toString();
  return `${env.alipay.gateway}?${query}`;
}

export function verifyAlipayNotify(params: AlipayNotify): boolean {
  if (!isAlipayConfigured()) return false;
  const { sign: receivedSign, sign_type: _signType, ...rest } = params;
  if (!receivedSign) return false;
  const verifier = crypto.createVerify('RSA-SHA256');
  verifier.update(sortedQuery(rest), 'utf8');
  verifier.end();
  return verifier.verify(env.alipay.publicKey, receivedSign, 'base64');
}
