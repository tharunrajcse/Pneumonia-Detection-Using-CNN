import React, { useState } from 'react';
import axios from 'axios';
import { useTranslation } from 'react-i18next';

export default function Register({ showToast, onRegistered }) {
  const { t } = useTranslation();
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [msg, setMsg] = useState('');
  const [isSuccess, setIsSuccess] = useState(false);
  const [loading, setLoading] = useState(false);
  const [showPw, setShowPw] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (!username || !email || password.length < 6) {
      setMsg('Username, valid email, and password (≥6 chars) are required.');
      setIsSuccess(false);
      return;
    }
    setLoading(true);
    setMsg('');
    try {
      await axios.post('/api/auth/register', { username, email, password });
      setMsg('Account created! You can now sign in.');
      setIsSuccess(true);
      showToast('✅ Registration successful');
      setTimeout(() => { if (onRegistered) onRegistered(); }, 1500);
    } catch (e) {
      const m = e.response?.data?.message || 'Registration failed. Try again.';
      setMsg(m);
      setIsSuccess(false);
      showToast(m);
    }
    setLoading(false);
  };

  return (
    <div className="auth-card animate-up">
      <div className="auth-card-title">
        <div className="auth-card-title-icon">✨</div>
        Create New Account
      </div>

      {msg && (
        <div className={isSuccess ? 'form-success-msg' : 'form-error'}>{msg}</div>
      )}

      <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div className="form-group">
          <label className="form-label">{t('Username')}</label>
          <input
            className="form-input"
            type="text"
            placeholder="dr.smith"
            value={username}
            onChange={e => setUsername(e.target.value)}
            autoComplete="username"
          />
        </div>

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
              placeholder="Min. 6 characters"
              value={password}
              onChange={e => setPassword(e.target.value)}
              autoComplete="new-password"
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
          {/* Password strength indicator */}
          {password.length > 0 && (
            <div style={{ display: 'flex', gap: 4, marginTop: 6 }}>
              {[1,2,3,4].map(n => (
                <div key={n} style={{
                  flex: 1,
                  height: 3,
                  borderRadius: 2,
                  background: password.length >= n * 3
                    ? (password.length < 6 ? '#f59e0b' : '#10b981')
                    : 'rgba(255,255,255,0.08)',
                  transition: 'background 0.3s ease'
                }} />
              ))}
            </div>
          )}
        </div>

        <button
          type="submit"
          className="btn-primary"
          disabled={loading}
          style={{ marginTop: 4 }}
        >
          {loading
            ? <><div className="spinner" /> Creating account...</>
            : <>{t('Register')} →</>
          }
        </button>
      </form>
    </div>
  );
}
