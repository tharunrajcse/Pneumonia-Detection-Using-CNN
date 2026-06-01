import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';

const PANELS = [
  {
    key: 'original',
    label: (t) => t('Original X-Ray'),
    icon: '🩻',
    description: 'Raw chest radiograph'
  },
  {
    key: 'enhanced',
    label: (t) => t('DHE Contrast Enhanced'),
    icon: '⚡',
    description: 'CLAHE contrast boost'
  },
  {
    key: 'heatmap',
    label: (t) => t('Grad-CAM Spatial Heatmap'),
    icon: '🌡️',
    description: 'AI activation map'
  },
];

export default function XRayViewer({ originalImage, heatmapImage, enhancedImage }) {
  const { t } = useTranslation();
  const [lightbox, setLightbox] = useState(null); // { src, label }
  const [hoveredPanel, setHoveredPanel] = useState(null);

  if (!originalImage) return null;

  const getImgSrc = (path) => path ? '/' + path : null;

  const images = {
    original: getImgSrc(originalImage),
    enhanced: getImgSrc(enhancedImage),
    heatmap: getImgSrc(heatmapImage),
  };

  const availablePanels = PANELS.filter(p => images[p.key]);

  return (
    <>
      {/* ── PANEL GRID ── */}
      <div className="xray-panels-grid">
        {availablePanels.map((panel) => {
          const src = images[panel.key];
          return (
            <div
              key={panel.key}
              className={`xray-panel ${hoveredPanel === panel.key ? 'active-panel' : ''}`}
              onClick={() => setLightbox({ src, label: panel.label(t), icon: panel.icon, desc: panel.description })}
              onMouseEnter={() => setHoveredPanel(panel.key)}
              onMouseLeave={() => setHoveredPanel(null)}
              title={`Click to enlarge — ${panel.label(t)}`}
            >
              <img
                src={src}
                alt={panel.label(t)}
                loading="lazy"
              />
              <div className="xray-panel-caption">
                {panel.icon} {panel.label(t)}
              </div>
            </div>
          );
        })}
      </div>

      {/* Legend row */}
      <div style={{
        display: 'flex',
        gap: 16,
        marginTop: 14,
        flexWrap: 'wrap'
      }}>
        {availablePanels.map(p => (
          <div key={p.key} style={{
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            fontSize: '0.72rem',
            color: '#64748b'
          }}>
            <span>{p.icon}</span>
            <span style={{ fontWeight: 600, color: '#94a3b8' }}>{p.label(t)}</span>
            <span>— {p.description}</span>
          </div>
        ))}
      </div>

      {/* ── LIGHTBOX ── */}
      {lightbox && (
        <div
          className="xray-lightbox"
          onClick={() => setLightbox(null)}
        >
          <button
            className="xray-lightbox-close"
            onClick={() => setLightbox(null)}
          >
            ✕
          </button>
          <img
            src={lightbox.src}
            alt={lightbox.label}
            onClick={e => e.stopPropagation()}
          />
          <div className="xray-lightbox-label">
            {lightbox.icon} {lightbox.label} · {lightbox.desc}
          </div>
        </div>
      )}
    </>
  );
}
