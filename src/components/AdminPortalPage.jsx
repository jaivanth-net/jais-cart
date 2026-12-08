import React, { useEffect, useState } from 'react';
import {
  ShieldCheck,
  Lock,
  Users,
  Package,
  Trash2,
  LogOut,
  RefreshCw,
  AlertCircle,
  Plus,
  ArrowLeft,
  Cpu,
  Search,
  KeyRound
} from 'lucide-react';

const API_BASE_URL =
  import.meta.env.VITE_API_URL ||
  (typeof window !== 'undefined' && window.location.hostname !== 'localhost' ? '/api' : 'http://localhost:5050/api');

const ADMIN_TOKEN_KEY = 'jais_cart_admin_token';

const pageBg = {
  minHeight: '100vh',
  background:
    'radial-gradient(ellipse 80% 45% at 50% 0%, rgba(249, 115, 22, 0.22) 0%, rgba(234, 88, 12, 0.08) 38%, #090503 75%), #090503',
  color: '#fff7ed',
  fontFamily: 'inherit'
};

const cardStyle = {
  background: 'linear-gradient(180deg, rgba(28, 16, 10, 0.92) 0%, rgba(18, 10, 6, 0.96) 100%)',
  border: '1px solid rgba(249, 115, 22, 0.22)',
  borderRadius: '16px',
  padding: '22px',
  color: '#fff7ed',
  boxShadow: '0 10px 30px rgba(0, 0, 0, 0.45), inset 0 1px 0 rgba(251, 146, 60, 0.08)'
};

const innerRowStyle = {
  background: 'rgba(13, 7, 4, 0.78)',
  border: '1px solid rgba(249, 115, 22, 0.16)',
  borderRadius: '12px',
  padding: '14px 16px'
};

const inputStyle = {
  width: '100%',
  padding: '11px 14px',
  borderRadius: '10px',
  border: '1px solid rgba(249, 115, 22, 0.28)',
  background: 'rgba(12, 6, 3, 0.9)',
  color: '#fff7ed',
  fontSize: '14px',
  outline: 'none',
  boxSizing: 'border-box'
};

const btnPrimary = {
  background: 'linear-gradient(135deg, #f97316 0%, #ea580c 100%)',
  color: '#ffffff',
  border: '1px solid rgba(251, 146, 60, 0.5)',
  borderRadius: '10px',
  padding: '10px 18px',
  fontWeight: 700,
  fontSize: '14px',
  cursor: 'pointer',
  display: 'inline-flex',
  alignItems: 'center',
  gap: '7px',
  boxShadow: '0 0 22px rgba(249, 115, 22, 0.3)'
};

const btnSecondary = {
  background: 'rgba(28, 16, 10, 0.9)',
  color: '#fed7aa',
  border: '1px solid rgba(249, 115, 22, 0.28)',
  borderRadius: '10px',
  padding: '9px 14px',
  fontWeight: 600,
  fontSize: '13px',
  cursor: 'pointer',
  display: 'inline-flex',
  alignItems: 'center',
  gap: '6px'
};

const btnDanger = {
  background: 'rgba(69, 10, 10, 0.55)',
  color: '#fca5a5',
  border: '1px solid rgba(239, 68, 68, 0.38)',
  borderRadius: '10px',
  padding: '8px 13px',
  fontWeight: 600,
  fontSize: '13px',
  cursor: 'pointer',
  display: 'inline-flex',
  alignItems: 'center',
  gap: '6px'
};

const brandLogoBox = {
  width: '44px',
  height: '44px',
  borderRadius: '12px',
  background: 'linear-gradient(135deg, rgba(249, 115, 22, 0.25), rgba(234, 88, 12, 0.12))',
  border: '1px solid rgba(249, 115, 22, 0.55)',
  boxShadow: '0 0 24px rgba(249, 115, 22, 0.35)',
  display: 'grid',
  placeItems: 'center',
  flexShrink: 0
};

const pillBadge = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: '6px',
  padding: '5px 12px',
  borderRadius: '999px',
  background: 'rgba(249, 115, 22, 0.14)',
  border: '1px solid rgba(249, 115, 22, 0.35)',
  color: '#fdba74',
  fontSize: '11px',
  fontWeight: 700,
  letterSpacing: '0.08em',
  textTransform: 'uppercase'
};

