import React, { useState } from 'react';
import type { GalleryItem } from '../types/archive';

interface ArchivalPlateProps {
  src?: string;
  alt: string;
  accessionCode: string;
  subtitle?: string;
  motif?: GalleryItem['motif'];
  monochrome?: boolean;
  aspectClass?: string;
}

/**
 * Museum-quality reusable image frame.
 * Renders authorized photographs with referrerPolicy="no-referrer" and gracefully
 * presents a refined archival placeholder composition when awaiting authorized upload.
 */
export const ArchivalPlate: React.FC<ArchivalPlateProps> = ({
  src,
  alt,
  accessionCode,
  subtitle,
  motif = 'sunlight',
  monochrome = false,
  aspectClass = 'aspect-[4/3]',
}) => {
  const [imgError, setImgError] = useState(false);

  if (src && !imgError) {
    return (
      <div className={`relative w-full overflow-hidden bg-[var(--bg-surface)] ${aspectClass}`}>
        <img
          src={src}
          alt={alt}
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          className={`w-full h-full object-cover transition-transform duration-500 ${
            monochrome ? 'grayscale contrast-105' : ''
          }`}
        />
      </div>
    );
  }

  return (
    <div
      className={`relative w-full overflow-hidden border border-[var(--border-hairline)] bg-[var(--bg-surface)] flex flex-col justify-between p-5 ${aspectClass}`}
      aria-label={alt}
    >
      <div className="flex items-center justify-between text-[11px] font-mono-archival text-[var(--ink-muted)]">
        <span>{accessionCode}</span>
        <span>2584 / 2585</span>
      </div>

      {/* Minimalist Architectural / Botanical SVG Motif */}
      <div className="flex-1 flex items-center justify-center py-4">
        {motif === 'sunlight' && (
          <svg viewBox="0 0 120 80" className="w-28 h-20 text-[var(--accent-crimson)]/65" fill="none">
            <path d="M20 60 H100" stroke="currentColor" strokeWidth="1.2" />
            <path d="M36 60 A24 24 0 0 1 84 60" stroke="currentColor" strokeWidth="1.5" />
            <path d="M60 18 V28 M34 29 L41 36 M86 29 L79 36" stroke="currentColor" strokeWidth="1.2" />
          </svg>
        )}
        {motif === 'cypress' && (
          <svg viewBox="0 0 120 90" className="w-24 h-20 text-[var(--ink-secondary)]/70" fill="none">
            <path d="M60 12 C48 32 45 54 60 72 C75 54 72 32 60 12 Z" stroke="currentColor" strokeWidth="1.3" />
            <path d="M60 72 V82 M42 82 H78" stroke="currentColor" strokeWidth="1.2" />
          </svg>
        )}
        {motif === 'garden' && (
          <svg viewBox="0 0 120 80" className="w-28 h-20 text-[var(--accent-botanical)]/75" fill="none">
            <circle cx="60" cy="40" r="22" stroke="currentColor" strokeWidth="1.2" />
            <path d="M60 22 V58 M42 40 H78" stroke="currentColor" strokeWidth="1" />
          </svg>
        )}
        {(motif === 'notebook' || motif === 'lantern' || motif === 'water') && (
          <svg viewBox="0 0 120 80" className="w-28 h-20 text-[var(--ink-secondary)]/65" fill="none">
            <rect x="34" y="20" width="52" height="40" stroke="currentColor" strokeWidth="1.2" />
            <path d="M44 33 H76 M44 43 H68" stroke="currentColor" strokeWidth="1.1" />
          </svg>
        )}
      </div>

      <div className="text-xs text-[var(--ink-secondary)] leading-snug text-center">
        {subtitle || alt}
      </div>
    </div>
  );
};
