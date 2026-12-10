import React, { useMemo, useState } from 'react';
import { useApp } from '../context/AppContext';
import { filterProjectsByStatus } from '../utils/archiveLogic';
import { formatShahanshahiDate } from '../utils/shahanshahi';
import type { ProjectStatus } from '../types/archive';

export const WorkPage: React.FC = () => {
  const { locale, t, projects, navigate } = useApp();
  const [statusFilter, setStatusFilter] = useState<ProjectStatus | 'all'>('all');

  const visibleProjects = useMemo(
    () => filterProjectsByStatus(projects, statusFilter),
    [projects, statusFilter],
  );

  const statusLabel = (status: ProjectStatus) => {
    if (status === 'ongoing') return t.work.statusOngoing;
    if (status === 'completed') return t.work.statusCompleted;
    return t.work.statusPlanned;
  };

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-8 py-14 sm:py-20 space-y-12">
      <header className="pb-8 border-b border-[var(--border-hairline)] flex flex-col lg:flex-row lg:items-end justify-between gap-6">
        <div className="space-y-3">
          <h1 className="font-editorial text-4xl sm:text-5xl font-medium">{t.work.title}</h1>
          <p className="text-base text-[var(--ink-secondary)] max-w-2xl">{t.work.subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 bg-[var(--bg-surface)] p-1 rounded-lg border border-[var(--border-hairline)]">
          {(
            [
              ['all', t.work.filterAll],
              ['ongoing', t.work.filterOngoing],
              ['completed', t.work.filterCompleted],
              ['planned', t.work.filterPlanned],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setStatusFilter(key)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                statusFilter === key
                  ? 'bg-[var(--ink-primary)] text-[var(--bg-canvas)]'
                  : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </header>

      <div className="divide-y divide-[var(--border-hairline)]">
        {visibleProjects.map((project, idx) => (
          <article
            key={project.id}
            className="py-10 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start"
          >
            <div className="lg:col-span-4 space-y-2">
              <div className="text-xs font-mono-archival text-[var(--ink-muted)]">
                {String(idx + 1).padStart(2, '0')} · {project.code}
              </div>
              <div className="text-xs font-medium text-[var(--accent-botanical)]">
                {statusLabel(project.status)} · {formatShahanshahiDate(project.publishedIso, locale)}
              </div>
            </div>

            <div className="lg:col-span-8 space-y-3">
              <h2 className="font-editorial text-3xl font-medium">{project.title[locale]}</h2>
              <p className="text-base text-[var(--ink-secondary)] leading-relaxed max-w-2xl">
                {project.description[locale]}
              </p>
              <div className="pt-2 text-xs text-[var(--ink-muted)]">
                <span className="font-medium text-[var(--ink-primary)]">
                  {t.work.outcomeLabel}:
                </span>{' '}
                {project.outcome[locale]}
              </div>
            </div>
          </article>
        ))}
      </div>

      <div className="pt-8 border-t border-[var(--border-hairline)] flex flex-wrap gap-4">
        <button
          type="button"
          onClick={() => navigate('/assistance')}
          className="px-5 py-2.5 text-sm font-medium bg-[var(--ink-primary)] text-[var(--bg-canvas)] rounded-md cursor-pointer"
        >
          {t.home.secondaryCta}
        </button>
        <button
          type="button"
          onClick={() => navigate('/contribute')}
          className="px-5 py-2.5 text-sm font-medium border border-[var(--border-strong)] rounded-md cursor-pointer"
        >
          {t.nav.contribute}
        </button>
      </div>
    </div>
  );
};
