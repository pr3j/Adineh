import React, { useState } from 'react';
import { Upload } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatShahanshahiDate } from '../utils/shahanshahi';
import type { AssistanceApplication, FinancialLedgerEntry, LocaleCode } from '../types/archive';

const fillLocales = (text: string): Record<LocaleCode, string> => ({
  en: text,
  fa: text,
  de: text,
  ar: text,
  fr: text,
  es: text,
  ja: text,
  zh: text,
});

export const AdminPage: React.FC = () => {
  const {
    locale,
    remembrance,
    addRemembranceEntry,
    updateRemembrancePhoto,
    ledger,
    addLedgerEntry,
    applications,
    updateApplicationStatus,
    contributors,
    toggleContributorAnonymity,
  } = useApp();

  const [newNameEn, setNewNameEn] = useState('');
  const [newNameFa, setNewNameFa] = useState('');
  const [newCity, setNewCity] = useState('');
  const [newDate, setNewDate] = useState<'2026-01-08' | '2026-01-09'>('2026-01-08');
  const [newSummary, setNewSummary] = useState('');
  const [newPhotoData, setNewPhotoData] = useState<string | undefined>(undefined);

  const [txRef, setTxRef] = useState('TX-2585-001');
  const [txAmount, setTxAmount] = useState('100');
  const [txKind, setTxKind] = useState<FinancialLedgerEntry['kind']>('contribution');

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>, targetId?: string) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        if (targetId) {
          updateRemembrancePhoto(targetId, reader.result);
        } else {
          setNewPhotoData(reader.result);
        }
      }
    };
    reader.readAsDataURL(file);
  };

  const handleCreateRemembrance = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newNameEn.trim()) return;
    const code = `ARC-2584-${String(remembrance.length + 1).padStart(2, '0')}`;
    addRemembranceEntry({
      id: `rem-${Date.now()}`,
      accessionCode: code,
      fullName: newNameEn.trim(),
      fullNameFa: newNameFa.trim() || newNameEn.trim(),
      city: newCity.trim() || 'Tehran',
      cityFa: newCity.trim() || 'تهران',
      dateIso: newDate,
      status: newPhotoData ? 'verified_slot' : 'awaiting_verification',
      photoConsent: newPhotoData ? 'authorized' : 'pending_family_authorization',
      photoUrl: newPhotoData,
      summary: fillLocales(newSummary.trim() || 'Verified family record.'),
      tributeNote: fillLocales('Remembered in light and hope.'),
    });
    setNewNameEn('');
    setNewNameFa('');
    setNewCity('');
    setNewSummary('');
    setNewPhotoData(undefined);
  };

  const handleAddLedger = (e: React.FormEvent) => {
    e.preventDefault();
    const num = parseFloat(txAmount);
    if (!Number.isFinite(num) || num <= 0) return;
    addLedgerEntry({
      id: `tx-${Date.now()}`,
      reference: txRef.trim() || `TX-${Date.now()}`,
      period: '2585-Q1',
      dateIso: new Date().toISOString().split('T')[0],
      kind: txKind,
      channel: txKind === 'assistance_distributed' ? 'direct_distribution' : 'paymento',
      amountUsd: num,
      verified: true,
      description: fillLocales('Steward reconciled ledger record'),
    });
  };

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-8 py-14 space-y-14">
      <header className="pb-6 border-b border-[var(--border-hairline)] space-y-2">
        <div className="text-xs font-mono-archival text-[var(--accent-crimson)]">
          Private Stewardship Environment · Not Linked in Public Header
        </div>
        <h1 className="font-editorial text-4xl font-medium">ADINEH Archive Console</h1>
        <p className="text-sm text-[var(--ink-secondary)]">
          Upload authorized portraits directly to memorial slots, reconcile verified ledger entries, and update private application statuses locally.
        </p>
      </header>

      {/* 1. Memorial Portrait Upload & New Entry */}
      <section className="space-y-6 pb-10 border-b border-[var(--border-hairline)]">
        <h2 className="font-editorial text-2xl font-medium">
          01. Remembrance Archive & Portrait Placement
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {remembrance.map((item) => (
            <div
              key={item.id}
              className="p-4 border border-[var(--border-hairline)] bg-[var(--bg-elevated)] flex items-center justify-between gap-4"
            >
              <div>
                <div className="text-xs font-mono-archival text-[var(--ink-muted)]">
                  {item.accessionCode} · {formatShahanshahiDate(item.dateIso, locale)}
                </div>
                <div className="font-medium text-sm mt-0.5">{item.fullName}</div>
                <div className="text-xs text-[var(--accent-botanical)]">
                  {item.photoUrl ? 'Portrait Attached' : 'Awaiting Authorized Photo'}
                </div>
              </div>
              <label className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs border border-[var(--border-strong)] rounded-md cursor-pointer hover:bg-[var(--bg-surface)] shrink-0">
                <Upload className="w-3.5 h-3.5" />
                <span>Attach Photo</span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => handlePhotoUpload(e, item.id)}
                />
              </label>
            </div>
          ))}
        </div>

        <form
          onSubmit={handleCreateRemembrance}
          className="p-5 border border-[var(--border-hairline)] bg-[var(--bg-surface)] space-y-4"
        >
          <h3 className="text-sm font-semibold">Add New Verified Remembrance Record</h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              type="text"
              placeholder="Full Name (English)"
              value={newNameEn}
              onChange={(e) => setNewNameEn(e.target.value)}
              className="px-3 py-2 text-sm bg-[var(--bg-elevated)] border border-[var(--border-hairline)] rounded-md"
            />
            <input
              type="text"
              placeholder="نام کامل (فارسی)"
              value={newNameFa}
              onChange={(e) => setNewNameFa(e.target.value)}
              className="px-3 py-2 text-sm bg-[var(--bg-elevated)] border border-[var(--border-hairline)] rounded-md"
            />
            <input
              type="text"
              placeholder="City (e.g. Tehran)"
              value={newCity}
              onChange={(e) => setNewCity(e.target.value)}
              className="px-3 py-2 text-sm bg-[var(--bg-elevated)] border border-[var(--border-hairline)] rounded-md"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <select
              value={newDate}
              onChange={(e) => setNewDate(e.target.value as '2026-01-08' | '2026-01-09')}
              className="px-3 py-2 text-sm bg-[var(--bg-elevated)] border border-[var(--border-hairline)] rounded-md"
            >
              <option value="2026-01-08">18 Dey 2584 (Jan 8, 2026)</option>
              <option value="2026-01-09">19 Dey 2584 (Jan 9, 2026)</option>
            </select>
            <input
              type="file"
              accept="image/*"
              onChange={(e) => handlePhotoUpload(e)}
              className="text-xs self-center"
            />
          </div>
          <textarea
            rows={2}
            placeholder="Brief verified remembrance note..."
            value={newSummary}
            onChange={(e) => setNewSummary(e.target.value)}
            className="w-full px-3 py-2 text-sm bg-[var(--bg-elevated)] border border-[var(--border-hairline)] rounded-md"
          />
          <button
            type="submit"
            className="px-4 py-2 text-xs font-medium bg-[var(--ink-primary)] text-[var(--bg-canvas)] rounded-md cursor-pointer"
          >
            Add Record to Archive
          </button>
        </form>
      </section>

      {/* 2. Verified Financial Ledger Reconciliation */}
      <section className="space-y-4 pb-10 border-b border-[var(--border-hairline)]">
        <h2 className="font-editorial text-2xl font-medium">02. Reconcile Verified Ledger Entry</h2>
        <form onSubmit={handleAddLedger} className="flex flex-wrap items-center gap-3">
          <input
            type="text"
            value={txRef}
            onChange={(e) => setTxRef(e.target.value)}
            placeholder="Reference"
            className="px-3 py-2 text-sm bg-[var(--bg-elevated)] border border-[var(--border-hairline)] rounded-md"
          />
          <select
            value={txKind}
            onChange={(e) => setTxKind(e.target.value as FinancialLedgerEntry['kind'])}
            className="px-3 py-2 text-sm bg-[var(--bg-elevated)] border border-[var(--border-hairline)] rounded-md"
          >
            <option value="contribution">Verified Contribution</option>
            <option value="gateway_fee">Gateway Fee</option>
            <option value="operational_expense">Operational Expense</option>
            <option value="assistance_distributed">Assistance Distributed</option>
          </select>
          <input
            type="number"
            min="1"
            step="any"
            value={txAmount}
            onChange={(e) => setTxAmount(e.target.value)}
            placeholder="USD"
            className="w-32 px-3 py-2 text-sm bg-[var(--bg-elevated)] border border-[var(--border-hairline)] rounded-md"
          />
          <button
            type="submit"
            className="px-4 py-2 text-xs font-medium bg-[var(--accent-botanical)] text-[#F3F0E8] rounded-md cursor-pointer"
          >
            Add Verified Entry ({ledger.length})
          </button>
        </form>
      </section>

      {/* 3. Assistance Applications & Contributor Privacy */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="space-y-3">
          <h2 className="font-editorial text-2xl font-medium">
            03. Private Assistance Queue ({applications.length})
          </h2>
          {applications.length === 0 ? (
            <p className="text-sm text-[var(--ink-secondary)]">No submitted applications yet.</p>
          ) : (
            <div className="space-y-3">
              {applications.map((app) => (
                <div
                  key={app.referenceCode}
                  className="p-4 border border-[var(--border-hairline)] bg-[var(--bg-elevated)] space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono-archival text-xs">{app.referenceCode}</span>
                    <select
                      value={app.status}
                      onChange={(e) =>
                        updateApplicationStatus(
                          app.referenceCode,
                          e.target.value as AssistanceApplication['status'],
                        )
                      }
                      className="px-2 py-1 text-xs bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded"
                    >
                      <option value="submitted">Submitted</option>
                      <option value="in_review">In Review</option>
                      <option value="fulfilled">Fulfilled</option>
                      <option value="closed">Closed</option>
                    </select>
                  </div>
                  <p className="text-xs text-[var(--ink-secondary)]">{app.description}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="space-y-3">
          <h2 className="font-editorial text-2xl font-medium">
            04. Contributor Anonymity Controls ({contributors.length})
          </h2>
          <div className="space-y-2">
            {contributors.map((c) => (
              <div
                key={c.id}
                className="p-4 border border-[var(--border-hairline)] bg-[var(--bg-elevated)] flex items-center justify-between"
              >
                <div>
                  <div className="text-sm font-medium">{c.displayName}</div>
                  <div className="text-xs text-[var(--ink-muted)]">
                    {c.isAnonymous ? 'Currently Anonymous' : 'Publicly Listed'}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => toggleContributorAnonymity(c.id)}
                  className="px-3 py-1.5 text-xs border border-[var(--border-strong)] rounded-md cursor-pointer"
                >
                  Toggle Anonymity
                </button>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
};
