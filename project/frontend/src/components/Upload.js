import React, { useState, useRef, useCallback } from 'react';
import axios from 'axios';
import { useTranslation } from 'react-i18next';
import XRayViewer from './XRayViewer';

const ALLOWED_TYPES = [
  'image/png', 'image/jpeg', 'image/jpg',
  'image/bmp', 'image/webp', 'image/tiff', 'application/pdf'
];

function getSeverityClass(severity) {
  if (!severity) return 'low';
  const s = severity.toLowerCase();
  if (s.includes('high')) return 'high';
  if (s.includes('medium')) return 'medium';
  return 'low';
}

function getSeverityIcon(severity) {
  if (!severity) return '🟢';
  const s = severity.toLowerCase();
  if (s.includes('high')) return '🔴';
  if (s.includes('medium')) return '🟡';
  return '🟢';
}

export default function Upload({ token, showToast }) {
  const [file, setFile] = useState(null);
  const [patientName, setPatientName] = useState('');
  const [dragOver, setDragOver] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errMsg, setErrMsg] = useState('');
  const [report, setReport] = useState(null);
  const { t, i18n } = useTranslation();
  const inputRef = useRef(null);

  // ── File Validation ────────────────────────────────────────
  const validateAndSet = useCallback((selected) => {
    if (!selected) return;
    const name = selected.name.toLowerCase();
    if (name.endsWith('.zip') || name.endsWith('.rar') || name.endsWith('.7z')) {
      setErrMsg(t('Zip unsupported'));
      setFile(null);
      return;
    }
    if (!ALLOWED_TYPES.includes(selected.type) && !name.endsWith('.pdf')) {
      setErrMsg(t('Invalid file'));
      setFile(null);
      return;
    }
    setFile(selected);
    setErrMsg('');
    setReport(null);
  }, [t]);

  // ── Input change ────────────────────────────────────────────
  const onInputChange = (e) => {
    const f = e.target.files[0];
    validateAndSet(f);
  };

  // ── Drag-and-Drop ───────────────────────────────────────────
  const onDragOver = (e) => { e.preventDefault(); setDragOver(true); };
  const onDragLeave = () => setDragOver(false);
  const onDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    const f = e.dataTransfer.files[0];
    validateAndSet(f);
  };

  const clearFile = () => {
    setFile(null);
    setErrMsg('');
    setReport(null);
    if (inputRef.current) inputRef.current.value = '';
  };

  // ── Submit ──────────────────────────────────────────────────
  const submit = async (e) => {
    e.preventDefault();
    if (!file) { setErrMsg(t('No file')); return; }

    const fd = new FormData();
    fd.append('file', file);
    fd.append('language', i18n.language);
    if (patientName.trim()) fd.append('patientName', patientName.trim());

    setLoading(true);
    setErrMsg('');
    setReport(null);

    try {
      const res = await axios.post('/api/reports/upload', fd, {
        headers: {
          Authorization: 'Bearer ' + token,
          'Content-Type': 'multipart/form-data'
        }
      });
      setReport(res.data.report);
      showToast('✅ Analysis complete');
    } catch (err) {
      setErrMsg(err.response?.data?.message || 'Upload or analysis failed. Please retry.');
    }
    setLoading(false);
  };

  const isPdf = file?.name?.toLowerCase().endsWith('.pdf');
  const severityClass = getSeverityClass(report?.severity);

  return (
    <div>
      {/* ── PAGE HEADER ── */}
      <div style={{ marginBottom: 24 }}>
        <h2 style={{
          fontSize: '1.4rem',
          fontWeight: 800,
          color: '#e8f4fd',
          margin: 0,
          display: 'flex',
          alignItems: 'center',
          gap: 10
        }}>
          <span style={{
            background: 'linear-gradient(135deg,#00d4ff,#0ea5e9)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent'
          }}>Chest X-Ray Analysis</span>
        </h2>
        <p style={{ color: '#64748b', fontSize: '0.85rem', marginTop: 6 }}>
          Upload a chest radiograph to detect pneumonia using AI diagnostics
        </p>
      </div>

      <div className="upload-layout">
        {/* ── LEFT: Drop Zone ── */}
        <div className="glass-card" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="section-title">
            <div className="section-title-icon">📤</div>
            {t('Upload')} / {t('Analyze')}
            <span className="section-badge">AI Powered</span>
          </div>

          {/* Drop Zone */}
          <div
            className={`drop-zone${dragOver ? ' drag-over' : ''}`}
            onDragOver={onDragOver}
            onDragLeave={onDragLeave}
            onDrop={onDrop}
            onClick={() => inputRef.current?.click()}
            role="button"
            tabIndex={0}
            onKeyDown={e => e.key === 'Enter' && inputRef.current?.click()}
          >
            <input
              ref={inputRef}
              type="file"
              accept=".png,.jpg,.jpeg,.bmp,.webp,.tiff,.pdf"
              onChange={onInputChange}
              style={{ display: 'none' }}
              id="report-file"
            />
            <span className="drop-zone-icon">
              {dragOver ? '📂' : '🩻'}
            </span>
            <span className="drop-zone-label">
              {dragOver ? 'Release to upload' : t('Choose file')}
            </span>
            <span className="drop-zone-sub">
              Drag & drop here, or click to browse
            </span>
            <div className="drop-zone-formats">
              {['PNG', 'JPG', 'BMP', 'WEBP', 'TIFF', 'PDF'].map(f => (
                <span key={f} className="format-pill">{f}</span>
              ))}
            </div>
          </div>

          {/* File preview */}
          {file && (
            <div className="file-preview-card">
              <span className="file-preview-icon">{isPdf ? '📄' : '🖼️'}</span>
              <div className="file-preview-info">
                <div className="file-preview-name">{file.name}</div>
                <div className="file-preview-size">
                  {isPdf ? 'PDF Document' : `${(file.size / (1024 * 1024)).toFixed(2)} MB`}
                </div>
              </div>
              <button className="file-clear-btn" onClick={clearFile} type="button" title="Remove file">✕</button>
            </div>
          )}

          {/* Error */}
          {errMsg && <div className="upload-error">⚠️ {errMsg}</div>}

          {/* Analyze Button */}
          <button
            className="analyze-btn"
            onClick={submit}
            disabled={loading || !file}
            type="button"
          >
            {loading ? (
              <><div className="spinner" /> Analyzing radiograph...</>
            ) : (
              <>🧠 {t('Initiate Analysis')}</>
            )}
          </button>

          {loading && (
            <div style={{
              background: 'rgba(0,212,255,0.05)',
              border: '1px solid rgba(0,212,255,0.12)',
              borderRadius: 10,
              padding: '12px 16px',
              fontSize: '0.8rem',
              color: '#64748b',
              lineHeight: 1.6
            }}>
              <div style={{ fontWeight: 600, color: '#00d4ff', marginBottom: 6 }}>⚡ Processing pipeline</div>
              <div>→ PDF extraction (if applicable)</div>
              <div>→ CNN classification model</div>
              <div>→ CLAHE DHE enhancement</div>
              <div>→ Grad-CAM heatmap generation</div>
            </div>
          )}
        </div>

        {/* ── RIGHT: Patient Details ── */}
        <div className="glass-card patient-panel">
          <div className="section-title">
            <div className="section-title-icon">🏥</div>
            {t('Patient Details')}
          </div>

          <div className="form-group">
            <label className="form-label">{t('Patient Name')}</label>
            <input
              className="form-input"
              type="text"
              placeholder="Optional — patient identifier"
              value={patientName}
              onChange={e => setPatientName(e.target.value)}
            />
          </div>

          <div className="form-group">
            <label className="form-label">Selected Language</label>
            <div style={{
              padding: '10px 14px',
              background: 'rgba(0,212,255,0.05)',
              border: '1px solid rgba(0,212,255,0.14)',
              borderRadius: 10,
              fontSize: '0.85rem',
              color: '#94a3b8'
            }}>
              🌐 {i18n.language.toUpperCase()} — {
                { en: 'English', hi: 'हिंदी', ta: 'தமிழ்', te: 'తెలుగు', ml: 'മലയാളം' }[i18n.language] || i18n.language
              }
            </div>
          </div>

          {/* Clinical info box */}
          <div style={{
            background: 'rgba(99,102,241,0.06)',
            border: '1px solid rgba(99,102,241,0.15)',
            borderRadius: 12,
            padding: '16px',
            fontSize: '0.8rem',
            color: '#94a3b8',
            lineHeight: 1.7,
            marginTop: 4
          }}>
            <div style={{ color: '#a5b4fc', fontWeight: 700, marginBottom: 6 }}>ℹ️ How it works</div>
            <div>1. Upload a chest X-ray (PNG/JPG) or clinical PDF</div>
            <div>2. CNN model classifies Pneumonia vs Normal</div>
            <div>3. Grad-CAM highlights infection regions</div>
            <div>4. DHE contrast enhancement applied</div>
            <div>5. PDF report generated in your language</div>
          </div>

          <div style={{
            fontSize: '0.72rem',
            color: '#4a6080',
            lineHeight: 1.6,
            padding: '10px 14px',
            background: 'rgba(244,63,94,0.04)',
            border: '1px solid rgba(244,63,94,0.10)',
            borderRadius: 8
          }}>
            ⚠️ <strong style={{ color: '#f43f5e' }}>Disclaimer:</strong> This tool is for informational
            purposes only. Always consult a qualified medical professional.
          </div>
        </div>
      </div>

      {/* ── RESULT SECTION ── */}
      {report && (
        <div style={{ marginTop: 28 }} className="animate-up">
          {/* Result Banner */}
          <div className={`result-banner ${report.prediction === 'PNEUMONIA' ? 'pneumonia' : 'normal'}`}>
            <span className="result-icon">
              {report.prediction === 'PNEUMONIA' ? '🫁' : '✅'}
            </span>
            <div className="result-text">
              <div className={`result-label ${report.prediction === 'PNEUMONIA' ? 'pneumonia' : 'normal'}`}>
                {report.prediction === 'PNEUMONIA' ? t('Pneumonia Detected') : t('Normal/Healthy')}
              </div>
              <div className="result-confidence">
                {t('Confidence')}: <strong>{report.confidence?.toFixed(2)}%</strong> · AI Neural Network Classification
              </div>
            </div>
          </div>

          {/* Severity + Suggestions */}
          <div className="glass-card" style={{ marginTop: 16, padding: '20px 24px' }}>
            <div style={{
              fontSize: '0.72rem',
              fontWeight: 700,
              color: '#64748b',
              textTransform: 'uppercase',
              letterSpacing: '0.8px',
              marginBottom: 14,
              display: 'flex',
              alignItems: 'center',
              gap: 6
            }}>
              📊 {t('Result')}
            </div>

            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'flex-start', marginBottom: 14 }}>
              <div className={`severity-badge ${severityClass}`}>
                {getSeverityIcon(report.severity)} {t('Severity')}: {report.severity}
              </div>
            </div>

            <div className="suggestions-box">
              <div className="suggestions-label">💊 {t('Suggestions')}</div>
              {report.suggestions}
            </div>
          </div>

          {/* X-Ray Image Viewer */}
          <div className="glass-card" style={{ marginTop: 16 }}>
            <div className="section-title">
              <div className="section-title-icon">🔬</div>
              Radiograph Analysis
              <span className="section-badge">Click to enlarge</span>
            </div>
            <XRayViewer
              originalImage={report.originalImage}
              heatmapImage={report.heatmapImage}
              enhancedImage={report.enhancedImage}
            />
          </div>
        </div>
      )}
    </div>
  );
}
