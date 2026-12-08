import React, { useEffect, useState } from 'react';
import { ShieldCheck, Lock, Users, Package, Trash2, LogOut, RefreshCw, AlertCircle, Plus, ArrowLeft } from 'lucide-react';

const API_BASE_URL =
  import.meta.env.VITE_API_URL ||
  (typeof window !== 'undefined' && window.location.hostname !== 'localhost' ? '/api' : 'http://localhost:5050/api');

const ADMIN_TOKEN_KEY = 'jais_cart_admin_token';

const cardStyle = {
  background: '#111827',
  border: '1px solid #1f2937',
  borderRadius: '14px',
  padding: '20px',
  color: '#f9fafb'
};

const inputStyle = {
  width: '100%',
  padding: '10px 12px',
  borderRadius: '8px',
  border: '1px solid #374151',
  background: '#0b1220',
  color: '#f9fafb',
  fontSize: '14px',
  boxSizing: 'border-box'
};

const btnPrimary = {
  background: '#6366f1',
  color: '#fff',
  border: 'none',
  borderRadius: '8px',
  padding: '10px 16px',
  fontWeight: 600,
  cursor: 'pointer',
  display: 'inline-flex',
  alignItems: 'center',
  gap: '6px'
};

const btnSecondary = {
  background: '#1f2937',
  color: '#e5e7eb',
  border: '1px solid #374151',
  borderRadius: '8px',
  padding: '8px 12px',
  fontWeight: 500,
  cursor: 'pointer',
  display: 'inline-flex',
  alignItems: 'center',
  gap: '6px'
};

