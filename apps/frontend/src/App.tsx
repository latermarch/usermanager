import { useEffect, useMemo, useState } from 'react';
import { api, Order, Product, Reward, User, yuan } from './api';

type Page = 'overview' | 'rewards' | 'products' | 'orders' | 'support' | 'cloud';

type MeResponse = {
  user: User;
  recommendations: { name: string; desc: string }[];
};

const menu: { key: Page; label: string; badge?: string }[] = [
  { key: 'overview', label: 'Overview' },
  { key: 'rewards', label: 'Rewards Center', badge: 'NEW' },
  { key: 'products', label: 'Plan & Products' },
  { key: 'orders', label: 'My Order' },
  { key: 'support', label: 'My Support' },
  { key: 'cloud', label: 'Cloud Storage' }
];

export default function App() {
  const [token, setToken] = useState(localStorage.getItem('token') || '');
  const [page, setPage] = useState<Page>('overview');
  const [me, setMe] = useState<MeResponse | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [rewards, setRewards] = useState<Reward[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [notice, setNotice] = useState('');

  async function loadAll() {
    const [meData, productData, rewardData, orderData] = await Promise.all([
      api<MeResponse>('/api/me'),
      api<{ products: Product[] }>('/api/products'),
      api<{ rewards: Reward[] }>('/api/rewards'),
      api<{ orders: Order[] }>('/api/orders')
    ]);
    setMe(meData);
    setProducts(productData.products);
    setRewards(rewardData.rewards);
    setOrders(orderData.orders);
  }

  useEffect(() => {
    if (!token) return;
    loadAll().catch((err) => setNotice(err.message));
  }, [token]);

  useEffect(() => {
    if (location.search.includes('paid=1')) {
      setNotice('Payment completed. Account balance has been refreshed.');
      history.replaceState(null, '', '/');
      loadAll().catch(() => undefined);
    }
  }, []);

  if (!token) return <Login onDone={(t) => { localStorage.setItem('token', t); setToken(t); }} />;

  const user = me?.user;

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand-mini">◆◆◆</div>
        <div className="avatar">♙</div>
        <h1>{user?.name || 'Account Center'}</h1>
        <p className="email">{user?.email}</p>
        <div className="asset-row">
          <span>{user?.points || 0} Points</span>
          <span>{user?.credits || 0} AI Credits</span>
        </div>
        <nav>
          {menu.map((item) => (
            <button key={item.key} className={page === item.key ? 'active' : ''} onClick={() => setPage(item.key)}>
              <span className="icon">{icon(item.key)}</span>
              <span>{item.label}</span>
              {item.badge && <em>{item.badge}</em>}
            </button>
          ))}
        </nav>
        <button className="logout" onClick={() => { localStorage.removeItem('token'); setToken(''); }}>Log out</button>
      </aside>

      <main className="main">
        <header className="topbar">
          <div className="logo">◆◆ wondershare</div>
          <div className="top-actions">▦ <span className="small-avatar">♙</span></div>
        </header>
        {notice && <div className="notice" onClick={() => setNotice('')}>{notice}</div>}
        <section className="content">
          {page === 'overview' && <Overview me={me} />}
          {page === 'rewards' && <Rewards user={user} rewards={rewards} onRedeem={async (id) => { await api(`/api/rewards/${id}/redeem`, { method: 'POST' }); setNotice('Redeemed successfully.'); await loadAll(); }} />}
          {page === 'products' && <Products products={products} onBuy={async (id) => { const data = await api<{ payUrl: string; mode: string }>('/api/payments/alipay/create', { method: 'POST', body: JSON.stringify({ productId: id }) }); window.open(data.payUrl, '_blank'); setNotice(data.mode === 'mock' ? 'Mock payment page opened.' : 'Alipay page opened.'); }} />}
          {page === 'orders' && <Orders orders={orders} />}
          {page === 'support' && <Placeholder title="My Support" text="Ticket center, support history and online customer service can be connected here." />}
          {page === 'cloud' && <Placeholder title="Cloud Storage" text={`${user?.cloudGb || 0} GB available. Upload and asset management can be added here.`} />}
        </section>
      </main>
    </div>
  );
}

