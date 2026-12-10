import type {
  AssistanceApplication,
  ContributorRecord,
  FinancialLedgerEntry,
  GalleryCategory,
  GalleryItem,
  ProjectStatus,
  HumanitarianProject,
} from '../types/archive';

export interface FinancialSummary {
  grossContributionsUsd: number;
  gatewayFeesUsd: number;
  operationalExpensesUsd: number;
  distributedAssistanceUsd: number;
  availableBalanceUsd: number;
  entryCount: number;
}

export function summarizeFinancialLedger(
  entries: FinancialLedgerEntry[],
  periodFilter: string = 'all',
): FinancialSummary {
  const scoped =
    periodFilter === 'all' ? entries : entries.filter((item) => item.period === periodFilter);

  let grossContributionsUsd = 0;
  let gatewayFeesUsd = 0;
  let operationalExpensesUsd = 0;
  let distributedAssistanceUsd = 0;

  for (const item of scoped) {
    if (!item.verified) continue;
    switch (item.kind) {
      case 'contribution':
        grossContributionsUsd += item.amountUsd;
        break;
      case 'gateway_fee':
        gatewayFeesUsd += item.amountUsd;
        break;
      case 'operational_expense':
        operationalExpensesUsd += item.amountUsd;
        break;
      case 'assistance_distributed':
        distributedAssistanceUsd += item.amountUsd;
        break;
    }
  }

  const availableBalanceUsd = Math.max(
    0,
    Number(
      (
        grossContributionsUsd -
        gatewayFeesUsd -
        operationalExpensesUsd -
        distributedAssistanceUsd
      ).toFixed(2),
    ),
  );

  return {
    grossContributionsUsd: Number(grossContributionsUsd.toFixed(2)),
    gatewayFeesUsd: Number(gatewayFeesUsd.toFixed(2)),
    operationalExpensesUsd: Number(operationalExpensesUsd.toFixed(2)),
    distributedAssistanceUsd: Number(distributedAssistanceUsd.toFixed(2)),
    availableBalanceUsd,
    entryCount: scoped.length,
  };
}

export interface ContributorFilterOptions {
  query: string;
  period: string;
  source: string;
  sortOrder: 'asc' | 'desc';
}

/**
 * Filters and sorts contributors strictly alphabetically with equal dignity.
 * Never ranks or sorts by contribution amount.
 */
export function filterAndSortContributors(
  records: ContributorRecord[],
  options: ContributorFilterOptions,
): ContributorRecord[] {
  const normalizedQuery = options.query.trim().toLowerCase();

  const filtered = records.filter((record) => {
    if (!record.publicPermission && !record.isAnonymous) {
      return false;
    }
    if (options.period !== 'all' && record.period !== options.period) {
      return false;
    }
    if (options.source !== 'all' && record.source !== options.source) {
      return false;
    }
    if (!normalizedQuery) return true;

    const effectiveName = (record.isAnonymous ? 'anonymous' : record.displayName).toLowerCase();
    const msg = (record.message ?? '').toLowerCase();
    return effectiveName.includes(normalizedQuery) || msg.includes(normalizedQuery);
  });

  return [...filtered].sort((a, b) => {
    const nameA = a.isAnonymous ? 'Anonymous Contributor' : a.displayName;
    const nameB = b.isAnonymous ? 'Anonymous Contributor' : b.displayName;
    const cmp = nameA.localeCompare(nameB, undefined, { sensitivity: 'base' });
    return options.sortOrder === 'asc' ? cmp : -cmp;
  });
}

export function filterGalleryItems(
  items: GalleryItem[],
  category: GalleryCategory | 'all',
  query: string,
): GalleryItem[] {
  const q = query.trim().toLowerCase();
  return items.filter((item) => {
    if (category !== 'all' && item.category !== category) return false;
    if (!q) return true;
    return (
      item.accessionCode.toLowerCase().includes(q) ||
      Object.values(item.title).some((t) => t.toLowerCase().includes(q)) ||
      Object.values(item.caption).some((c) => c.toLowerCase().includes(q))
    );
  });
}

export function filterProjectsByStatus(
  projects: HumanitarianProject[],
  status: ProjectStatus | 'all',
): HumanitarianProject[] {
  if (status === 'all') return projects;
  return projects.filter((p) => p.status === status);
}

export interface AssistanceValidationResult {
  valid: boolean;
  errors: Record<string, string>;
}

export function validateAssistanceSubmission(input: {
  description: string;
  contactValue: string;
  attachmentSize?: number;
  attachmentType?: string;
}): AssistanceValidationResult {
  const errors: Record<string, string> = {};
  if (input.description.trim().length < 15) {
    errors.description = 'description_too_short';
  }
  if (input.contactValue.trim().length < 4) {
    errors.contactValue = 'contact_required';
  }
  if (input.attachmentSize !== undefined && input.attachmentSize > 5 * 1024 * 1024) {
    errors.attachment = 'file_too_large';
  }
  if (
    input.attachmentType &&
    !['application/pdf', 'image/jpeg', 'image/png', 'image/webp'].includes(input.attachmentType)
  ) {
    errors.attachment = 'unsupported_file_type';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export function generateReferenceCode(prefix: 'ADN' | 'REQ'): string {
  const rand = Math.floor(100000 + Math.random() * 900000);
  return `${prefix}-2585-${rand}`;
}

export function serializeLedgerToCsv(entries: FinancialLedgerEntry[]): string {
  const header = ['Reference', 'Period', 'DateISO', 'Kind', 'Channel', 'AmountUSD', 'Verified'];
  const rows = entries.map((e) =>
    [
      e.reference,
      e.period,
      e.dateIso,
      e.kind,
      e.channel,
      e.amountUsd.toFixed(2),
      e.verified ? 'yes' : 'no',
    ].join(','),
  );
  return [header.join(','), ...rows].join('\n');
}

export function findApplicationByReference(
  applications: AssistanceApplication[],
  referenceCode: string,
): AssistanceApplication | undefined {
  const normalized = referenceCode.trim().toUpperCase();
  if (!normalized) return undefined;
  return applications.find((a) => a.referenceCode.toUpperCase() === normalized);
}