export default function AdminPortalPage() {
  const [token, setToken] = useState(() => localStorage.getItem(ADMIN_TOKEN_KEY) || '');
  const [adminUser, setAdminUser] = useState(null);
  const [checking, setChecking] = useState(true);

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [busy, setBusy] = useState(false);

  const [tab, setTab] = useState('users');
  const [users, setUsers] = useState([]);
  const [products, setProducts] = useState([]);
  const [search, setSearch] = useState('');
  const [statusMsg, setStatusMsg] = useState('');
  const [loadingData, setLoadingData] = useState(false);

  const [showAddProduct, setShowAddProduct] = useState(false);
  const [newProd, setNewProd] = useState({
    title: '',
    category: 'Mobiles',
    brand: '',
    price: '',
    workingCondition: 'Good working condition',
    problems: 'None',
    imageUrl: '',
    city: 'Mumbai'
  });

  const authHeaders = (t = token) => ({
    'Content-Type': 'application/json',
    Authorization: `Bearer ${t}`
  });

  const loadDashboard = async (activeToken = token) => {
    setLoadingData(true);
    try {
      const [uRes, pRes] = await Promise.all([
        fetch(`${API_BASE_URL}/admin/users`, { headers: authHeaders(activeToken) }).then((r) => r.json()),
        fetch(`${API_BASE_URL}/admin/products`, { headers: authHeaders(activeToken) }).then((r) => r.json())
      ]);
      if (uRes.success) setUsers(uRes.users || []);
      if (pRes.success) setProducts(pRes.products || []);
    } catch {
      setStatusMsg('Failed to load dashboard data.');
    } finally {
      setLoadingData(false);
    }
  };

  useEffect(() => {
    async function verifySession() {
      if (!token) {
        setChecking(false);
        return;
      }
      try {
        const res = await fetch(`${API_BASE_URL}/admin/me`, { headers: authHeaders(token) }).then((r) => r.json());
        if (res.success && res.user?.role === 'admin') {
          setAdminUser(res.user);
          await loadDashboard(token);
        } else {
          localStorage.removeItem(ADMIN_TOKEN_KEY);
          setToken('');
          setAdminUser(null);
        }
      } catch {
        localStorage.removeItem(ADMIN_TOKEN_KEY);
        setToken('');
        setAdminUser(null);
      } finally {
        setChecking(false);
      }
    }
    verifySession();
  }, []);

  const handleAdminLogin = async (e) => {
    e.preventDefault();
    setLoginError('');
    setBusy(true);
    try {
      const res = await fetch(`${API_BASE_URL}/admin/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phoneOrEmailOrUsername: identifier, password })
      }).then((r) => r.json());

      if (res.success && res.token) {
        localStorage.setItem(ADMIN_TOKEN_KEY, res.token);
        setToken(res.token);
        setAdminUser(res.user);
        setPassword('');
        await loadDashboard(res.token);
      } else {
        setLoginError(res.message || 'Admin login failed.');
      }
    } catch {
      setLoginError('Unable to reach server. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem(ADMIN_TOKEN_KEY);
    localStorage.removeItem('jais_cart_token');
    setToken('');
    setAdminUser(null);
    setUsers([]);
    setProducts([]);
  };

  const handleRoleToggle = async (u) => {
    const nextRole = u.role === 'admin' ? 'user' : 'admin';
    setStatusMsg('');
    const res = await fetch(`${API_BASE_URL}/admin/users/${u._id}/role`, {
      method: 'PATCH',
      headers: authHeaders(),
      body: JSON.stringify({ role: nextRole })
    }).then((r) => r.json());
    if (res.success) {
      setUsers((prev) => prev.map((item) => (item._id === u._id ? { ...item, role: nextRole } : item)));
      setStatusMsg(`Updated ${u.username} to ${nextRole}.`);
    } else {
      setStatusMsg(res.message || 'Could not update role.');
    }
  };

  const handleDeleteUser = async (u) => {
    if (!window.confirm(`Delete user "${u.username}" (${u.phoneOrEmail})?`)) return;
    setStatusMsg('');
    const res = await fetch(`${API_BASE_URL}/admin/users/${u._id}`, {
      method: 'DELETE',
      headers: authHeaders()
    }).then((r) => r.json());
    if (res.success) {
      setUsers((prev) => prev.filter((item) => item._id !== u._id));
      setStatusMsg(`Deleted user ${u.username}.`);
    } else {
      setStatusMsg(res.message || 'Could not delete user.');
    }
  };

  const handleDeleteProduct = async (p) => {
    const pid = p._id || p.id;
    if (!window.confirm(`Delete product "${p.title}"?`)) return;
    setStatusMsg('');
    const res = await fetch(`${API_BASE_URL}/admin/products/${pid}`, {
      method: 'DELETE',
      headers: authHeaders()
    }).then((r) => r.json());
    if (res.success) {
      setProducts((prev) => prev.filter((item) => (item._id || item.id) !== pid));
      setStatusMsg(`Deleted product "${p.title}".`);
    } else {
      setStatusMsg(res.message || 'Could not delete product.');
    }
  };

  const handleAddProduct = async (e) => {
    e.preventDefault();
    setStatusMsg('');
    const res = await fetch(`${API_BASE_URL}/products`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify({
        ...newProd,
        price: Number(newProd.price),
        imageUrl: newProd.imageUrl || 'https://placehold.co/600x400/111827/e5e7eb?text=JAI%27s+Cart'
      })
    }).then((r) => r.json());
    if (res.success) {
      setShowAddProduct(false);
      setNewProd({
        title: '',
        category: 'Mobiles',
        brand: '',
        price: '',
        workingCondition: 'Good working condition',
        problems: 'None',
        imageUrl: '',
        city: 'Mumbai'
      });
      setStatusMsg('Product added successfully.');
      await loadDashboard();
    } else {
      setStatusMsg(res.message || 'Could not add product.');
    }
  };

  if (checking) {
    return (
      <div style={{ minHeight: '100vh', background: '#030712', color: '#f9fafb', display: 'grid', placeItems: 'center' }}>
        <p>Verifying admin session...</p>
      </div>
    );
  }

  if (!adminUser) {
    return (
      <div style={{ minHeight: '100vh', background: '#030712', color: '#f9fafb', display: 'grid', placeItems: 'center', padding: '20px' }}>
        <div style={{ ...cardStyle, width: '100%', maxWidth: '400px', padding: '28px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '8px' }}>
            <Lock size={24} color="#818cf8" />
            <h1 style={{ margin: 0, fontSize: '20px' }}>Restricted Admin Portal</h1>
          </div>
          <p style={{ color: '#9ca3af', fontSize: '13px', marginTop: 0, marginBottom: '20px' }}>
            Authorized administrators only. Normal user accounts cannot sign in here.
          </p>

          {loginError && (
            <div style={{ background: '#450a0a', border: '1px solid #991b1b', color: '#fecaca', padding: '10px 12px', borderRadius: '8px', marginBottom: '14px', fontSize: '13px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <AlertCircle size={16} />
              <span>{loginError}</span>
            </div>
          )}

          <form onSubmit={handleAdminLogin} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <div>
              <label style={{ display: 'block', fontSize: '12px', color: '#9ca3af', marginBottom: '6px' }}>Admin Username or Phone/Email</label>
              <input
                type="text"
                required
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="e.g. ABC"
                style={inputStyle}
              />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '12px', color: '#9ca3af', marginBottom: '6px' }}>Password</label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter admin password"
                style={inputStyle}
              />
            </div>
            <button type="submit" disabled={busy} style={{ ...btnPrimary, justifyContent: 'center', marginTop: '6px' }}>
              <ShieldCheck size={18} />
              {busy ? 'Verifying...' : 'Sign In to Admin Portal'}
            </button>
          </form>

          <button
            type="button"
            onClick={() => (window.location.href = '/')}
            style={{ ...btnSecondary, width: '100%', justifyContent: 'center', marginTop: '14px', fontSize: '13px' }}
          >
            <ArrowLeft size={15} /> Back to Store
          </button>
        </div>
      </div>
    );
  }

  const filteredUsers = users.filter((u) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (u.username || '').toLowerCase().includes(q) || (u.phoneOrEmail || '').toLowerCase().includes(q);
  });

  const adminCount = users.filter((u) => u.role === 'admin').length;

  return (
    <div style={{ minHeight: '100vh', background: '#030712', color: '#f9fafb', padding: '24px' }}>
      <div style={{ maxWidth: '1050px', margin: '0 auto' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '12px', marginBottom: '20px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <ShieldCheck size={28} color="#818cf8" />
            <div>
              <h1 style={{ margin: 0, fontSize: '22px' }}>JAI's Cart — Admin Panel</h1>
              <div style={{ fontSize: '13px', color: '#9ca3af' }}>
                Signed in as <strong style={{ color: '#c7d2fe' }}>{adminUser.username}</strong> (Admin)
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <button onClick={() => loadDashboard()} style={btnSecondary}>
              <RefreshCw size={15} /> Refresh
            </button>
            <button onClick={() => (window.location.href = '/?view=store')} style={btnSecondary}>
              <ArrowLeft size={15} /> Store
            </button>
            <button onClick={handleLogout} style={{ ...btnSecondary, borderColor: '#7f1d1d', color: '#fca5a5' }}>
              <LogOut size={15} /> Logout
            </button>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '14px', marginBottom: '20px' }}>
          <div style={cardStyle}>
            <div style={{ fontSize: '12px', color: '#9ca3af' }}>Total Registered Users</div>
            <div style={{ fontSize: '28px', fontWeight: 700, marginTop: '6px' }}>{users.length}</div>
          </div>
          <div style={cardStyle}>
            <div style={{ fontSize: '12px', color: '#9ca3af' }}>Admin Accounts</div>
            <div style={{ fontSize: '28px', fontWeight: 700, marginTop: '6px', color: '#818cf8' }}>{adminCount}</div>
          </div>
          <div style={cardStyle}>
            <div style={{ fontSize: '12px', color: '#9ca3af' }}>Total Products</div>
            <div style={{ fontSize: '28px', fontWeight: 700, marginTop: '6px', color: '#34d399' }}>{products.length}</div>
          </div>
        </div>

        {statusMsg && (
          <div style={{ background: '#1e1b4b', border: '1px solid #4338ca', color: '#e0e7ff', padding: '10px 14px', borderRadius: '8px', marginBottom: '16px', fontSize: '13px' }}>
            {statusMsg}
          </div>
        )}

        <div style={{ display: 'flex', gap: '10px', marginBottom: '16px' }}>
          <button
            onClick={() => setTab('users')}
            style={tab === 'users' ? btnPrimary : btnSecondary}
          >
            <Users size={16} /> Registered Users ({users.length})
          </button>
          <button
            onClick={() => setTab('products')}
            style={tab === 'products' ? btnPrimary : btnSecondary}
          >
            <Package size={16} /> Manage Products ({products.length})
          </button>
        </div>

        {tab === 'users' && (
          <div style={cardStyle}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px', marginBottom: '14px', flexWrap: 'wrap' }}>
              <h2 style={{ margin: 0, fontSize: '16px' }}>All Registered Users</h2>
              <input
                type="text"
                placeholder="Search by username or phone/email..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                style={{ ...inputStyle, maxWidth: '280px' }}
              />
            </div>

            {loadingData ? (
              <p style={{ color: '#9ca3af' }}>Loading users...</p>
            ) : filteredUsers.length === 0 ? (
              <p style={{ color: '#9ca3af' }}>No users found.</p>
            ) : (
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '14px' }}>
                  <thead>
                    <tr style={{ borderBottom: '1px solid #1f2937', textAlign: 'left', color: '#9ca3af' }}>
                      <th style={{ padding: '10px 8px' }}>Username</th>
                      <th style={{ padding: '10px 8px' }}>Phone / Email</th>
                      <th style={{ padding: '10px 8px' }}>Role</th>
                      <th style={{ padding: '10px 8px' }}>Joined</th>
                      <th style={{ padding: '10px 8px' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredUsers.map((u) => {
                      const isSelf = u._id === adminUser.id;
                      return (
                        <tr key={u._id} style={{ borderBottom: '1px solid #1f2937' }}>
                          <td style={{ padding: '10px 8px', fontWeight: 600 }}>{u.username} {isSelf && <span style={{ fontSize: '11px', color: '#818cf8' }}>(You)</span>}</td>
                          <td style={{ padding: '10px 8px', color: '#d1d5db' }}>{u.phoneOrEmail}</td>
                          <td style={{ padding: '10px 8px' }}>
                            <span style={{
                              padding: '3px 8px',
                              borderRadius: '999px',
                              fontSize: '12px',
                              fontWeight: 600,
                              background: u.role === 'admin' ? '#312e81' : '#1f2937',
                              color: u.role === 'admin' ? '#c7d2fe' : '#d1d5db'
                            }}>
                              {u.role}
                            </span>
                          </td>
                          <td style={{ padding: '10px 8px', color: '#9ca3af', fontSize: '12px' }}>
                            {u.createdAt ? new Date(u.createdAt).toLocaleString() : '-'}
                          </td>
                          <td style={{ padding: '10px 8px', display: 'flex', gap: '8px' }}>
                            {!isSelf && (
                              <>
                                <button onClick={() => handleRoleToggle(u)} style={{ ...btnSecondary, padding: '5px 10px', fontSize: '12px' }}>
                                  {u.role === 'admin' ? 'Set User' : 'Make Admin'}
                                </button>
                                <button onClick={() => handleDeleteUser(u)} style={{ ...btnSecondary, padding: '5px 8px', borderColor: '#7f1d1d', color: '#fca5a5' }}>
                                  <Trash2 size={14} />
                                </button>
                              </>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {tab === 'products' && (
          <div style={cardStyle}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px', flexWrap: 'wrap', gap: '10px' }}>
              <h2 style={{ margin: 0, fontSize: '16px' }}>Manage Product Listings</h2>
              <button onClick={() => setShowAddProduct((s) => !s)} style={btnPrimary}>
                <Plus size={16} /> {showAddProduct ? 'Close Form' : 'Add Product'}
              </button>
            </div>

            {showAddProduct && (
              <form onSubmit={handleAddProduct} style={{ background: '#0b1220', padding: '16px', borderRadius: '10px', border: '1px solid #1f2937', marginBottom: '16px', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '10px' }}>
                <input required placeholder="Product Title" value={newProd.title} onChange={(e) => setNewProd({ ...newProd, title: e.target.value })} style={inputStyle} />
                <input required type="number" placeholder="Price (INR)" value={newProd.price} onChange={(e) => setNewProd({ ...newProd, price: e.target.value })} style={inputStyle} />
                <input placeholder="Brand" value={newProd.brand} onChange={(e) => setNewProd({ ...newProd, brand: e.target.value })} style={inputStyle} />
                <input placeholder="Category (e.g. Mobiles, Laptops)" value={newProd.category} onChange={(e) => setNewProd({ ...newProd, category: e.target.value })} style={inputStyle} />
                <input placeholder="City" value={newProd.city} onChange={(e) => setNewProd({ ...newProd, city: e.target.value })} style={inputStyle} />
                <input placeholder="Image URL (optional)" value={newProd.imageUrl} onChange={(e) => setNewProd({ ...newProd, imageUrl: e.target.value })} style={inputStyle} />
                <button type="submit" style={{ ...btnPrimary, justifyContent: 'center' }}>Save Product</button>
              </form>
            )}

            {loadingData ? (
              <p style={{ color: '#9ca3af' }}>Loading products...</p>
            ) : products.length === 0 ? (
              <p style={{ color: '#9ca3af' }}>No products found.</p>
            ) : (
              <div style={{ display: 'grid', gap: '10px' }}>
                {products.map((p) => {
                  const pid = p._id || p.id;
                  return (
                    <div key={pid} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px', padding: '12px', background: '#0b1220', borderRadius: '10px', border: '1px solid #1f2937' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        {p.imageUrl && (
                          <img src={p.imageUrl} alt={p.title} style={{ width: '52px', height: '52px', objectFit: 'cover', borderRadius: '8px' }} />
                        )}
                        <div>
                          <div style={{ fontWeight: 600 }}>{p.title}</div>
                          <div style={{ fontSize: '12px', color: '#9ca3af' }}>
                            ₹{p.price} • {p.category || 'Electronics'} • Seller: {p.sellerName || 'Unknown'} • {p.city || 'India'}
                          </div>
                        </div>
                      </div>
                      <button onClick={() => handleDeleteProduct(p)} style={{ ...btnSecondary, borderColor: '#7f1d1d', color: '#fca5a5' }}>
                        <Trash2 size={15} /> Delete
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
                }
