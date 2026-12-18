'use client';

import { useEffect, useState } from 'react';
import { Bookmark, FolderOpen, Plus, Save, Trash2 } from 'lucide-react';
import type { SavedScenario } from '@/types/calculator';

interface ScenarioSidebarProps {
  scenarios: SavedScenario[];
  activeScenarioId: string | null;
  saving: boolean;
  onSaveNew: (name: string) => Promise<void>;
  onUpdateActive: (name: string) => Promise<void>;
  onSelect: (scenario: SavedScenario) => void;
  onDelete: (id: string) => Promise<void>;
  onNewBlank: () => void;
}

function formatWholeAud(amount: number): string {
  return new Intl.NumberFormat('en-AU', {
    style: 'currency',
    currency: 'AUD',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function ScenarioSidebar({
  scenarios,
  activeScenarioId,
  saving,
  onSaveNew,
  onUpdateActive,
  onSelect,
  onDelete,
  onNewBlank,
}: ScenarioSidebarProps) {
  const activeScenario =
    scenarios.find((s) => s.id === activeScenarioId) ?? null;

  const [name, setName] = useState('');
  const [nameError, setNameError] = useState<string | null>(null);

  useEffect(() => {
    setName(activeScenario ? activeScenario.name : '');
    setNameError(null);
  }, [activeScenario]);

  async function handleSave(mode: 'new' | 'update') {
    const trimmed = name.trim();
    if (!trimmed) {
      setNameError('Enter a name for this scenario');
      return;
    }
    setNameError(null);

    if (mode === 'update' && activeScenarioId) {
      await onUpdateActive(trimmed);
    } else {
      await onSaveNew(trimmed);
    }
  }

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="mb-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Bookmark className="h-4 w-4 text-slate-700" />
          <h2 className="text-base font-semibold text-slate-900">
            Saved Scenarios
          </h2>
        </div>

        {activeScenarioId && (
          <button
            type="button"
            onClick={onNewBlank}
            className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2 py-1 text-xs font-medium text-slate-600 transition hover:bg-slate-50"
          >
            <Plus className="h-3.5 w-3.5" />
            New
          </button>
        )}
      </div>

      {/* Save / Update Controls */}
      <div className="space-y-2">
        <input
          type="text"
          value={name}
          onChange={(e) => {
            setName(e.target.value);
            if (nameError) setNameError(null);
          }}
          placeholder="e.g. Smith Couple – Investment Loan"
          className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-slate-900 focus:ring-2 focus:ring-slate-200"
        />
        {nameError && (
          <p className="text-xs font-medium text-red-600">{nameError}</p>
        )}

        <div className="flex gap-2">
          {activeScenarioId ? (
            <>
              <button
                type="button"
                disabled={saving}
                onClick={() => handleSave('update')}
                className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-slate-900 px-3 py-2 text-xs font-semibold text-white transition hover:bg-slate-800 disabled:opacity-60"
              >
                <Save className="h-3.5 w-3.5" />
                {saving ? 'Updating...' : 'Update & Recalculate'}
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => handleSave('new')}
                className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-60"
              >
                Save Copy
              </button>
            </>
          ) : (
            <button
              type="button"
              disabled={saving}
              onClick={() => handleSave('new')}
              className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-slate-900 px-3 py-2 text-xs font-semibold text-white transition hover:bg-slate-800 disabled:opacity-60"
            >
              <Save className="h-3.5 w-3.5" />
              {saving ? 'Saving...' : 'Save Current Scenario'}
            </button>
          )}
        </div>
      </div>

      {/* Saved List */}
      <div className="mt-4 border-t border-slate-100 pt-3">
        {scenarios.length === 0 ? (
          <p className="py-3 text-center text-xs text-slate-400">
            No saved scenarios yet. Save one above to reopen and compare later.
          </p>
        ) : (
          <ul className="max-h-64 space-y-2 overflow-y-auto pr-1">
            {scenarios.map((scenario) => {
              const isSelected = scenario.id === activeScenarioId;
              const bestAmount = scenario.results?.highestMaxBorrowing ?? 0;

              return (
                <li
                  key={scenario.id}
                  className={`group flex items-center justify-between gap-2 rounded-lg border p-2.5 transition ${
                    isSelected
                      ? 'border-slate-900 bg-slate-50'
                      : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50/70'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onSelect(scenario)}
                    className="flex min-w-0 flex-1 flex-col text-left"
                  >
                    <span className="flex items-center gap-1.5 truncate text-sm font-medium text-slate-900">
                      <FolderOpen className="h-3.5 w-3.5 shrink-0 text-slate-500" />
                      <span className="truncate">{scenario.name}</span>
                    </span>
                    <span className="mt-0.5 text-xs text-slate-500">
                      Max {formatWholeAud(bestAmount)} ·{' '}
                      <span className="capitalize">
                        {scenario.applicantType}
                      </span>
                      , {scenario.dependants} dep.
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onDelete(scenario.id)}
                    title="Delete scenario"
                    className="rounded-md p-1.5 text-slate-400 transition hover:bg-red-50 hover:text-red-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}