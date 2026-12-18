'use client';

import { useCallback, useEffect, useState } from 'react';
import { Building2 } from 'lucide-react';
import { AiAssistantPanel } from '@/components/AiAssistantPanel';
import { ClientForm, PRESET_CASES } from '@/components/ClientForm';
import { LenderComparison } from '@/components/LenderComparison';
import { ScenarioSidebar } from '@/components/ScenarioSidebar';
import { api } from '@/lib/api';
import type {
  CalculationSummary,
  ClientInputs,
  SavedScenario,
} from '@/types/calculator';

const DEFAULT_INPUTS: ClientInputs = PRESET_CASES[1].inputs;

export default function HomePage() {
  const [inputs, setInputs] = useState<ClientInputs>(DEFAULT_INPUTS);
  const [summary, setSummary] = useState<CalculationSummary | null>(null);
  const [scenarios, setScenarios] = useState<SavedScenario[]>([]);
  const [activeScenarioId, setActiveScenarioId] = useState<string | null>(null);
  const [formKey, setFormKey] = useState(0);

  const [calculating, setCalculating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [bannerError, setBannerError] = useState<string | null>(null);

  const runCalculation = useCallback(async (nextInputs: ClientInputs) => {
    setCalculating(true);
    setBannerError(null);
    setInputs(nextInputs);
    try {
      const result = await api.calculate(nextInputs);
      setSummary(result);
    } catch (err) {
      setBannerError(
        err instanceof Error ? err.message : 'Failed to calculate borrowing power',
      );
    } finally {
      setCalculating(false);
    }
  }, []);

  const refreshScenarios = useCallback(async () => {
    try {
      const list = await api.listScenarios();
      setScenarios(list);
    } catch {
      // Keep UI usable even if initial scenario fetch fails
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function loadInitialData() {
      try {
        const [result, list] = await Promise.all([
          api.calculate(DEFAULT_INPUTS),
          api.listScenarios().catch(() => [] as SavedScenario[]),
        ]);
        if (!cancelled) {
          setSummary(result);
          setScenarios(list);
        }
      } catch (err) {
        if (!cancelled) {
          setBannerError(
            err instanceof Error
              ? err.message
              : 'Failed to calculate borrowing power',
          );
        }
      }
    }

    void loadInitialData();

    return () => {
      cancelled = true;
    };
  }, []);

  async function handleSaveNew(name: string) {
    setSaving(true);
    setBannerError(null);
    try {
      const created = await api.createScenario(name, inputs);
      setScenarios((prev) => [created, ...prev]);
      setActiveScenarioId(created.id);
      setSummary(created.results);
      await refreshScenarios();
    } catch (err) {
      setBannerError(
        err instanceof Error ? err.message : 'Could not save scenario',
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleUpdateActive(name: string) {
    if (!activeScenarioId) return;
    setSaving(true);
    setBannerError(null);
    try {
      const updated = await api.updateScenario(activeScenarioId, {
        name,
        ...inputs,
      });
      setSummary(updated.results);
      await refreshScenarios();
    } catch (err) {
      setBannerError(
        err instanceof Error ? err.message : 'Could not update scenario',
      );
    } finally {
      setSaving(false);
    }
  }

  function handleSelectScenario(scenario: SavedScenario) {
    setActiveScenarioId(scenario.id);
    const loadedInputs: ClientInputs = {
      applicantType: scenario.applicantType,
      dependants: scenario.dependants,
      netMonthlyIncome: scenario.netMonthlyIncome,
      grossAnnualIncome: scenario.grossAnnualIncome,
      rentalMonthlyIncome: scenario.rentalMonthlyIncome,
      declaredLivingExpenses: scenario.declaredLivingExpenses,
      existingLoanRepayments: scenario.existingLoanRepayments,
      existingLoanBalances: scenario.existingLoanBalances,
      creditCardLimits: scenario.creditCardLimits,
      loanTermYears: scenario.loanTermYears,
    };
    setInputs(loadedInputs);
    setFormKey((k) => k + 1);
    setSummary(scenario.results);
    setBannerError(null);
  }

  async function handleDeleteScenario(id: string) {
    setBannerError(null);
    try {
      await api.deleteScenario(id);
      if (activeScenarioId === id) {
        setActiveScenarioId(null);
      }
      await refreshScenarios();
    } catch (err) {
      setBannerError(
        err instanceof Error ? err.message : 'Could not delete scenario',
      );
    }
  }

  function handleNewBlank() {
    setActiveScenarioId(null);
    setFormKey((k) => k + 1);
    void runCalculation(DEFAULT_INPUTS);
  }

  const activeScenario =
    scenarios.find((s) => s.id === activeScenarioId) ?? null;

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Top Bar */}
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-900 text-white">
              <Building2 className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-lg font-bold tracking-tight text-slate-900">
                Borrowing Power Calculator
              </h1>
              <p className="text-xs text-slate-500">
                Multi-lender servicing &amp; DTI comparison with AI scenario
                assistant
              </p>
            </div>
          </div>

          <span className="hidden rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-600 sm:inline-block">
            AUD · Live Lender Rules
          </span>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        {bannerError && (
          <div className="mb-5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
            {bannerError}
          </div>
        )}

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left Column: Inputs + Saved Scenarios */}
          <div className="space-y-6 lg:col-span-4">
            <ClientForm
              key={formKey}
              inputs={inputs}
              loading={calculating}
              onSubmit={(nextInputs) => void runCalculation(nextInputs)}
            />
            <ScenarioSidebar
              key={`${activeScenarioId ?? 'new'}-${activeScenario?.name ?? ''}`}
              scenarios={scenarios}
              activeScenarioId={activeScenarioId}
              saving={saving}
              onSaveNew={handleSaveNew}
              onUpdateActive={handleUpdateActive}
              onSelect={handleSelectScenario}
              onDelete={handleDeleteScenario}
              onNewBlank={handleNewBlank}
            />
          </div>

          {/* Right Column: Lender Comparison + AI Chat */}
          <div className="space-y-6 lg:col-span-8">
            <LenderComparison summary={summary} loading={calculating} />
            <AiAssistantPanel
              inputs={inputs}
              scenarioId={activeScenarioId ?? undefined}
            />
          </div>
        </div>
      </main>
    </div>
  );
}