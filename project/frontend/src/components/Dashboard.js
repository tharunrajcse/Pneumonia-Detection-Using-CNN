import React, { useState } from 'react';
import Upload from './Upload';
import History from './History';
import { useTranslation } from 'react-i18next';

const LANGUAGES = [
  { code: 'en', label: '🇬🇧 English' },
  { code: 'hi', label: '🇮🇳 हिंदी' },
  { code: 'ta', label: '🇮🇳 தமிழ்' },
  { code: 'te', label: '🇮🇳 తెలుగు' },
  { code: 'ml', label: '🇮🇳 മലയാളം' },
];

export default function Dashboard({ token, onLogout, showToast }) {
  const [view, setView] = useState('upload');
  const { t, i18n } = useTranslation();

  const changeLang = (e) => i18n.changeLanguage(e.target.value);

  return (
    <div className="app-shell">
      {/* ── HEADER ── */}
      <header className="app-header">
        {/* Logo */}
        <div className="header-logo">
          <div className="header-logo-icon">🫁</div>
          <span className="header-logo-text">PneumoShield AI</span>
        </div>

        {/* Nav tabs */}
        <nav className="header-nav">
          <button
            className={`nav-tab ${view === 'upload' ? 'active' : ''}`}
            onClick={() => setView('upload')}
          >
            <span>📤</span>
            <span>{t('Upload')}</span>
          </button>
          <button
            className={`nav-tab ${view === 'history' ? 'active' : ''}`}
            onClick={() => setView('history')}
          >
            <span>📂</span>
            <span>{t('History')}</span>
          </button>
        </nav>

        {/* Right controls */}
        <div className="header-controls">
          {/* Language selector */}
          <div className="lang-select-wrapper">
            <select
              className="lang-select"
              onChange={changeLang}
              defaultValue={i18n.language}
              title={t('Language')}
            >
              {LANGUAGES.map(l => (
                <option key={l.code} value={l.code}>{l.label}</option>
              ))}
            </select>
          </div>

          {/* Logout */}
          <button className="btn-logout" onClick={onLogout}>
            ⏻ {t('Logout')}
          </button>
        </div>
      </header>

      {/* ── MAIN ── */}
      <main className="app-main">
        {view === 'upload'
          ? <Upload token={token} showToast={showToast} />
          : <History token={token} showToast={showToast} />
        }
      </main>

      {/* ── FOOTER ── */}
      <footer style={{
        textAlign: 'center',
        padding: '16px 24px',
        borderTop: '1px solid rgba(0,212,255,0.08)',
        fontSize: '0.72rem',
        color: '#4a6080',
        letterSpacing: '0.3px'
      }}>
        PneumoShield AI · Clinical Decision Support System · For informational use only
      </footer>
    </div>
  );
}
