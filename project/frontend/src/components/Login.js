import React, { useState } from 'react';
import axios from 'axios';
import { useTranslation } from 'react-i18next';

export default function Login({ onLogin, showToast }) {
  const { t } = useTranslation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [err, setErr] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPw, setShowPw] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (!email || !password) {
      setErr('Please fill in all fields.');
      return;
    }
    setLoading(true);
    setErr('');
    try {
      const res = await axios.post('/api/auth/login', { email, password });
      showToast('✅ Logged in successfully');
      onLogin(res.data.token);
    } catch (e) {
      const msg = e.response?.data?.message || 'Login failed. Check credentials.';
      setErr(msg);
      showToast(msg);
    }
    setLoading(false);
  };

  return (
    <div className="auth-card animate-up">
      <div className="auth-card-title">
        <div className="auth-card-title-icon">🔑</div>
        Sign In to Your Account
      </div>

      {err && <div className="form-error">{err}</div>}

      <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div className="form-group">
          <label className="form-label">{t('Email')}</label>
          <input
            className="form-input"
            type="email"
            placeholder="doctor@hospital.com"
            value={email}
            onChange={e => setEmail(e.target.value)}
            autoComplete="email"
          />
        </div>

        <div className="form-group">
          <label className="form-label">{t('Password')}</label>
          <div style={{ position: 'relative' }}>
            <input
              className="form-input"
              type={showPw ? 'text' : 'password'}
              placeholder="••••••••"
              value={password}
              onChange={e => setPassword(e.target.value)}
              autoComplete="current-password"
              style={{ paddingRight: 44 }}
            />
            <button
              type="button"
              onClick={() => setShowPw(!showPw)}
              style={{
                position: 'absolute',
                right: 12,
                top: '50%',
                transform: 'translateY(-50%)',
                background: 'none',
                border: 'none',
                cursor: 'pointer',
                color: '#64748b',
                fontSize: 16,
                padding: 0,
                width: 'auto'
              }}
            >
              {showPw ? '🙈' : '👁️'}
            </button>
          </div>
        </div>

        <button
          type="submit"
          className="btn-primary"
          disabled={loading}
          style={{ marginTop: 4 }}
        >
          {loading
            ? <><div className="spinner" /> Authenticating...</>
            : <>{t('Login')} →</>
          }
        </button>
      </form>
    </div>
  );
}