function Login({ onDone }: { onDone: (token: string) => void }) {
  const [email, setEmail] = useState('demo@example.com');
  const [password, setPassword] = useState('demo123456');
  const [name, setName] = useState('nicholas zhang');
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [error, setError] = useState('');

  async function submit() {
    try {
      setError('');
      const path = mode === 'login' ? '/api/auth/login' : '/api/auth/register';
      const body = mode === 'login' ? { email, password } : { email, password, name };
      const data = await api<{ token: string }>(path, { method: 'POST', body: JSON.stringify(body) });
      onDone(data.token);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed');
    }
  }

  return (
    <div className="login-page">
      <div className="login-card">
        <div className="avatar big">♙</div>
        <h1>User Center</h1>
        <p>Login to manage credits, rewards, orders and cloud storage.</p>
        {mode === 'register' && <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Name" />}
        <input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email" />
        <input value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Password" type="password" />
        {error && <div className="error">{error}</div>}
        <button className="primary" onClick={submit}>{mode === 'login' ? 'Login' : 'Register'}</button>
        <button className="link-button" onClick={() => setMode(mode === 'login' ? 'register' : 'login')}>
          {mode === 'login' ? 'Create an account' : 'Already have an account'}
        </button>
      </div>
    </div>
  );
}

function Overview({ me }: { me: MeResponse | null }) {
  return (
    <>
      <h2>You may also like</h2>
      <div className="recommend-grid">
        {(me?.recommendations || []).map((item) => (
          <article className="recommend-card" key={item.name}>
            <div className="app-title"><span className="app-icon">◆</span><strong>{item.name}</strong></div>
            <p>{item.desc}</p>
            <a>Try it Free</a>
          </article>
        ))}
      </div>
    </>
  );
}

function Rewards({ user, rewards, onRedeem }: { user?: User; rewards: Reward[]; onRedeem: (id: string) => Promise<void> }) {
  const [busy, setBusy] = useState('');
  const mobile = useMemo(() => rewards.filter((x) => x.scope === 'mobile'), [rewards]);
  const rest = rewards.filter((x) => x.scope !== 'mobile');
  return (
    <>
      <h2>Rewards Center</h2>
      <div className="points-bar">Available points <strong>{user?.points || 0}</strong></div>
      <div className="tabs"><b>Free License</b><span>Discounts</span></div>
      <div className="reward-grid">
        {[...mobile, ...rest].map((reward) => (
          <article className="reward-card" key={reward.id}>
            <div className="reward-head">
              <h3>{reward.title}</h3>
              <p>{reward.description}</p>
            </div>
            <div className="reward-foot">
              <strong>{reward.pointsCost} Points</strong>
              <button disabled={busy === reward.id || (user?.points || 0) < reward.pointsCost} onClick={async () => { setBusy(reward.id); await onRedeem(reward.id); setBusy(''); }}>
                Redeem
              </button>
            </div>
          </article>
        ))}
      </div>
    </>
  );
}

function Products({ products, onBuy }: { products: Product[]; onBuy: (id: string) => Promise<void> }) {
  return (
    <>
      <h2>Plan & Products</h2>
      <p className="subtle">Choose a product and recharge with Alipay. In local mode, a mock payment link is used.</p>
      <div className="product-grid">
        {products.map((product) => (
          <article className="product-card" key={product.id}>
            <div>
              <span className="pill">{product.type}</span>
              <h3>{product.name}</h3>
              <p>{product.description}</p>
            </div>
            <div className="product-bottom">
              <strong>{yuan(product.priceCents)}</strong>
              <button onClick={() => onBuy(product.id)}>Alipay Recharge</button>
            </div>
          </article>
        ))}
      </div>
    </>
  );
}

function Orders({ orders }: { orders: Order[] }) {
  return (
    <>
      <h2>Order History</h2>
      <table className="orders">
        <thead><tr><th>Order No</th><th>Product</th><th>Amount</th><th>Status</th><th>Created</th></tr></thead>
        <tbody>
          {orders.map((order) => (
            <tr key={order.id}>
              <td>{order.orderNo}</td>
              <td>{order.product.name}</td>
              <td>{yuan(order.amountCents)}</td>
              <td><span className={`status ${order.status.toLowerCase()}`}>{order.status}</span></td>
              <td>{new Date(order.createdAt).toLocaleString()}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}

function Placeholder({ title, text }: { title: string; text: string }) {
  return <div className="placeholder"><h2>{title}</h2><p>{text}</p></div>;
}

function icon(page: Page) {
  return ({ overview: '⊙', rewards: '✪', products: '▣', orders: '▤', support: '♡', cloud: '☁' } as Record<Page, string>)[page];
}
