import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { useTranslation } from 'react-i18next';
import XRayViewer from './XRayViewer';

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

function formatDate(dateStr) {
  const d = new Date(dateStr);
  return d.toLocaleDateString('en-IN', {
    day: '2-digit', month: 'short', year: 'numeric',
    hour: '2-digit', minute: '2-digit'
  });
}

export default function History({ token, showToast }) {
  const [reports, setReports] = useState([]);
  const [fetching, setFetching] = useState(true);
  const [downloadingId, setDownloadingId] = useState(null);
  const [expandedId, setExpandedId] = useState(null);
  const { t, i18n } = useTranslation();

  const fetchHistory = async () => {
    setFetching(true);
    try {
      const res = await axios.get('/api/reports', {
        headers: { Authorization: 'Bearer ' + token }
      });
      if (res.data.ok) setReports(res.data.reports);
    } catch (e) {
      console.error('History fetch failed:', e);
      showToast('Failed to load report history');
    }
    setFetching(false);
  };

  useEffect(() => { fetchHistory(); }, []);

  const downloadPdf = async (id) => {
    setDownloadingId(id);
    try {
      const res = await axios.get(`/api/reports/${id}/pdf?lang=${i18n.language}`, {
        headers: { Authorization: 'Bearer ' + token },
        responseType: 'blob'
      });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const a = document.createElement('a');
      a.href = url;
      a.download = `PneumoShield_Report_${id}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
      showToast('📄 PDF report downloaded');
    } catch (e) {
      console.error('PDF download error:', e);
      showToast('❌ Failed to generate PDF report');
    }
    setDownloadingId(null);
  };

  const deleteReport = async (id) => {
    const confirmed = window.confirm(
      'Permanently delete this report and all associated X-ray images and PDF files?'
    );
    if (!confirmed) return;
    try {
      const res = await axios.delete(`/api/reports/${id}`, {
        headers: { Authorization: 'Bearer ' + token }
      });
      if (res.data.ok) {
        setReports(reports.filter(r => r._id !== id));
        if (expandedId === id) setExpandedId(null);
        showToast('🗑️ Report deleted successfully');
      }
    } catch (e) {
      console.error('Delete report failed:', e);
      showToast('❌ Failed to delete report');
    }
  };

  const toggleExpand = (id) => setExpandedId(prev => prev === id ? null : id);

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
            background: 'linear-gradient(90deg,#00d4ff,#0ea5e9)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent'
          }}>
            Diagnostic History
          </span>
          {reports.length > 0 && (
            <span style={{
              fontSize: '0.75rem',
              fontWeight: 700,
              background: 'rgba(0,212,255,0.10)',
              border: '1px solid rgba(0,212,255,0.2)',
              borderRadius: 99,
              padding: '3px 12px',
              color: '#00d4ff'
            }}>
              {reports.length} {reports.length === 1 ? 'Report' : 'Reports'}
            </span>
          )}
        </h2>
        <p style={{ color: '#64748b', fontSize: '0.85rem', marginTop: 6 }}>
          All your past chest X-ray analyses — only visible to you
        </p>
      </div>

      {/* ── LOADING STATE ── */}
      {fetching && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {[1, 2, 3].map(n => (
            <div key={n} className="skeleton" style={{ height: 90, borderRadius: 14 }} />
          ))}
        </div>
      )}

      {/* ── EMPTY STATE ── */}
      {!fetching && reports.length === 0 && (
        <div className="glass-card">
          <div className="history-empty">
            <span className="history-empty-icon">📭</span>
            <div style={{ fontSize: '1rem', fontWeight: 700, color: '#e8f4fd', marginBottom: 8 }}>
              No reports yet
            </div>
            <div className="history-empty-text">
              Upload your first chest X-ray to start building your diagnostic archive.
            </div>
          </div>
        </div>
      )}

      {/* ── REPORT LIST ── */}
      {!fetching && reports.length > 0 && (
        <div className="history-grid">
          {reports.map((r, idx) => {
            const isPneumonia = r.prediction === 'PNEUMONIA';
            const sevClass = getSeverityClass(r.severity);
            const isExpanded = expandedId === r._id;
            const isDownloading = downloadingId === r._id;

            return (
              <div key={r._id} className="report-card animate-up" style={{ animationDelay: `${idx * 60}ms` }}>
                {/* Card Header */}
                <div className="report-card-header">
                  {/* Status dot */}
                  <div style={{
                    width: 10, height: 10, borderRadius: '50%', flexShrink: 0,
                    background: isPneumonia ? '#f43f5e' : '#10b981',
                    boxShadow: `0 0 8px ${isPneumonia ? '#f43f5e' : '#10b981'}`,
                    animation: 'dotPulse 2s ease-in-out infinite'
                  }} />

                  <div>
                    <div className={`report-card-prediction ${isPneumonia ? 'pneumonia' : 'normal'}`}>
                      {isPneumonia ? t('Pneumonia Detected') : t('Normal/Healthy')}
                    </div>
                    <div className="report-card-confidence">
                      {t('Confidence')}: {r.confidence?.toFixed(2)}%
                    </div>
                  </div>

                  <div className={`severity-badge ${sevClass}`} style={{ padding: '6px 12px', fontSize: '0.78rem' }}>
                    {getSeverityIcon(r.severity)} {r.severity}
                  </div>

                  <div className="report-card-date">{formatDate(r.createdAt)}</div>

                  {/* Expand toggle */}
                  <button
                    onClick={() => toggleExpand(r._id)}
                    style={{
                      background: isExpanded ? 'rgba(0,212,255,0.12)' : 'rgba(255,255,255,0.04)',
                      border: '1px solid',
                      borderColor: isExpanded ? 'rgba(0,212,255,0.3)' : 'rgba(255,255,255,0.08)',
                      borderRadius: 8,
                      padding: '6px 10px',
                      color: isExpanded ? '#00d4ff' : '#64748b',
                      fontSize: '0.78rem',
                      fontWeight: 600,
                      fontFamily: 'Inter, sans-serif',
                      cursor: 'pointer',
                      transition: 'all 0.2s ease',
                      whiteSpace: 'nowrap',
                      flexShrink: 0
                    }}
                  >
                    {isExpanded ? '▲ Collapse' : '▼ View Images'}
                  </button>
                </div>

                {/* Suggestions */}
                <div className="report-card-meta">
                  <div className="suggestions-box" style={{ margin: 0 }}>
                    <div className="suggestions-label">💊 {t('Suggestions')}</div>
                    {r.suggestions}
                  </div>
                </div>

                {/* Expanded X-Ray Viewer */}
                {isExpanded && (
                  <div className="animate-up" style={{
                    marginBottom: 14,
                    padding: '16px',
                    background: 'rgba(0,0,0,0.3)',
                    borderRadius: 12,
                    border: '1px solid rgba(0,212,255,0.08)'
                  }}>
                    <div style={{
                      fontSize: '0.72rem',
                      fontWeight: 700,
                      color: '#64748b',
                      textTransform: 'uppercase',
                      letterSpacing: '0.8px',
                      marginBottom: 12
                    }}>
                      🔬 Radiograph Panels
                    </div>
                    <XRayViewer
                      originalImage={r.originalImage}
                      heatmapImage={r.heatmapImage}
                      enhancedImage={r.enhancedImage}
                    />
                  </div>
                )}

                {/* Actions */}
                <div className="report-card-actions">
                  <button
                    className="btn-success"
                    onClick={() => downloadPdf(r._id)}
                    disabled={isDownloading}
                    title="Download full PDF report with heatmap images"
                  >
                    {isDownloading
                      ? <><div className="spinner" style={{ borderTopColor: '#10b981', borderColor: 'rgba(16,185,129,0.2)', width: 14, height: 14 }} /> Generating...</>
                      : <>📄 {t('Download PDF')}</>
                    }
                  </button>
                  <button
                    className="btn-danger"
                    onClick={() => deleteReport(r._id)}
                    title="Permanently delete this report and all images"
                  >
                    🗑️ {t('Delete')}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
