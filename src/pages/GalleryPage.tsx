import React, { useMemo, useState } from 'react';
import { Maximize2, Search } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ArchivalPlate } from '../components/ArchivalPlate';
import { LightboxModal } from '../components/LightboxModal';
import { filterGalleryItems } from '../utils/archiveLogic';
import { formatShahanshahiDate } from '../utils/shahanshahi';
import type { GalleryCategory } from '../types/archive';

export const GalleryPage: React.FC = () => {
  const { locale, t, gallery } = useApp();
  const [category, setCategory] = useState<GalleryCategory | 'all'>('all');
  const [query, setQuery] = useState('');
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const items = useMemo(() => filterGalleryItems(gallery, category, query), [gallery, category, query]);

  const aspectMap = {
    '4:3': 'aspect-[4/3]',
    '3:4': 'aspect-[3/4]',
    '16:9': 'aspect-[16/9]',
    '1:1': 'aspect-square',
  };

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-8 py-14 sm:py-20 space-y-12">
      <header className="pb-8 border-b border-[var(--border-hairline)] space-y-3">
        <h1 className="font-editorial text-4xl sm:text-5xl font-medium">{t.gallery.title}</h1>
        <p className="text-base text-[var(--ink-secondary)] max-w-2xl">{t.gallery.subtitle}</p>
      </header>

      {/* Filters & Search */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-1.5 bg-[var(--bg-surface)] p-1 rounded-lg border border-[var(--border-hairline)]">
          {(
            [
              ['all', t.gallery.catAll],
              ['human_moments', t.gallery.catMoments],
              ['remembrance', t.gallery.catRemembrance],
              ['humanitarian_work', t.gallery.catWork],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setCategory(key)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                category === key
                  ? 'bg-[var(--ink-primary)] text-[var(--bg-canvas)]'
                  : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <label className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-[var(--ink-muted)] absolute top-1/2 -translate-y-1/2 start-3 pointer-events-none" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.gallery.searchPlaceholder}
            className="w-full ps-9 pe-3 py-2 text-sm bg-[var(--bg-elevated)] border border-[var(--border-hairline)] rounded-md text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:outline-none focus:border-[var(--accent-crimson)]"
          />
        </label>
      </div>

      {/* Editorial Multi-Aspect Gallery */}
      {items.length === 0 ? (
        <div className="py-16 text-center border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-sm text-[var(--ink-secondary)]">
          {t.gallery.noResults}
        </div>
      ) : (
        <div className="columns-1 md:columns-2 gap-8 space-y-8">
          {items.map((item, idx) => (
            <figure
              key={item.id}
              className="break-inside-avoid border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-5 space-y-4"
            >
              <div className="relative group">
                <ArchivalPlate
                  src={item.imageUrl}
                  alt={item.title[locale]}
                  accessionCode={item.accessionCode}
                  subtitle={item.caption[locale]}
                  motif={item.motif}
                  monochrome={item.category === 'remembrance'}
                  aspectClass={aspectMap[item.aspectRatio]}
                />
                <button
                  type="button"
                  onClick={() => setLightboxIndex(idx)}
                  aria-label={`Inspect ${item.title[locale]}`}
                  className="absolute bottom-3 end-3 p-2 bg-[#171918]/85 text-[#F3F0E8] rounded-md opacity-90 hover:opacity-100 transition-opacity cursor-pointer"
                >
                  <Maximize2 className="w-4 h-4" />
                </button>
              </div>

              <figcaption className="space-y-1.5">
                <div className="text-xs font-mono-archival text-[var(--ink-muted)]">
                  {item.accessionCode} · {formatShahanshahiDate(item.dateIso, locale)}
                </div>
                <h2 className="font-editorial text-2xl font-medium">{item.title[locale]}</h2>
                <p className="text-sm text-[var(--ink-secondary)] leading-relaxed">
                  {item.caption[locale]}
                </p>
                <div className="text-xs text-[var(--accent-botanical)] pt-1">
                  {item.imageUrl ? t.gallery.consentVerified : item.consentNote[locale]}
                </div>
              </figcaption>
            </figure>
          ))}
        </div>
      )}

      <LightboxModal
        items={items}
        activeIndex={lightboxIndex}
        locale={locale}
        hint={t.gallery.lightboxHint}
        onClose={() => setLightboxIndex(null)}
        onNavigate={(next) => setLightboxIndex(next)}
      />
    </div>
  );
};
