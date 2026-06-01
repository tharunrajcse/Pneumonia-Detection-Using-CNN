import React, { useState } from 'react';
import Login from './components/Login';
import Register from './components/Register';
import Dashboard from './components/Dashboard';
import Toast from './components/Toast';

function App() {
  const [token, setToken] = useState(() => localStorage.getItem('token'));
  const [toast, setToast] = useState('');
  const [authTab, setAuthTab] = useState('login'); // 'login' | 'register'

  const handleLogin = (t) => { localStorage.setItem('token', t); setToken(t); };
  const handleLogout = () => { localStorage.removeItem('token'); setToken(null); };
  const showToast = (msg) => { setToast(msg); setTimeout(() => setToast(''), 3500); };

  if (!token) {
    return (
      <div className="auth-page">
        {/* Ambient orbs */}
        <div className="auth-bg-orbs">
          <div className="orb orb-1" />
          <div className="orb orb-2" />
          <div className="orb orb-3" />
        </div>

        <div style={{ position: 'relative', zIndex: 1, width: '100%', maxWidth: 920 }}>
          {/* Hero branding */}
          <div className="auth-hero">
            <div className="auth-hero-logo">
              <div className="auth-hero-icon">🫁</div>
              <span className="auth-hero-title">PneumoShield AI</span>
            </div>
            <p className="auth-hero-sub">
              Advanced Chest Radiograph Diagnostics · Powered by Deep Learning
            </p>
          </div>

          {/* Tab switcher */}
          <div style={{
            display: 'flex',
            justifyContent: 'center',
            gap: 10,
            marginBottom: 24
          }}>
            <button
              onClick={() => setAuthTab('login')}
              style={{
                padding: '9px 28px',
                borderRadius: 10,
                border: '1px solid',
                borderColor: authTab === 'login' ? 'rgba(0,212,255,0.4)' : 'rgba(0,212,255,0.12)',
                background: authTab === 'login' ? 'rgba(0,212,255,0.12)' : 'transparent',
                color: authTab === 'login' ? '#00d4ff' : '#94a3b8',
                fontWeight: 700,
                fontFamily: 'Inter, sans-serif',
                fontSize: '0.88rem',
                cursor: 'pointer',
                transition: 'all 0.2s ease'
              }}
            >
              🔑 Sign In
            </button>
            <button
              onClick={() => setAuthTab('register')}
              style={{
                padding: '9px 28px',
                borderRadius: 10,
                border: '1px solid',
                borderColor: authTab === 'register' ? 'rgba(0,212,255,0.4)' : 'rgba(0,212,255,0.12)',
                background: authTab === 'register' ? 'rgba(0,212,255,0.12)' : 'transparent',
                color: authTab === 'register' ? '#00d4ff' : '#94a3b8',
                fontWeight: 700,
                fontFamily: 'Inter, sans-serif',
                fontSize: '0.88rem',
                cursor: 'pointer',
                transition: 'all 0.2s ease'
              }}
            >
              ✨ Create Account
            </button>
          </div>

          {/* Auth Cards */}
          <div style={{ maxWidth: 440, margin: '0 auto' }}>
            {authTab === 'login'
              ? <Login onLogin={handleLogin} showToast={showToast} />
              : <Register showToast={showToast} onRegistered={() => setAuthTab('login')} />
            }
          </div>

          {/* Feature pills */}
          <div style={{
            display: 'flex',
            justifyContent: 'center',
            gap: 10,
            flexWrap: 'wrap',
            marginTop: 28
          }}>
            {['🧠 CNN Deep Learning', '🌡️ Grad-CAM Heatmap', '📋 PDF Reports', '🌍 Multilingual'].map(f => (
              <span key={f} style={{
                fontSize: '0.72rem',
                fontWeight: 600,
                padding: '5px 12px',
                borderRadius: 99,
                background: 'rgba(0,212,255,0.07)',
                border: '1px solid rgba(0,212,255,0.14)',
                color: '#94a3b8'
              }}>{f}</span>
            ))}
          </div>
        </div>

        <Toast message={toast} />
      </div>
    );
  }

  return (
    <>
      <Dashboard token={token} onLogout={handleLogout} showToast={showToast} />
      <Toast message={toast} />
    </>
  );
}

export default App;
