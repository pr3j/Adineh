import React, { useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowLeft, ArrowRight } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ScrollSanctuaryCanvas, type ChapterJumpItem } from '../three/ScrollSanctuaryCanvas';
import { ArchivalPlate } from '../components/ArchivalPlate';
import { summarizeFinancialLedger } from '../utils/archiveLogic';
import { formatCurrency } from '../utils/shahanshahi';

const CHAPTER_PROGRESS_TARGETS = [0, 0.19, 0.38, 0.57, 0.76, 0.94];

export const HomePage: React.FC = () => {
  const { locale, dir, monumentDigits, navigate, t, ledger, remembrance, gallery } = useApp();
  const ArrowIcon = dir === 'rtl' ? ArrowLeft : ArrowRight;
  const summary = summarizeFinancialLedger(ledger, 'all');

  const leadRemembrance = remembrance[0];
  const leadGallery = gallery[0];

  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const scrollProgressRef = useRef<number>(0);
  const [activeChapter, setActiveChapter] = useState<number>(0);
  const activeChapterRef = useRef<number>(0);
  const [focusLocked, setFocusLocked] = useState<boolean>(false);
  const focusLockedRef = useRef<boolean>(false);

  const handleFocusModeChange = (locked: boolean) => {
    focusLockedRef.current = locked;
    setFocusLocked(locked);
  };

  const chapters: ChapterJumpItem[] = [
    { index: 0, label: t.hero.chMonument, targetProgress: CHAPTER_PROGRESS_TARGETS[0] },
    { index: 1, label: t.hero.chAvenue, targetProgress: CHAPTER_PROGRESS_TARGETS[1] },
    { index: 2, label: t.hero.chRemembrance, targetProgress: CHAPTER_PROGRESS_TARGETS[2] },
    { index: 3, label: t.hero.chMoments, targetProgress: CHAPTER_PROGRESS_TARGETS[3] },
    { index: 4, label: t.hero.chLedger, targetProgress: CHAPTER_PROGRESS_TARGETS[4] },
    { index: 5, label: t.hero.chDawn, targetProgress: CHAPTER_PROGRESS_TARGETS[5] },
  ];

  useEffect(() => {
    const computeProgress = () => {
      if (focusLockedRef.current) return;
      const el = scrollContainerRef.current;
      if (!el) return;
      const totalScrollable = Math.max(1, el.offsetHeight - window.innerHeight);
      const p = Math.min(1, Math.max(0, window.scrollY / totalScrollable));
      scrollProgressRef.current = p;

      let nextChapter = 0;
      for (let i = CHAPTER_PROGRESS_TARGETS.length - 1; i >= 0; i--) {
        if (p >= CHAPTER_PROGRESS_TARGETS[i] - 0.08) {
          nextChapter = i;
          break;
        }
      }
      if (nextChapter !== activeChapterRef.current) {
        activeChapterRef.current = nextChapter;
        setActiveChapter(nextChapter);
      }
    };

    computeProgress();
    window.addEventListener('scroll', computeProgress, { passive: true });
    window.addEventListener('resize', computeProgress);
    return () => {
      window.removeEventListener('scroll', computeProgress);
      window.removeEventListener('resize', computeProgress);
    };
  }, []);

  const jumpToChapter = (progress: number) => {
    if (focusLockedRef.current) return;
    const el = scrollContainerRef.current;
    if (!el) return;
    const totalScrollable = Math.max(1, el.offsetHeight - window.innerHeight);
    window.scrollTo({
      top: Math.round(progress * totalScrollable),
      behavior: 'smooth',
    });
  };

  return (
    <div className="relative">
      {/* Persistent Continuous Persepolis Hall of the Hundred Columns 3D Stage (Homepage Only) */}
      <ScrollSanctuaryCanvas
        monumentDigits={monumentDigits}
        locale={locale}
        dir={dir}
        remembrance={remembrance}
        scrollProgressRef={scrollProgressRef}
        activeChapter={activeChapter}
        chapters={chapters}
        onJumpToChapter={jumpToChapter}
        onNavigate={navigate}
        onFocusModeChange={handleFocusModeChange}
        labels={{
          exportModel: t.hero.exportModel,
          hideControls: t.hero.hideControls,
          showControls: t.hero.showControls,
          proverbPersian: t.hero.proverbPersian,
          proverbTranslated: t.hero.proverbTranslated,
          viewMemorial: t.hero.viewMemorial,
          returnToHall: t.hero.returnToHall,
          hallMemorials: t.hero.hallMemorials,
          tourFlags: t.hero.tourFlags,
          fullRecord: t.hero.fullRecord,
          portraitPendingNote: t.remembrance.portraitPendingNote,
          dateKicker: t.home.dateKicker,
          headline: t.home.headline,
        }}
      />

      {/* Editorial Narrative Overlays: clean warm-ivory type leaving center hall nave unobstructed; fades out cleanly when inspecting a hanging banner */}
      <div
        ref={scrollContainerRef}
        className={`relative pointer-events-none transition-opacity duration-300 ${
          focusLocked ? 'opacity-0' : 'opacity-100'
        }`}
      >
        {/* CHAPTER 1: Threshold Stele (18/19 RTL or 8/9 LTR) & Northern Portico Approach */}
        <section
          aria-label={t.hero.chMonument}
          className="min-h-[100dvh] md:min-h-[104vh] flex flex-col justify-between px-4 sm:px-10 pt-20 sm:pt-24 pb-28 md:pb-36 mx-auto max-w-7xl"
        >
          {/* Quiet Persian Proverb over open courtyard sky */}
          <div className="relative z-10 text-[#f3f0e8] max-w-md pointer-events-auto bg-[#12100f]/72 px-4 py-3 rounded-sm border border-[#f3f0e8]/12 border-s-2 border-s-[#d4a66a]/75 shadow-lg">
            <p className="font-editorial text-xl sm:text-2xl leading-snug tracking-wide">
              {t.hero.proverbPersian}
            </p>
            <p className="mt-1 text-xs sm:text-sm text-[#e3ddd2]">
              {t.hero.proverbTranslated}
            </p>
          </div>

          {/* Open vertical breather on mobile so 18/19 or 8/9 threshold stele & portico stand unobstructed */}
          <div aria-hidden="true" className="h-[26vh] md:hidden" />

          {/* Bottom Split: Clean Limestone-Toned Headlines + Scroll Cue */}
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div className="relative z-10 text-[#f3f0e8] pointer-events-auto max-w-md lg:max-w-lg space-y-4 bg-[#12100f]/76 px-5 py-4 sm:px-6 sm:py-5 rounded-sm border border-[#f3f0e8]/14 border-s-2 border-s-[#d4a66a]/80 shadow-xl">
              <div className="pb-2 border-b border-[#0b9487]/55 flex items-center justify-between gap-2">
                <span className="text-xs font-mono-archival uppercase tracking-wider text-[#d4a66a]">
                  {t.home.dateKicker}
                </span>
                <img
                  src="/assets/aistudio/image_0a267939.png"
                  alt=""
                  aria-hidden="true"
                  className="w-5 h-5 object-contain opacity-90"
                />
              </div>

              <h1 className="font-editorial text-3xl sm:text-5xl lg:text-[3.05rem] font-medium leading-[1.08] text-balance">
                {t.home.headline}
              </h1>

              <div className="pt-2 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => navigate('/remembrance')}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-xs sm:text-sm font-semibold bg-[#f3f0e8] text-[#171918] rounded-sm hover:bg-[#e3ddd2] transition-colors cursor-pointer"
                >
                  <span>{t.home.primaryCta}</span>
                  <ArrowIcon className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/assistance')}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-xs sm:text-sm font-medium bg-[#171918]/90 border border-[#f3f0e8]/45 text-[#f3f0e8] rounded-sm hover:bg-[#232121] transition-colors cursor-pointer"
                >
                  <span>{t.home.secondaryCta}</span>
                </button>
              </div>
            </div>

            <button
              type="button"
              onClick={() => jumpToChapter(CHAPTER_PROGRESS_TARGETS[1])}
              className="relative z-10 pointer-events-auto self-start md:self-end inline-flex items-center gap-2 px-4 py-2 text-xs bg-[#171918]/86 border border-[#d4a66a]/55 text-[#f3f0e8] rounded-sm hover:bg-[#232121] transition-colors cursor-pointer"
            >
              <span>{t.hero.scrollCue}</span>
              <ArrowDown className="w-3.5 h-3.5 text-[#d4a66a]" />
            </button>
          </div>
        </section>

        {/* CHAPTER 2: Crossing the 16-Column Northern Portico into the Hall */}
        <section
          aria-label={t.hero.chAvenue}
          className="min-h-[115vh] flex items-center justify-end px-4 sm:px-10 pt-24 pb-36 mx-auto max-w-7xl"
        >
          <article className="relative z-10 text-[#f3f0e8] pointer-events-auto max-w-md space-y-5 p-6 sm:p-7 rounded-sm bg-[#131211]/78 border border-[#f3f0e8]/14 border-s-2 border-s-[#d4a66a]/75 shadow-xl">
            <div className="text-xs font-mono-archival tracking-wider pb-2 border-b border-[#d4a66a]/40 text-[#d4a66a] inline-block">
              02 · 2584 · 2585 · 2586
            </div>
            <h2 className="font-editorial text-4xl sm:text-[2.85rem] font-medium text-balance leading-[1.08]">
              {t.about.title}
            </h2>
            <p className="text-sm sm:text-base text-[#e3ddd2] leading-relaxed">
              {t.home.intro}
            </p>
            <div className="pt-2 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => navigate('/about')}
                className="inline-flex items-center gap-2 text-sm font-medium text-[#d4a66a] border-b border-[#d4a66a]/65 pb-1 hover:text-[#f3f0e8] transition-colors cursor-pointer"
              >
                <span>{t.nav.about}</span>
                <ArrowIcon className="w-4 h-4" />
              </button>
            </div>
          </article>
        </section>

        {/* CHAPTER 3: Hall of Hanging Memorial Banners Along the Columns */}
        <section
          aria-label={t.hero.chRemembrance}
          className="min-h-[120vh] flex items-center justify-start px-4 sm:px-10 pt-24 pb-36 mx-auto max-w-7xl"
        >
          <article className="pointer-events-auto max-w-xl grid grid-cols-1 sm:grid-cols-12 gap-6 items-center p-6 sm:p-7 rounded-sm bg-[#131211]/80 border border-[#f3f0e8]/14 border-s-2 border-s-[#d4a66a]/75 shadow-xl">
            <div className="relative z-10 sm:col-span-5">
              <ArchivalPlate
                src={leadRemembrance?.photoUrl}
                alt={
                  leadRemembrance
                    ? dir === 'rtl'
                      ? leadRemembrance.fullNameFa
                      : leadRemembrance.fullName
                    : t.home.remembranceTitle
                }
                accessionCode={leadRemembrance?.accessionCode || 'ARC-2584-01'}
                subtitle={t.remembrance.portraitPendingNote}
                motif="cypress"
                monochrome
                aspectClass="aspect-[3/4]"
              />
            </div>

            <div className="relative z-10 text-[#f3f0e8] sm:col-span-7 space-y-4">
              <div className="text-xs font-mono-archival pb-2 border-b border-[#d4a66a]/40 text-[#d4a66a] inline-block">
                03 · 18 & 19 Dey 2584
              </div>
              <h2 className="font-editorial text-4xl sm:text-[2.75rem] font-medium leading-[1.08]">
                {t.home.remembranceTitle}
              </h2>
              <p className="text-sm sm:text-base text-[#e3ddd2] leading-relaxed">
                {t.home.remembranceDesc}
              </p>
              <button
                type="button"
                onClick={() => navigate('/remembrance')}
                className="inline-flex items-center gap-2 pt-2 text-sm font-medium text-[#d4a66a] border-b border-[#d4a66a]/65 pb-1 hover:text-[#f3f0e8] transition-colors cursor-pointer"
              >
                <span>{t.home.remembranceLink}</span>
                <ArrowIcon className="w-4 h-4" />
              </button>
            </div>
          </article>
        </section>

        {/* CHAPTER 4: Sunlit Columns, Moments of Life & Practical Aid */}
        <section
          aria-label={t.hero.chMoments}
          className="min-h-[120vh] flex items-center justify-end px-4 sm:px-10 pt-24 pb-36 mx-auto max-w-7xl"
        >
          <div className="pointer-events-auto max-w-xl space-y-7 p-6 sm:p-7 rounded-sm bg-[#131211]/80 border border-[#f3f0e8]/14 border-s-2 border-s-[#d4a66a]/75 shadow-xl text-[#f3f0e8]">
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-6 items-center pb-6 border-b border-[#f3f0e8]/18">
              <div className="relative z-10 sm:col-span-4">
                <ArchivalPlate
                  src={leadGallery?.imageUrl}
                  alt={leadGallery?.title[locale] || t.home.galleryTitle}
                  accessionCode={leadGallery?.accessionCode || 'PLT-2585-01'}
                  motif="sunlight"
                  aspectClass="aspect-[1/1]"
                />
              </div>
              <div className="relative z-10 sm:col-span-8 space-y-3">
                <div className="text-xs font-mono-archival text-[#d4a66a]">
                  04 · {t.gallery.catMoments}
                </div>
                <h2 className="font-editorial text-3xl sm:text-4xl font-medium leading-[1.1]">
                  {t.home.galleryTitle}
                </h2>
                <p className="text-sm text-[#e3ddd2] leading-relaxed">
                  {t.home.galleryDesc}
                </p>
                <button
                  type="button"
                  onClick={() => navigate('/gallery')}
                  className="inline-flex items-center gap-1.5 pt-1 text-sm font-medium text-[#d4a66a] border-b border-[#d4a66a]/65 pb-0.5 hover:text-[#f3f0e8] transition-colors cursor-pointer"
                >
                  <span>{t.home.galleryLink}</span>
                  <ArrowIcon className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="relative z-10 space-y-3">
              <div className="text-xs font-mono-archival text-[#d4a66a]">
                {t.work.statusOngoing}
              </div>
              <h2 className="font-editorial text-3xl font-medium">{t.home.workTitle}</h2>
              <p className="text-sm text-[#e3ddd2] leading-relaxed">{t.home.workDesc}</p>
              <button
                type="button"
                onClick={() => navigate('/work')}
                className="inline-flex items-center gap-1.5 pt-1 text-sm font-medium text-[#d4a66a] border-b border-[#d4a66a]/65 pb-0.5 hover:text-[#f3f0e8] transition-colors cursor-pointer"
              >
                <span>{t.home.workLink}</span>
                <ArrowIcon className="w-4 h-4" />
              </button>
            </div>
          </div>
        </section>

        {/* CHAPTER 5: Verified Financial Ledger */}
        <section
          aria-label={t.hero.chLedger}
          className="min-h-[115vh] flex items-center justify-start px-4 sm:px-10 pt-24 pb-36 mx-auto max-w-7xl"
        >
          <div className="relative z-10 text-[#f3f0e8] pointer-events-auto max-w-xl space-y-6 p-6 sm:p-7 rounded-sm bg-[#131211]/82 border border-[#f3f0e8]/14 border-s-2 border-s-[#d4a66a]/75 shadow-xl">
            <div className="space-y-3">
              <div className="text-xs font-mono-archival pb-2 border-b border-[#d4a66a]/40 text-[#d4a66a] inline-block">
                05 · {t.nav.transparency}
              </div>
              <h2 className="font-editorial text-4xl sm:text-[2.75rem] font-medium leading-[1.08]">
                {t.home.transparencyTitle}
              </h2>
              <p className="text-sm sm:text-base text-[#e3ddd2] leading-relaxed">
                {t.home.transparencyDesc}
              </p>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-5 py-4 border-y border-[#f3f0e8]/20">
              <div>
                <div className="text-xs text-[#aaa398]">{t.transparency.grossLabel}</div>
                <div className="mt-1 font-editorial text-2xl sm:text-3xl font-semibold tabular-nums">
                  {formatCurrency(summary.grossContributionsUsd, 'USD', locale)}
                </div>
              </div>
              <div>
                <div className="text-xs text-[#aaa398]">{t.transparency.feesLabel}</div>
                <div className="mt-1 font-editorial text-2xl sm:text-3xl font-semibold tabular-nums">
                  {formatCurrency(summary.gatewayFeesUsd, 'USD', locale)}
                </div>
              </div>
              <div>
                <div className="text-xs text-[#aaa398]">{t.transparency.distributedLabel}</div>
                <div className="mt-1 font-editorial text-2xl sm:text-3xl font-semibold tabular-nums">
                  {formatCurrency(summary.distributedAssistanceUsd, 'USD', locale)}
                </div>
              </div>
              <div>
                <div className="text-xs text-[#aaa398]">{t.transparency.balanceLabel}</div>
                <div className="mt-1 font-editorial text-2xl sm:text-3xl font-semibold tabular-nums">
                  {formatCurrency(summary.availableBalanceUsd, 'USD', locale)}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-6">
              <button
                type="button"
                onClick={() => navigate('/transparency')}
                className="inline-flex items-center gap-1.5 text-sm font-medium text-[#d4a66a] border-b border-[#d4a66a]/65 pb-1 hover:text-[#f3f0e8] cursor-pointer"
              >
                <span>{t.home.transparencyLink}</span>
                <ArrowIcon className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => navigate('/contributors')}
                className="inline-flex items-center gap-1.5 text-sm font-medium text-[#e3ddd2] border-b border-[#e3ddd2]/45 pb-1 hover:text-[#f3f0e8] cursor-pointer"
              >
                <span>{t.nav.contributors}</span>
                <ArrowIcon className="w-4 h-4" />
              </button>
            </div>
          </div>
        </section>

        {/* CHAPTER 6: Sacred Southern Terrace — Atashdan, Faravahar, Derafsh Kaviani, Lion & Sun */}
        <section
          aria-label={t.hero.chDawn}
          className="min-h-[118vh] flex items-end justify-end px-4 sm:px-10 pt-24 pb-36 sm:pb-40 mx-auto max-w-7xl"
        >
          <div className="relative z-10 text-[#f3f0e8] pointer-events-auto max-w-md space-y-5 p-6 sm:p-7 rounded-sm bg-[#131211]/76 border border-[#f3f0e8]/15 border-s-2 border-s-[#d4a66a]/80 shadow-xl">
            <div className="flex items-center justify-between gap-2 text-xs font-mono-archival text-[#d4a66a]">
              <span>06 · {t.hero.proverbPersian}</span>
              <img
                src="/assets/aistudio/image_0a267939.png"
                alt=""
                aria-hidden="true"
                className="w-5 h-5 object-contain opacity-90"
              />
            </div>
            <h2 className="font-editorial text-3xl sm:text-4xl font-medium text-balance leading-[1.08]">
              {t.home.invitationTitle}
            </h2>
            <p className="text-sm text-[#e3ddd2] leading-relaxed">
              {t.home.invitationBody}
            </p>
            <div className="pt-2 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => navigate('/contribute')}
                className="px-5 py-2.5 text-xs sm:text-sm font-semibold bg-[#f3f0e8] text-[#171918] rounded-sm hover:bg-[#e3ddd2] transition-colors cursor-pointer"
              >
                {t.home.contributeButton}
              </button>
              <button
                type="button"
                onClick={() => navigate('/assistance')}
                className="px-5 py-2.5 text-xs sm:text-sm font-medium bg-[#171918]/85 border border-[#f3f0e8]/55 text-[#f3f0e8] rounded-sm hover:bg-[#232121] transition-colors cursor-pointer"
              >
                {t.home.assistanceButton}
              </button>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};
