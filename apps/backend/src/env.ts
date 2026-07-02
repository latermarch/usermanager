import dotenv from 'dotenv';

dotenv.config({ path: process.env.ENV_FILE || '../../.env' });
dotenv.config();

export const env = {
  port: Number(process.env.PORT || 4000),
  jwtSecret: process.env.JWT_SECRET || 'dev-secret',
  frontendUrl: process.env.FRONTEND_URL || 'http://localhost:5173',
  alipay: {
    appId: process.env.ALIPAY_APP_ID || '',
    privateKey: normalizePem(process.env.ALIPAY_PRIVATE_KEY || ''),
    publicKey: normalizePem(process.env.ALIPAY_PUBLIC_KEY || ''),
    gateway: process.env.ALIPAY_GATEWAY || 'https://openapi-sandbox.dl.alipaydev.com/gateway.do',
    notifyUrl: process.env.ALIPAY_NOTIFY_URL || 'http://localhost:4000/api/payments/alipay/notify',
    returnUrl: process.env.ALIPAY_RETURN_URL || 'http://localhost:5173/?paid=1'
  }
};

function normalizePem(value: string): string {
  return value.replace(/\\n/g, '\n').trim();
}
