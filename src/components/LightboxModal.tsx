import React, { useEffect } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import type { GalleryItem, LocaleCode } from '../types/archive';
import { formatShahanshahiDate } from '../utils/shahanshahi';
import { ArchivalPlate } from './ArchivalPlate';

interface LightboxModalProps {
  items: GalleryItem[];
  activeIndex: number | null;
  locale: LocaleCode;
  hint: string;
  onClose: () => void;
  onNavigate: (index: number) => void;
}

export const LightboxModal: React.FC<LightboxModalProps> = ({
  items,
  activeIndex,
  locale,
  hint,
  onClose,
  onNavigate,
}) => {
  useEffect(() => {
    if (activeIndex === null) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') onNavigate((activeIndex + 1) % items.length);
      if (e.key === 'ArrowLeft') onNavigate((activeIndex - 1 + items.length) % items.length);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeIndex, items.length, onClose, onNavigate]);

  if (activeIndex === null || !items[activeIndex]) return null;
  const current = items[activeIndex];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={current.title[locale]}
      className="fixed inset-0 z-50 bg-[#111211]/95 text-[#F3F0E8] flex flex-col justify-between p-4 sm:p-8"
    >
      <div className="flex items-center justify-between">
        <div className="text-xs font-mono-archival text-[#AAA398]">
          {current.accessionCode} · {formatShahanshahiDate(current.dateIso, locale, true)}
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close full-screen viewer"
          className="p-2.5 rounded-md border border-white/15 hover:bg-white/10 transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="mx-auto max-w-3xl w-full flex items-center gap-4 my-auto py-4">
        <button
          type="button"
          onClick={() => onNavigate((activeIndex - 1 + items.length) % items.length)}
          aria-label="Previous plate"
          className="p-2.5 rounded-md border border-white/15 hover:bg-white/10 shrink-0 cursor-pointer"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>

        <div className="flex-1 space-y-4">
          <ArchivalPlate
            src={current.imageUrl}
            alt={current.title[locale]}
            accessionCode={current.accessionCode}
            subtitle={current.caption[locale]}
            motif={current.motif}
            monochrome={current.category === 'remembrance'}
            aspectClass="aspect-[16/10]"
          />
          <div>
            <h3 className="font-editorial text-2xl">{current.title[locale]}</h3>
            <p className="text-sm text-[#C4BDB2] mt-1">{current.caption[locale]}</p>
            <p className="text-xs text-[#938C81] mt-2">{current.consentNote[locale]}</p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onNavigate((activeIndex + 1) % items.length)}
          aria-label="Next plate"
          className="p-2.5 rounded-md border border-white/15 hover:bg-white/10 shrink-0 cursor-pointer"
        >
          <ChevronRight className="w-5 h-5" />
        </button>
      </div>

      <div className="text-center text-xs text-[#938C81]">{hint}</div>
    </div>
  );
};
