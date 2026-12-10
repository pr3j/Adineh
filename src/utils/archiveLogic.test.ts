import test from 'node:test';
import assert from 'node:assert/strict';
import {
  formatShahanshahiDate,
  getMonumentDigitsForLocale,
  gregorianToShahanshahi,
  isRtlLocale,
} from './shahanshahi';
import {
  filterAndSortContributors,
  serializeLedgerToCsv,
  summarizeFinancialLedger,
  validateAssistanceSubmission,
} from './archiveLogic';
import type { ContributorRecord, FinancialLedgerEntry } from '../types/archive';

test('Shahanshahi calendar maps Jan 8 and Jan 9 2026 to 18 and 19 Dey 2584', () => {
  const jan8 = gregorianToShahanshahi('2026-01-08');
  assert.deepEqual(jan8, { year: 2584, month: 10, day: 18 });

  const jan9 = gregorianToShahanshahi('2026-01-09');
  assert.deepEqual(jan9, { year: 2584, month: 10, day: 19 });

  // After Nowruz 2026 is 2585, and after Nowruz 2027 is 2586
  assert.equal(gregorianToShahanshahi('2026-12-10').year, 2585);
  assert.equal(gregorianToShahanshahi('2027-04-01').year, 2586);
});

test('Monument digits show 1819 for RTL languages and 89 for all LTR languages', () => {
  assert.equal(isRtlLocale('fa'), true);
  assert.equal(isRtlLocale('ar'), true);
  assert.equal(isRtlLocale('en'), false);
  assert.equal(isRtlLocale('de'), false);
  assert.equal(isRtlLocale('ja'), false);

  assert.equal(getMonumentDigitsForLocale('fa'), '1819');
  assert.equal(getMonumentDigitsForLocale('ar'), '1819');
  assert.equal(getMonumentDigitsForLocale('en'), '89');
  assert.equal(getMonumentDigitsForLocale('de'), '89');
  assert.equal(getMonumentDigitsForLocale('fr'), '89');
  assert.equal(getMonumentDigitsForLocale('es'), '89');
  assert.equal(getMonumentDigitsForLocale('ja'), '89');
  assert.equal(getMonumentDigitsForLocale('zh'), '89');
});

test('Shahanshahi formatted label renders properly in Persian and English', () => {
  const fa = formatShahanshahiDate('2026-01-08', 'fa');
  assert.equal(fa.includes('۱۸ دی ۲۵۸۴'), true);

  const en = formatShahanshahiDate('2026-01-09', 'en');
  assert.equal(en, '19 Dey 2584');
});

test('Financial summary computes verified totals accurately without fabricating values', () => {
  const ledger: FinancialLedgerEntry[] = [
    {
      id: '1',
      reference: 'TX-1',
      period: '2585-Q1',
      dateIso: '2026-04-10',
      kind: 'contribution',
      channel: 'paymento',
      amountUsd: 500,
      verified: true,
      description: {
        en: 'Verified contribution',
        fa: 'کمک تایید شده',
        de: 'Verifiziert',
        ar: 'مساهمة موثقة',
        fr: 'Contribution',
        es: 'Contribución',
        ja: '確認済み寄付',
        zh: '已核实捐款',
      },
    },
    {
      id: '2',
      reference: 'TX-2',
      period: '2585-Q1',
      dateIso: '2026-04-11',
      kind: 'gateway_fee',
      channel: 'paymento',
      amountUsd: 12.5,
      verified: true,
      description: {
        en: 'Fee',
        fa: 'کارمزد',
        de: 'Gebühr',
        ar: 'رسوم',
        fr: 'Frais',
        es: 'Comisión',
        ja: '手数料',
        zh: '手续费',
      },
    },
    {
      id: '3',
      reference: 'TX-3',
      period: '2585-Q1',
      dateIso: '2026-04-12',
      kind: 'assistance_distributed',
      channel: 'direct_distribution',
      amountUsd: 300,
      verified: true,
      description: {
        en: 'Direct family aid',
        fa: 'کمک مستقیم',
        de: 'Direkthilfe',
        ar: 'مساعدة مباشرة',
        fr: 'Aide directe',
        es: 'Ayuda directa',
        ja: '直接支援',
        zh: '直接援助',
      },
    },
    {
      id: '4',
      reference: 'TX-4',
      period: '2585-Q1',
      dateIso: '2026-04-13',
      kind: 'contribution',
      channel: 'paymento',
      amountUsd: 999,
      verified: false,
      description: {
        en: 'Unverified pending',
        fa: 'در انتظار تایید',
        de: 'Ausstehend',
        ar: 'قيد التحقق',
        fr: 'En attente',
        es: 'Pendiente',
        ja: '保留中',
        zh: '待核实',
      },
    },
  ];

  const summary = summarizeFinancialLedger(ledger, '2585-Q1');
  assert.equal(summary.grossContributionsUsd, 500);
  assert.equal(summary.gatewayFeesUsd, 12.5);
  assert.equal(summary.distributedAssistanceUsd, 300);
  assert.equal(summary.availableBalanceUsd, 187.5);

  const csv = serializeLedgerToCsv(ledger);
  assert.equal(csv.split('\n').length, 5);
});

test('Contributor sorting is strictly alphabetical and honors privacy permissions', () => {
  const contributors: ContributorRecord[] = [
    {
      id: 'c1',
      displayName: 'Zara K.',
      isAnonymous: false,
      period: '2585-Q1',
      source: 'paymento',
      dateIso: '2026-04-02',
      publicPermission: true,
    },
    {
      id: 'c2',
      displayName: 'Aria M.',
      isAnonymous: false,
      period: '2585-Q1',
      source: 'paymento',
      dateIso: '2026-04-03',
      publicPermission: true,
    },
    {
      id: 'c3',
      displayName: 'Private Person',
      isAnonymous: false,
      period: '2585-Q1',
      source: 'direct',
      dateIso: '2026-04-04',
      publicPermission: false,
    },
  ];

  const asc = filterAndSortContributors(contributors, {
    query: '',
    period: 'all',
    source: 'all',
    sortOrder: 'asc',
  });
  assert.equal(asc.length, 2);
  assert.equal(asc[0].displayName, 'Aria M.');
  assert.equal(asc[1].displayName, 'Zara K.');
});

test('Assistance submission validation rejects empty inputs and oversized files', () => {
  const bad = validateAssistanceSubmission({
    description: 'short',
    contactValue: 'ab',
    attachmentSize: 6 * 1024 * 1024,
  });
  assert.equal(bad.valid, false);
  assert.equal(bad.errors.description, 'description_too_short');
  assert.equal(bad.errors.contactValue, 'contact_required');
  assert.equal(bad.errors.attachment, 'file_too_large');

  const ok = validateAssistanceSubmission({
    description: 'We need urgent educational supplies for two school-age children this term.',
    contactValue: 'signal:@example-safe',
    attachmentSize: 500000,
    attachmentType: 'application/pdf',
  });
  assert.equal(ok.valid, true);
});
