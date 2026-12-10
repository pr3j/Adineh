import React, { createContext, useContext, useEffect, useState } from 'react';
import type {
  AssistanceApplication,
  ContributionReceipt,
  ContributorRecord,
  FinancialLedgerEntry,
  GalleryItem,
  HumanitarianProject,
  LocaleCode,
  MonumentDigits,
  RemembranceEntry,
  RoutePath,
  ThemeMode,
} from '../types/archive';
import { getMonumentDigitsForLocale, isRtlLocale } from '../utils/shahanshahi';
import { SUPPORTED_LANGUAGES, TRANSLATIONS, type TranslationDictionary } from '../i18n/translations';
import {
  SEED_CONTRIBUTORS,
  SEED_GALLERY,
  SEED_LEDGER,
  SEED_PROJECTS,
  SEED_REMEMBRANCE,
} from '../data/seedArchive';

const VALID_ROUTES: RoutePath[] = [
  '/',
  '/remembrance',
  '/gallery',
  '/work',
  '/transparency',
  '/contributors',
  '/contribute',
  '/about',
  '/assistance',
  '/privacy',
  '/terms',
  '/safeguarding',
  '/contact',
  '/admin',
];

const VALID_LOCALES = new Set<string>(SUPPORTED_LANGUAGES.map((l) => l.code));

function parseUrlState(): { locale: LocaleCode; route: RoutePath } {
  if (typeof window === 'undefined') return { locale: 'en', route: '/' };
  const parts = window.location.pathname.split('/').filter(Boolean);
  let locale: LocaleCode = 'en';
  let routeRaw = '/';

  if (parts.length > 0 && VALID_LOCALES.has(parts[0])) {
    locale = parts[0] as LocaleCode;
    routeRaw = '/' + parts.slice(1).join('/');
  } else {
    const savedLocale = localStorage.getItem('adineh_locale');
    if (savedLocale && VALID_LOCALES.has(savedLocale)) {
      locale = savedLocale as LocaleCode;
    }
    routeRaw = '/' + parts.join('/');
  }

  if (routeRaw === '') routeRaw = '/';
  const route = VALID_ROUTES.includes(routeRaw as RoutePath) ? (routeRaw as RoutePath) : '/';
  return { locale, route };
}

function loadFromStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function loadRemembranceWithAllSlots(): RemembranceEntry[] {
  const stored = loadFromStorage<RemembranceEntry[] | null>('adineh_remembrance_v1', null);
  if (!Array.isArray(stored) || stored.length === 0) {
    return SEED_REMEMBRANCE;
  }

  const byId = new Map<string, RemembranceEntry>();
  for (const item of stored) {
    if (item && typeof item.id === 'string') {
      byId.set(item.id, item);
    }
  }

  const merged = SEED_REMEMBRANCE.map((seed) => {
    const saved = byId.get(seed.id);
    if (!saved) return seed;
    byId.delete(seed.id);
    return {
      ...seed,
      ...saved,
    };
  });

  // Preserve any custom entries added beyond the 100 column slots
  for (const extra of byId.values()) {
    merged.push(extra);
  }
  return merged;
}

interface AppContextValue {
  locale: LocaleCode;
  setLocale: (loc: LocaleCode) => void;
  dir: 'ltr' | 'rtl';
  monumentDigits: MonumentDigits;
  theme: ThemeMode;
  toggleTheme: () => void;
  route: RoutePath;
  navigate: (to: RoutePath) => void;
  t: TranslationDictionary;
  remembrance: RemembranceEntry[];
  addRemembranceEntry: (entry: RemembranceEntry) => void;
  updateRemembrancePhoto: (id: string, photoUrl: string, fullName?: string, fullNameFa?: string) => void;
  addTributeToEntry: (id: string, text: string) => void;
  gallery: GalleryItem[];
  addGalleryItem: (item: GalleryItem) => void;
  projects: HumanitarianProject[];
  addProject: (proj: HumanitarianProject) => void;
  ledger: FinancialLedgerEntry[];
  addLedgerEntry: (entry: FinancialLedgerEntry) => void;
  contributors: ContributorRecord[];
  addContributor: (rec: ContributorRecord) => void;
  toggleContributorAnonymity: (id: string) => void;
  applications: AssistanceApplication[];
  addApplication: (app: AssistanceApplication) => void;
  updateApplicationStatus: (ref: string, status: AssistanceApplication['status']) => void;
  receipts: ContributionReceipt[];
  addReceipt: (r: ContributionReceipt) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const initial = parseUrlState();
  const [locale, setLocaleState] = useState<LocaleCode>(initial.locale);
  const [route, setRoute] = useState<RoutePath>(initial.route);
  const [theme, setTheme] = useState<ThemeMode>(() => {
    const saved = typeof window !== 'undefined' ? localStorage.getItem('adineh_theme') : null;
    return saved === 'dark' ? 'dark' : 'light';
  });

  const [remembrance, setRemembrance] = useState<RemembranceEntry[]>(loadRemembranceWithAllSlots);
  const [gallery, setGallery] = useState<GalleryItem[]>(() =>
    loadFromStorage('adineh_gallery_v1', SEED_GALLERY),
  );
  const [projects, setProjects] = useState<HumanitarianProject[]>(() =>
    loadFromStorage('adineh_projects_v1', SEED_PROJECTS),
  );
  const [ledger, setLedger] = useState<FinancialLedgerEntry[]>(() =>
    loadFromStorage('adineh_ledger_v1', SEED_LEDGER),
  );
  const [contributors, setContributors] = useState<ContributorRecord[]>(() =>
    loadFromStorage('adineh_contributors_v1', SEED_CONTRIBUTORS),
  );
  const [applications, setApplications] = useState<AssistanceApplication[]>(() =>
    loadFromStorage('adineh_applications_v1', []),
  );
  const [receipts, setReceipts] = useState<ContributionReceipt[]>(() =>
    loadFromStorage('adineh_receipts_v1', []),
  );

