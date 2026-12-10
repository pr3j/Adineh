import React, { useState } from 'react';
import { Lock, Search } from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  findApplicationByReference,
  generateReferenceCode,
  validateAssistanceSubmission,
} from '../utils/archiveLogic';
import { formatShahanshahiDate } from '../utils/shahanshahi';
import type { AssistanceApplication, ProjectCategory } from '../types/archive';

export const AssistancePage: React.FC = () => {
  const { locale, t, applications, addApplication } = useApp();
  const [tab, setTab] = useState<'apply' | 'status'>('apply');

  const [assistanceType, setAssistanceType] = useState<ProjectCategory>('emergency');
  const [description, setDescription] = useState('');
  const [contactMethod, setContactMethod] = useState<'signal' | 'telegram' | 'email' | 'phone'>(
    'signal',
  );
  const [contactValue, setContactValue] = useState('');
  const [fileInfo, setFileInfo] = useState<{ name: string; size: number; type: string } | null>(
    null,
  );
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);

  const [statusQuery, setStatusQuery] = useState('');
  const [statusResult, setStatusResult] = useState<AssistanceApplication | null | undefined>(
    undefined,
  );

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) {
      setFileInfo(null);
      return;
    }
    setFileInfo({ name: file.name, size: file.size, type: file.type });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const check = validateAssistanceSubmission({
      description,
      contactValue,
      attachmentSize: fileInfo?.size,
      attachmentType: fileInfo?.type,
    });
    if (!check.valid) {
      setErrors(check.errors);
      return;
    }
    setErrors({});
    const referenceCode = generateReferenceCode('REQ');
    addApplication({
      referenceCode,
      createdAtIso: new Date().toISOString().split('T')[0],
      assistanceType,
      description: description.trim(),
      contactMethod,
      contactValue: contactValue.trim(),
      attachmentName: fileInfo?.name,
      attachmentSize: fileInfo?.size,
      status: 'submitted',
    });
    setSubmittedRef(referenceCode);
    setDescription('');
    setContactValue('');
    setFileInfo(null);
  };

  const handleStatusSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const found = findApplicationByReference(applications, statusQuery);
    setStatusResult(found ?? null);
  };

  return (
    <div className="mx-auto max-w-4xl px-4 sm:px-8 py-14 sm:py-20 space-y-10">
      <header className="pb-8 border-b border-[var(--border-hairline)] space-y-3">
        <h1 className="font-editorial text-4xl sm:text-5xl font-medium">{t.assistance.title}</h1>
        <p className="text-base text-[var(--ink-secondary)] max-w-2xl">
          {t.assistance.subtitle}
        </p>
      </header>

      {/* Mode Tabs */}
      <div className="inline-flex p-1 bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-lg gap-1">
        <button
          type="button"
          onClick={() => setTab('apply')}
          className={`px-4 py-2 text-xs font-medium rounded-md transition-colors cursor-pointer ${
            tab === 'apply'
              ? 'bg-[var(--ink-primary)] text-[var(--bg-canvas)]'
              : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
          }`}
        >
          {t.assistance.tabApply}
        </button>
        <button
          type="button"
          onClick={() => setTab('status')}
          className={`px-4 py-2 text-xs font-medium rounded-md transition-colors cursor-pointer ${
            tab === 'status'
              ? 'bg-[var(--ink-primary)] text-[var(--bg-canvas)]'
              : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
          }`}
        >
          {t.assistance.tabStatus}
        </button>
      </div>

      {tab === 'apply' ? (
        submittedRef ? (
          <div className="border border-[var(--border-strong)] bg-[var(--bg-elevated)] p-6 sm:p-8 space-y-5">
            <h2 className="font-editorial text-3xl font-medium">{t.assistance.successTitle}</h2>
            <p className="text-sm text-[var(--ink-secondary)] leading-relaxed">
              {t.assistance.successBody}
            </p>
            <div className="p-4 bg-[var(--bg-surface)] border border-[var(--border-hairline)]">
              <div className="text-xs text-[var(--ink-muted)]">{t.assistance.referenceLabel}</div>
              <div className="font-mono-archival text-xl font-semibold mt-1">{submittedRef}</div>
            </div>
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => {
                  setStatusQuery(submittedRef);
                  setStatusResult(findApplicationByReference(applications, submittedRef) ?? null);
                  setTab('status');
                }}
                className="px-4 py-2 text-xs font-medium bg-[var(--ink-primary)] text-[var(--bg-canvas)] rounded-md cursor-pointer"
              >
                {t.assistance.tabStatus}
              </button>
              <button
                type="button"
                onClick={() => setSubmittedRef(null)}
                className="px-4 py-2 text-xs border border-[var(--border-strong)] rounded-md cursor-pointer"
              >
                {t.assistance.tabApply}
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} noValidate className="space-y-6">
            <div className="flex items-start gap-2.5 p-4 bg-[var(--bg-surface)] border border-[var(--border-hairline)] text-xs text-[var(--ink-secondary)]">
              <Lock className="w-4 h-4 text-[var(--accent-botanical)] shrink-0 mt-0.5" />
              <span>{t.assistance.privacyNote}</span>
            </div>

            <div>
              <label
                htmlFor="assist-type"
                className="block text-xs font-medium text-[var(--ink-secondary)] mb-1.5"
              >
                {t.assistance.typeLabel}
              </label>
              <select
                id="assist-type"
                value={assistanceType}
                onChange={(e) => setAssistanceType(e.target.value as ProjectCategory)}
                className="w-full px-3 py-2.5 text-sm bg-[var(--bg-elevated)] border border-[var(--border-hairline)] rounded-md"
              >
                <option value="emergency">Emergency & Medical</option>
                <option value="children">Children Support</option>
                <option value="education">Education</option>
                <option value="supplies">Essential Supplies</option>
                <option value="financial">Financial Relief</option>
                <option value="community">Community Support</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="assist-desc"
                className="block text-xs font-medium text-[var(--ink-secondary)] mb-1.5"
              >
                {t.assistance.descLabel}
              </label>
              <textarea
                id="assist-desc"
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder={t.assistance.descPlaceholder}
                aria-invalid={Boolean(errors.description)}
                className="w-full px-3 py-2.5 text-sm bg-[var(--bg-elevated)] border border-[var(--border-hairline)] rounded-md focus:outline-none focus:border-[var(--accent-crimson)]"
              />
              {errors.description && (
                <p role="alert" className="mt-1.5 text-xs text-[var(--accent-crimson)]">
                  {t.assistance.errDesc}
                </p>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="assist-method"
                  className="block text-xs font-medium text-[var(--ink-secondary)] mb-1.5"
                >
                  {t.assistance.contactMethodLabel}
                </label>
                <select
                  id="assist-method"
                  value={contactMethod}
                  onChange={(e) =>
                    setContactMethod(e.target.value as 'signal' | 'telegram' | 'email' | 'phone')
                  }
                  className="w-full px-3 py-2.5 text-sm bg-[var(--bg-elevated)] border border-[var(--border-hairline)] rounded-md"
                >
                  <option value="signal">Signal</option>
                  <option value="telegram">Telegram</option>
                  <option value="email">Email</option>
                  <option value="phone">Phone</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="assist-contact"
                  className="block text-xs font-medium text-[var(--ink-secondary)] mb-1.5"
                >
                  {t.assistance.contactValueLabel}
                </label>
                <input
                  id="assist-contact"
                  type="text"
                  value={contactValue}
                  onChange={(e) => setContactValue(e.target.value)}
                  placeholder={t.assistance.contactValuePlaceholder}
                  aria-invalid={Boolean(errors.contactValue)}
                  className="w-full px-3 py-2.5 text-sm bg-[var(--bg-elevated)] border border-[var(--border-hairline)] rounded-md focus:outline-none focus:border-[var(--accent-crimson)]"
                />
                {errors.contactValue && (
                  <p role="alert" className="mt-1.5 text-xs text-[var(--accent-crimson)]">
                    {t.assistance.errContact}
                  </p>
                )}
              </div>
            </div>

            <div>
              <label
                htmlFor="assist-file"
                className="block text-xs font-medium text-[var(--ink-secondary)] mb-1.5"
              >
                {t.assistance.attachmentLabel}
              </label>
              <input
                id="assist-file"
                type="file"
                accept=".pdf,image/jpeg,image/png,image/webp"
                onChange={handleFileChange}
                className="block w-full text-xs text-[var(--ink-secondary)] file:me-3 file:py-2 file:px-3 file:border file:border-[var(--border-strong)] file:rounded-md file:bg-[var(--bg-surface)] file:text-[var(--ink-primary)] file:cursor-pointer"
              />
              <p className="mt-1 text-xs text-[var(--ink-muted)]">{t.assistance.attachmentHint}</p>
              {errors.attachment && (
                <p role="alert" className="mt-1.5 text-xs text-[var(--accent-crimson)]">
                  {t.assistance.errFile}
                </p>
              )}
            </div>

            <button
              type="submit"
              className="px-6 py-3 text-sm font-medium bg-[var(--accent-crimson)] text-[#F3F0E8] rounded-md hover:bg-[var(--accent-crimson-hover)] transition-colors cursor-pointer"
            >
              {t.assistance.submitBtn}
            </button>
          </form>
        )
      ) : (
        <div className="space-y-6">
          <form onSubmit={handleStatusSearch} className="flex flex-col sm:flex-row gap-3">
            <label className="relative flex-1">
              <Search className="w-4 h-4 text-[var(--ink-muted)] absolute top-1/2 -translate-y-1/2 start-3 pointer-events-none" />
              <input
                type="text"
                value={statusQuery}
                onChange={(e) => setStatusQuery(e.target.value)}
                placeholder={t.assistance.statusSearchPlaceholder}
                className="w-full ps-9 pe-3 py-2.5 text-sm bg-[var(--bg-elevated)] border border-[var(--border-hairline)] rounded-md"
              />
            </label>
            <button
              type="submit"
              className="px-5 py-2.5 text-xs font-medium bg-[var(--ink-primary)] text-[var(--bg-canvas)] rounded-md cursor-pointer"
            >
              {t.assistance.statusSearchBtn}
            </button>
          </form>

          {statusResult === null && (
            <div className="p-6 border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-sm text-[var(--ink-secondary)]">
              {t.assistance.statusNotFound}
            </div>
          )}

          {statusResult && (
            <div className="p-6 border border-[var(--border-strong)] bg-[var(--bg-elevated)] space-y-2">
              <div className="font-mono-archival text-xs text-[var(--ink-muted)]">
                {statusResult.referenceCode} ·{' '}
                {formatShahanshahiDate(statusResult.createdAtIso, locale)}
              </div>
              <div className="font-editorial text-2xl font-medium">
                {t.assistance.statusLabels[statusResult.status]}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
