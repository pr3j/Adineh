export type LocaleCode = 'en' | 'fa' | 'de' | 'ar' | 'fr' | 'es' | 'ja' | 'zh';

export type ThemeMode = 'light' | 'dark';

export type RoutePath =
  | '/'
  | '/remembrance'
  | '/gallery'
  | '/work'
  | '/transparency'
  | '/contributors'
  | '/contribute'
  | '/about'
  | '/assistance'
  | '/privacy'
  | '/terms'
  | '/safeguarding'
  | '/contact'
  | '/admin';

export type MonumentDigits = '1819' | '89';

export interface RemembranceEntry {
  id: string;
  accessionCode: string;
  fullName: string;
  fullNameFa: string;
  city: string;
  cityFa: string;
  age?: number;
  dateIso: string; // e.g. '2026-01-08' or '2026-01-09'
  status: 'awaiting_verification' | 'verified_slot';
  summary: Record<LocaleCode, string>;
  tributeNote: Record<LocaleCode, string>;
  photoUrl?: string;
  photoConsent: 'pending_family_authorization' | 'authorized';
}

export type GalleryCategory = 'human_moments' | 'remembrance' | 'humanitarian_work';

export interface GalleryItem {
  id: string;
  accessionCode: string;
  category: GalleryCategory;
  aspectRatio: '4:3' | '3:4' | '16:9' | '1:1';
  dateIso: string;
  title: Record<LocaleCode, string>;
  caption: Record<LocaleCode, string>;
  consentNote: Record<LocaleCode, string>;
  imageUrl?: string;
  motif: 'sunlight' | 'garden' | 'notebook' | 'lantern' | 'water' | 'cypress';
}

export type ProjectStatus = 'ongoing' | 'completed' | 'planned';

export type ProjectCategory =
  | 'children'
  | 'education'
  | 'supplies'
  | 'emergency'
  | 'financial'
  | 'community';

export interface HumanitarianProject {
  id: string;
  code: string;
  category: ProjectCategory;
  status: ProjectStatus;
  publishedIso: string;
  title: Record<LocaleCode, string>;
  description: Record<LocaleCode, string>;
  outcome: Record<LocaleCode, string>;
  imageUrl?: string;
}

export interface FinancialLedgerEntry {
  id: string;
  reference: string;
  period: string; // e.g. '2584-Q4', '2585-Q1', '2585-Q2'
  dateIso: string;
  kind: 'contribution' | 'gateway_fee' | 'operational_expense' | 'assistance_distributed';
  channel: 'paymento' | 'zarinpal' | 'direct_distribution' | 'operations';
  amountUsd: number;
  verified: boolean;
  description: Record<LocaleCode, string>;
}

export interface ContributorRecord {
  id: string;
  displayName: string;
  isAnonymous: boolean;
  period: string;
  source: 'paymento' | 'zarinpal' | 'direct';
  dateIso: string;
  message?: string;
  publicPermission: boolean;
}

export interface AssistanceApplication {
  referenceCode: string;
  createdAtIso: string;
  assistanceType: ProjectCategory;
  description: string;
  contactMethod: 'signal' | 'telegram' | 'email' | 'phone';
  contactValue: string;
  attachmentName?: string;
  attachmentSize?: number;
  status: 'submitted' | 'in_review' | 'fulfilled' | 'closed';
}

export interface ContributionReceipt {
  referenceCode: string;
  createdAtIso: string;
  provider: 'paymento' | 'zarinpal';
  currency: 'USD' | 'EUR' | 'IRR';
  amount: number;
  purpose: string;
  anonymous: boolean;
  displayName: string;
  message?: string;
  status: 'awaiting_server_confirmation' | 'cancelled' | 'failed';
}