export default function AdminPortalPage() {
  const [token, setToken] = useState(() => localStorage.getItem(ADMIN_TOKEN_KEY) || '');
  const [adminUser, setAdminUser] = useState(null);
  const [checking, setChecking] = useState(true);
  const [pinVerified, setPinVerified] = useState(false);
  const [securityCode, setSecurityCode] = useState('');
  const [pinError, setPinError] = useState('');
  const [pinBusy, setPinBusy] = useState(false);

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
          if (res.pinVerified) {
            setPinVerified(true);
            await loadDashboard(token);
          } else {
            setPinVerified(false);
          }
        } else {
          localStorage.removeItem(ADMIN_TOKEN_KEY);
          setToken('');
          setAdminUser(null);
          setPinVerified(false);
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
        setPinVerified(false);
        setPinError('');
        setSecurityCode('');
        setPassword('');
      } else {
        setLoginError(res.message || 'Admin login failed.');
      }
    } catch {
      setLoginError('Unable to reach server. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  const handleVerifyPin = async (e) => {
    e.preventDefault();
    setPinError('');
    setPinBusy(true);
    try {
      const res = await fetch(`${API_BASE_URL}/admin/verify-pin`, {
        method: 'POST',
        headers: authHeaders(token),
        body: JSON.stringify({ pin: securityCode })
      }).then((r) => r.json());

      if (res.success && res.token) {
        localStorage.setItem(ADMIN_TOKEN_KEY, res.token);
        setToken(res.token);
        setPinVerified(true);
        setSecurityCode('');
        await loadDashboard(res.token);
      } else {
        setPinError(res.message || 'Incorrect Security Code.');
      }
    } catch {
      setPinError('Unable to verify Security Code. Please try again.');
    } finally {
      setPinBusy(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem(ADMIN_TOKEN_KEY);
    localStorage.removeItem('jais_cart_token');
    setToken('');
    setAdminUser(null);
    setPinVerified(false);
    setSecurityCode('');
    setPinError('');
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
        imageUrl: newProd.imageUrl || 'https://placehold.co/600x400/1c100a/fdba74?text=JAI%27s+Cart'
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
      <div style={{ ...pageBg, display: 'grid', placeItems: 'center' }}>
        <div style={pillBadge}>Verifying Admin Session...</div>
      </div>
    );
  }

  if (!adminUser) {
    return (
      <div style={{ ...pageBg, display: 'grid', placeItems: 'center', padding: '24px' }}>
        <div style={{ width: '100%', maxWidth: '430px' }}>
          <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '12px', marginBottom: '22px' }}>
            <div style={brandLogoBox}>
              <Cpu size={22} color="#fb923c" />
            </div>
            <div>
              <div style={{ fontSize: '22px', fontWeight: 800, letterSpacing: '0.04em', lineHeight: 1.1 }}>
                <span style={{ color: '#ffffff' }}>JAI&apos;S </span>
                <span style={{ color: '#f97316' }}>CART</span>
              </div>
              <div style={{ fontSize: '10px', color: '#fdba74', letterSpacing: '0.14em', marginTop: '2px' }}>
                • ADMIN COMMAND PORTAL
              </div>
            </div>
          </div>

          <div style={{ ...cardStyle, padding: '30px' }}>
            <div style={{ marginBottom: '18px' }}>
              <span style={pillBadge}>
                <Lock size={12} /> Restricted Access
              </span>
              <h1 style={{ margin: '12px 0 6px', fontSize: '22px', fontWeight: 800 }}>Admin Sign In</h1>
              <p style={{ color: '#d6c3b3', fontSize: '13px', margin: 0 }}>
                Authorized administrators only. Normal user accounts cannot access this portal.
              </p>
            </div>

            {loginError && (
              <div
                style={{
                  background: 'rgba(69, 10, 10, 0.75)',
                  border: '1px solid rgba(239, 68, 68, 0.45)',
                  color: '#fecaca',
                  padding: '10px 12px',
                  borderRadius: '10px',
                  marginBottom: '14px',
                  fontSize: '13px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px'
                }}
              >
                <AlertCircle size={16} />
                <span>{loginError}</span>
              </div>
            )}

            <form onSubmit={handleAdminLogin} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '12px', color: '#fdba74', marginBottom: '6px', fontWeight: 600 }}>
                  Admin Username or Phone/Email
                </label>
                <input
                  type="text"
                  required
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="Enter admin username or phone"
                  style={inputStyle}
                />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '12px', color: '#fdba74', marginBottom: '6px', fontWeight: 600 }}>
                  Password
                </label>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter admin password"
                  style={inputStyle}
                />
              </div>
              <button type="submit" disabled={busy} style={{ ...btnPrimary, justifyContent: 'center', marginTop: '4px', padding: '12px 18px' }}>
                <ShieldCheck size={18} />
                {busy ? 'Verifying...' : 'Enter Admin Portal'}
              </button>
            </form>

            <button
              type="button"
              onClick={() => (window.location.href = '/')}
              style={{ ...btnSecondary, width: '100%', justifyContent: 'center', marginTop: '14px' }}
            >
              <ArrowLeft size={15} /> Back to Store
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!pinVerified) {
    return (
      <div style={{ ...pageBg, display: 'grid', placeItems: 'center', padding: '24px' }}>
        <div style={{ width: '100%', maxWidth: '430px' }}>
          <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '12px', marginBottom: '22px' }}>
            <div style={brandLogoBox}>
              <Cpu size={22} color="#fb923c" />
            </div>
            <div>
              <div style={{ fontSize: '22px', fontWeight: 800, letterSpacing: '0.04em', lineHeight: 1.1 }}>
                <span style={{ color: '#ffffff' }}>JAI&apos;S </span>
                <span style={{ color: '#f97316' }}>CART</span>
              </div>
              <div style={{ fontSize: '10px', color: '#fdba74', letterSpacing: '0.14em', marginTop: '2px' }}>
                • ADMIN SECURITY LOCK
              </div>
            </div>
          </div>

          <div style={{ ...cardStyle, padding: '30px' }}>
            <div style={{ marginBottom: '18px' }}>
              <span style={pillBadge}>
                <KeyRound size={12} /> Step 2 of 2 • Security Lock
              </span>
              <h1 style={{ margin: '12px 0 6px', fontSize: '22px', fontWeight: 800 }}>Enter Security Code</h1>
              <p style={{ color: '#d6c3b3', fontSize: '13px', margin: 0 }}>
                Signed in as <strong style={{ color: '#fdba74' }}>{adminUser.username}</strong>. Enter your secret Admin Security Code to unlock the Admin Panel.
              </p>
            </div>

            {pinError && (
              <div
                style={{
                  background: 'rgba(69, 10, 10, 0.75)',
                  border: '1px solid rgba(239, 68, 68, 0.45)',
                  color: '#fecaca',
                  padding: '10px 12px',
                  borderRadius: '10px',
                  marginBottom: '14px',
                  fontSize: '13px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px'
                }}
              >
                <AlertCircle size={16} />
                <span>{pinError}</span>
              </div>
            )}

            <form onSubmit={handleVerifyPin} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '12px', color: '#fdba74', marginBottom: '6px', fontWeight: 600 }}>
                  Admin Security Code
                </label>
                <input
                  type="password"
                  required
                  autoFocus
                  value={securityCode}
                  onChange={(e) => setSecurityCode(e.target.value)}
                  placeholder="Enter secret security code"
                  style={{ ...inputStyle, letterSpacing: '0.18em', fontSize: '16px', textAlign: 'center' }}
                />
              </div>
              <button type="submit" disabled={pinBusy} style={{ ...btnPrimary, justifyContent: 'center', marginTop: '4px', padding: '12px 18px' }}>
                <Lock size={17} />
                {pinBusy ? 'Unlocking...' : 'Unlock Admin Panel'}
              </button>
            </form>

            <button
              type="button"
              onClick={handleLogout}
              style={{ ...btnDanger, width: '100%', justifyContent: 'center', marginTop: '14px' }}
            >
              <LogOut size={15} /> Sign Out
            </button>
          </div>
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
    <div style={{ ...pageBg, padding: '28px 20px 48px' }}>
      <div style={{ maxWidth: '1080px', margin: '0 auto' }}>
        {/* Top Brand Header */}
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '16px',
            marginBottom: '26px',
            paddingBottom: '20px',
            borderBottom: '1px solid rgba(249, 115, 22, 0.18)'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
            <div style={brandLogoBox}>
              <Cpu size={22} color="#fb923c" />
            </div>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                <h1 style={{ margin: 0, fontSize: '23px', fontWeight: 800, letterSpacing: '0.03em' }}>
                  <span style={{ color: '#ffffff' }}>JAI&apos;S </span>
                  <span style={{ color: '#f97316' }}>CART</span>
                </h1>
                <span style={pillBadge}>
                  <ShieldCheck size={12} /> Admin Command
                </span>
              </div>
              <div style={{ fontSize: '12px', color: '#d6c3b3', marginTop: '4px' }}>
                Signed in as <strong style={{ color: '#fdba74' }}>{adminUser.username}</strong> • Full Store Control
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
            <button onClick={() => loadDashboard()} style={btnSecondary}>
              <RefreshCw size={15} /> Refresh
            </button>
            <button onClick={() => (window.location.href = '/?view=store')} style={btnSecondary}>
              <ArrowLeft size={15} /> View Store
            </button>
            <button onClick={handleLogout} style={btnDanger}>
              <LogOut size={15} /> Sign Out
            </button>
          </div>
        </div>

        {/* Stat Cards */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px', marginBottom: '24px' }}>
          <div style={cardStyle}>
            <div style={{ fontSize: '12px', color: '#d6c3b3', textTransform: 'uppercase', letterSpacing: '0.07em', fontWeight: 600 }}>
              Total Registered Users
            </div>
            <div style={{ fontSize: '34px', fontWeight: 800, marginTop: '8px', color: '#fff7ed' }}>{users.length}</div>
            <div style={{ fontSize: '12px', color: '#fb923c', marginTop: '4px' }}>Saved in MongoDB Atlas</div>
          </div>

          <div style={cardStyle}>
            <div style={{ fontSize: '12px', color: '#d6c3b3', textTransform: 'uppercase', letterSpacing: '0.07em', fontWeight: 600 }}>
              Admin Accounts
            </div>
            <div style={{ fontSize: '34px', fontWeight: 800, marginTop: '8px', color: '#f97316' }}>{adminCount}</div>
            <div style={{ fontSize: '12px', color: '#fdba74', marginTop: '4px' }}>Privileged Portal Access</div>
          </div>

          <div style={cardStyle}>
            <div style={{ fontSize: '12px', color: '#d6c3b3', textTransform: 'uppercase', letterSpacing: '0.07em', fontWeight: 600 }}>
              Active Listings
            </div>
            <div style={{ fontSize: '34px', fontWeight: 800, marginTop: '8px', color: '#fbbf24' }}>{products.length}</div>
            <div style={{ fontSize: '12px', color: '#d6c3b3', marginTop: '4px' }}>Pre-Owned Electronics</div>
          </div>
        </div>

        {statusMsg && (
          <div
            style={{
              background: 'rgba(249, 115, 22, 0.14)',
              border: '1px solid rgba(249, 115, 22, 0.4)',
              color: '#ffedd5',
              padding: '11px 16px',
              borderRadius: '10px',
              marginBottom: '18px',
              fontSize: '13px',
              fontWeight: 500
            }}
          >
            {statusMsg}
          </div>
        )}

        {/* Section Tabs */}
        <div style={{ display: 'flex', gap: '10px', marginBottom: '18px', flexWrap: 'wrap' }}>
          <button onClick={() => setTab('users')} style={tab === 'users' ? btnPrimary : btnSecondary}>
            <Users size={16} /> Registered Users ({users.length})
          </button>
          <button onClick={() => setTab('products')} style={tab === 'products' ? btnPrimary : btnSecondary}>
            <Package size={16} /> Manage Products ({products.length})
          </button>
        </div>

        {/* Users Tab */}
        {tab === 'users' && (
          <div style={cardStyle}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px', marginBottom: '18px', flexWrap: 'wrap' }}>
              <div>
                <h2 style={{ margin: 0, fontSize: '18px', fontWeight: 700 }}>Registered Users</h2>
                <div style={{ fontSize: '12px', color: '#d6c3b3', marginTop: '2px' }}>
                  Manage accounts and admin permissions
                </div>
              </div>
              <div style={{ position: 'relative', width: '100%', maxWidth: '280px' }}>
                <Search size={15} color="#fb923c" style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)' }} />
                <input
                  type="text"
                  placeholder="Search username or phone..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  style={{ ...inputStyle, paddingLeft: '36px' }}
                />
              </div>
            </div>

            {loadingData ? (
              <p style={{ color: '#d6c3b3' }}>Loading users...</p>
            ) : filteredUsers.length === 0 ? (
              <p style={{ color: '#d6c3b3' }}>No users found.</p>
            ) : (
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '14px' }}>
                  <thead>
                    <tr style={{ borderBottom: '1px solid rgba(249, 115, 22, 0.2)', textAlign: 'left', color: '#fdba74', fontSize: '12px', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                      <th style={{ padding: '12px 10px' }}>Username</th>
                      <th style={{ padding: '12px 10px' }}>Phone / Email</th>
                      <th style={{ padding: '12px 10px' }}>Role</th>
                      <th style={{ padding: '12px 10px' }}>Joined</th>
                      <th style={{ padding: '12px 10px' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredUsers.map((u) => {
                      const isSelf = u._id === adminUser.id;
                      return (
                        <tr key={u._id} style={{ borderBottom: '1px solid rgba(249, 115, 22, 0.1)' }}>
                          <td style={{ padding: '14px 10px', fontWeight: 700, color: '#fff7ed' }}>
                            {u.username}{' '}
                            {isSelf && (
                              <span style={{ fontSize: '11px', color: '#fb923c', fontWeight: 600 }}>(You)</span>
                            )}
                          </td>
                          <td style={{ padding: '14px 10px', color: '#e7d5c5' }}>{u.phoneOrEmail}</td>
                          <td style={{ padding: '14px 10px' }}>
                            <span
                              style={{
                                padding: '4px 10px',
                                borderRadius: '999px',
                                fontSize: '11px',
                                fontWeight: 700,
                                textTransform: 'uppercase',
                                letterSpacing: '0.05em',
                                background: u.role === 'admin' ? 'rgba(249, 115, 22, 0.2)' : 'rgba(255, 255, 255, 0.06)',
                                border: u.role === 'admin' ? '1px solid rgba(249, 115, 22, 0.5)' : '1px solid rgba(255, 255, 255, 0.12)',
                                color: u.role === 'admin' ? '#fdba74' : '#d6c3b3'
                              }}
                            >
                              {u.role}
                            </span>
                          </td>
                          <td style={{ padding: '14px 10px', color: '#a8907e', fontSize: '12px' }}>
                            {u.createdAt ? new Date(u.createdAt).toLocaleString() : '-'}
                          </td>
                          <td style={{ padding: '14px 10px', display: 'flex', gap: '8px' }}>
                            {!isSelf && (
                              <>
                                <button onClick={() => handleRoleToggle(u)} style={{ ...btnSecondary, padding: '6px 11px', fontSize: '12px' }}>
                                  {u.role === 'admin' ? 'Set User' : 'Make Admin'}
                                </button>
                                <button onClick={() => handleDeleteUser(u)} style={{ ...btnDanger, padding: '6px 9px' }}>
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

        {/* Products Tab */}
        {tab === 'products' && (
          <div style={cardStyle}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '18px', flexWrap: 'wrap', gap: '12px' }}>
              <div>
                <h2 style={{ margin: 0, fontSize: '18px', fontWeight: 700 }}>Manage Product Listings</h2>
                <div style={{ fontSize: '12px', color: '#d6c3b3', marginTop: '2px' }}>
                  Add new electronics or remove listings from the storefront
                </div>
              </div>
              <button onClick={() => setShowAddProduct((s) => !s)} style={btnPrimary}>
                <Plus size={16} /> {showAddProduct ? 'Close Form' : 'Add Product'}
              </button>
            </div>

            {showAddProduct && (
              <form
                onSubmit={handleAddProduct}
                style={{
                  ...innerRowStyle,
                  marginBottom: '18px',
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                  gap: '12px'
                }}
              >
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
              <p style={{ color: '#d6c3b3' }}>Loading products...</p>
            ) : products.length === 0 ? (
              <p style={{ color: '#d6c3b3' }}>No products found.</p>
            ) : (
              <div style={{ display: 'grid', gap: '12px' }}>
                {products.map((p) => {
                  const pid = p._id || p.id;
                  return (
                    <div
                      key={pid}
                      style={{
                        ...innerRowStyle,
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: '14px',
                        flexWrap: 'wrap'
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                        {p.imageUrl && (
                          <img
                            src={p.imageUrl}
                            alt={p.title}
                            style={{
                              width: '56px',
                              height: '56px',
                              objectFit: 'cover',
                              borderRadius: '10px',
                              border: '1px solid rgba(249, 115, 22, 0.25)'
                            }}
                          />
                        )}
                        <div>
                          <div style={{ fontWeight: 700, fontSize: '15px', color: '#fff7ed' }}>{p.title}</div>
                          <div style={{ fontSize: '12px', color: '#d6c3b3', marginTop: '3px' }}>
                            <span style={{ color: '#fb923c', fontWeight: 700 }}>₹{Number(p.price).toLocaleString('en-IN')}</span>
                            {' • '}
                            {p.category || 'Electronics'}
                            {' • '}
                            Seller: {p.sellerName || 'Unknown'}
                            {' • '}
                            {p.city || 'India'}
                          </div>
                        </div>
                      </div>
                      <button onClick={() => handleDeleteProduct(p)} style={btnDanger}>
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