  const dir: 'ltr' | 'rtl' = isRtlLocale(locale) ? 'rtl' : 'ltr';
  const monumentDigits = getMonumentDigitsForLocale(locale);

  // Sync HTML attributes and localStorage
  useEffect(() => {
    document.documentElement.lang = locale;
    document.documentElement.dir = dir;
    localStorage.setItem('adineh_locale', locale);
  }, [locale, dir]);

  useEffect(() => {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    localStorage.setItem('adineh_theme', theme);
  }, [theme]);

  // Persist archive updates locally (guarded against storage quota limits)
  useEffect(() => {
    try {
      localStorage.setItem('adineh_remembrance_v1', JSON.stringify(remembrance));
    } catch {
      // Ignore quota exceeded errors cleanly
    }
  }, [remembrance]);
  useEffect(() => {
    try {
      localStorage.setItem('adineh_gallery_v1', JSON.stringify(gallery));
    } catch {
      // Ignore quota exceeded errors cleanly
    }
  }, [gallery]);
  useEffect(() => {
    try {
      localStorage.setItem('adineh_projects_v1', JSON.stringify(projects));
    } catch {
      // Ignore quota exceeded errors cleanly
    }
  }, [projects]);
  useEffect(() => {
    try {
      localStorage.setItem('adineh_ledger_v1', JSON.stringify(ledger));
    } catch {
      // Ignore quota exceeded errors cleanly
    }
  }, [ledger]);
  useEffect(() => {
    try {
      localStorage.setItem('adineh_contributors_v1', JSON.stringify(contributors));
    } catch {
      // Ignore quota exceeded errors cleanly
    }
  }, [contributors]);
  useEffect(() => {
    try {
      localStorage.setItem('adineh_applications_v1', JSON.stringify(applications));
    } catch {
      // Ignore quota exceeded errors cleanly
    }
  }, [applications]);
  useEffect(() => {
    try {
      localStorage.setItem('adineh_receipts_v1', JSON.stringify(receipts));
    } catch {
      // Ignore quota exceeded errors cleanly
    }
  }, [receipts]);

  useEffect(() => {
    const onPopState = () => {
      const next = parseUrlState();
      setLocaleState(next.locale);
      setRoute(next.route);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const syncUrl = (nextLocale: LocaleCode, nextRoute: RoutePath) => {
    const targetPath = `/${nextLocale}${nextRoute === '/' ? '' : nextRoute}`;
    if (window.location.pathname !== targetPath) {
      window.history.pushState({}, '', targetPath);
    }
  };

  const setLocale = (loc: LocaleCode) => {
    setLocaleState(loc);
    syncUrl(loc, route);
  };

  const navigate = (to: RoutePath) => {
    setRoute(to);
    syncUrl(locale, to);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const toggleTheme = () => setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));

  const addRemembranceEntry = (entry: RemembranceEntry) => {
    setRemembrance((prev) => [entry, ...prev]);
  };

  const updateRemembrancePhoto = (
    id: string,
    photoUrl: string,
    fullName?: string,
    fullNameFa?: string,
  ) => {
    setRemembrance((prev) =>
      prev.map((item) =>
        item.id === id
          ? {
              ...item,
              photoUrl,
              photoConsent: 'authorized',
              status: 'verified_slot',
              fullName: fullName?.trim() || item.fullName,
              fullNameFa: fullNameFa?.trim() || item.fullNameFa,
            }
          : item,
      ),
    );
  };

  const addTributeToEntry = (id: string, text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    setRemembrance((prev) =>
      prev.map((item) =>
        item.id === id
          ? {
              ...item,
              tributeNote: {
                ...item.tributeNote,
                [locale]: trimmed,
              },
            }
          : item,
      ),
    );
  };

  const addGalleryItem = (item: GalleryItem) => setGallery((prev) => [item, ...prev]);
  const addProject = (proj: HumanitarianProject) => setProjects((prev) => [proj, ...prev]);
  const addLedgerEntry = (entry: FinancialLedgerEntry) => setLedger((prev) => [entry, ...prev]);
  const addContributor = (rec: ContributorRecord) => setContributors((prev) => [rec, ...prev]);
  const toggleContributorAnonymity = (id: string) =>
    setContributors((prev) =>
      prev.map((c) => (c.id === id ? { ...c, isAnonymous: !c.isAnonymous } : c)),
    );
  const addApplication = (app: AssistanceApplication) =>
    setApplications((prev) => [app, ...prev]);
  const updateApplicationStatus = (ref: string, status: AssistanceApplication['status']) =>
    setApplications((prev) =>
      prev.map((a) => (a.referenceCode === ref ? { ...a, status } : a)),
    );
  const addReceipt = (r: ContributionReceipt) => setReceipts((prev) => [r, ...prev]);

  return (
    <AppContext.Provider
      value={{
        locale,
        setLocale,
        dir,
        monumentDigits,
        theme,
        toggleTheme,
        route,
        navigate,
        t: TRANSLATIONS[locale],
        remembrance,
        addRemembranceEntry,
        updateRemembrancePhoto,
        addTributeToEntry,
        gallery,
        addGalleryItem,
        projects,
        addProject,
        ledger,
        addLedgerEntry,
        contributors,
        addContributor,
        toggleContributorAnonymity,
        applications,
        addApplication,
        updateApplicationStatus,
        receipts,
        addReceipt,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
