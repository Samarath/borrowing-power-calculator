'use client';

import { useEffect, useState } from 'react';
import { Calculator, RotateCcw } from 'lucide-react';
import type { ApplicantType, ClientInputs } from '@/types/calculator';

interface ClientFormProps {
  inputs: ClientInputs;
  loading: boolean;
  onSubmit: (inputs: ClientInputs) => void;
}

type FormStrings = {
  applicantType: ApplicantType;
  dependants: string;
  netMonthlyIncome: string;
  grossAnnualIncome: string;
  rentalMonthlyIncome: string;
  declaredLivingExpenses: string;
  existingLoanRepayments: string;
  existingLoanBalances: string;
  creditCardLimits: string;
  loanTermYears: string;
};

type FieldErrors = Partial<Record<keyof FormStrings, string>>;

export const PRESET_CASES: Array<{ label: string; inputs: ClientInputs }> = [
  {
    label: 'Case 1 (Single)',
    inputs: {
      applicantType: 'single',
      dependants: 0,
      netMonthlyIncome: 7500,
      grossAnnualIncome: 130000,
      rentalMonthlyIncome: 0,
      declaredLivingExpenses: 2200,
      existingLoanRepayments: 0,
      existingLoanBalances: 0,
      creditCardLimits: 10000,
      loanTermYears: 30,
    },
  },
  {
    label: 'Case 2 (Couple)',
    inputs: {
      applicantType: 'couple',
      dependants: 2,
      netMonthlyIncome: 12800,
      grossAnnualIncome: 160000,
      rentalMonthlyIncome: 2400,
      declaredLivingExpenses: 4500,
      existingLoanRepayments: 650,
      existingLoanBalances: 25000,
      creditCardLimits: 15000,
      loanTermYears: 30,
    },
  },
  {
    label: 'Case 3 (Tight)',
    inputs: {
      applicantType: 'single',
      dependants: 1,
      netMonthlyIncome: 4000,
      grossAnnualIncome: 65000,
      rentalMonthlyIncome: 0,
      declaredLivingExpenses: 3000,
      existingLoanRepayments: 600,
      existingLoanBalances: 20000,
      creditCardLimits: 5000,
      loanTermYears: 30,
    },
  },
];

function toFormStrings(inputs: ClientInputs): FormStrings {
  return {
    applicantType: inputs.applicantType,
    dependants: String(inputs.dependants),
    netMonthlyIncome: String(inputs.netMonthlyIncome),
    grossAnnualIncome: String(inputs.grossAnnualIncome),
    rentalMonthlyIncome: String(inputs.rentalMonthlyIncome),
    declaredLivingExpenses: String(inputs.declaredLivingExpenses),
    existingLoanRepayments: String(inputs.existingLoanRepayments),
    existingLoanBalances: String(inputs.existingLoanBalances),
    creditCardLimits: String(inputs.creditCardLimits),
    loanTermYears: String(inputs.loanTermYears),
  };
}

export function ClientForm({ inputs, loading, onSubmit }: ClientFormProps) {
  const [form, setForm] = useState<FormStrings>(() => toFormStrings(inputs));
  const [errors, setErrors] = useState<FieldErrors>({});

  useEffect(() => {
    setForm(toFormStrings(inputs));
    setErrors({});
  }, [inputs]);

  function updateField<K extends keyof FormStrings>(
    key: K,
    value: FormStrings[K],
  ) {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (errors[key]) {
      setErrors((prev) => ({ ...prev, [key]: undefined }));
    }
  }

  function validateAndParse(): ClientInputs | null {
    const nextErrors: FieldErrors = {};

    const parseNum = (
      key: Exclude<keyof FormStrings, 'applicantType'>,
      label: string,
      opts?: { integer?: boolean; min?: number; max?: number },
    ): number => {
      const raw = form[key].trim();
      if (raw === '') {
        nextErrors[key] = `${label} is required`;
        return 0;
      }
      const num = Number(raw);
      if (!Number.isFinite(num)) {
        nextErrors[key] = `${label} must be a valid number`;
        return 0;
      }
      if (opts?.integer && !Number.isInteger(num)) {
        nextErrors[key] = `${label} must be a whole number`;
        return 0;
      }
      const min = opts?.min ?? 0;
      if (num < min) {
        nextErrors[key] =
          min === 0
            ? `${label} cannot be negative`
            : `${label} must be at least ${min}`;
        return 0;
      }
      if (opts?.max !== undefined && num > opts.max) {
        nextErrors[key] = `${label} cannot exceed ${opts.max}`;
        return 0;
      }
      return num;
    };

    const parsed: ClientInputs = {
      applicantType: form.applicantType,
      dependants: parseNum('dependants', 'Dependants', {
        integer: true,
        min: 0,
        max: 20,
      }),
      netMonthlyIncome: parseNum('netMonthlyIncome', 'Net monthly income'),
      grossAnnualIncome: parseNum('grossAnnualIncome', 'Gross annual income'),
      rentalMonthlyIncome: parseNum(
        'rentalMonthlyIncome',
        'Monthly rental income',
      ),
      declaredLivingExpenses: parseNum(
        'declaredLivingExpenses',
        'Declared living expenses',
      ),
      existingLoanRepayments: parseNum(
        'existingLoanRepayments',
        'Existing loan repayments',
      ),
      existingLoanBalances: parseNum(
        'existingLoanBalances',
        'Existing loan balances',
      ),
      creditCardLimits: parseNum('creditCardLimits', 'Credit card limits'),
      loanTermYears: parseNum('loanTermYears', 'Loan term', {
        integer: true,
        min: 1,
        max: 40,
      }),
    };

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0 ? parsed : null;
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const parsed = validateAndParse();
    if (parsed) {
      onSubmit(parsed);
    }
  }

  function applyPreset(presetInputs: ClientInputs) {
    setForm(toFormStrings(presetInputs));
    setErrors({});
    onSubmit(presetInputs);
  }

  const numberFields: Array<{
    key: Exclude<keyof FormStrings, 'applicantType'>;
    label: string;
    unit: string;
    step?: string;
  }> = [
    { key: 'dependants', label: 'Dependants', unit: 'count', step: '1' },
    {
      key: 'netMonthlyIncome',
      label: 'Net monthly income (after tax)',
      unit: 'AUD / mo',
    },
    {
      key: 'grossAnnualIncome',
      label: 'Gross annual income',
      unit: 'AUD / yr',
    },
    {
      key: 'rentalMonthlyIncome',
      label: 'Rental income (investment)',
      unit: 'AUD / mo',
    },
    {
      key: 'declaredLivingExpenses',
      label: 'Declared living expenses',
      unit: 'AUD / mo',
    },
    {
      key: 'existingLoanRepayments',
      label: 'Existing loan repayments',
      unit: 'AUD / mo',
    },
    {
      key: 'existingLoanBalances',
      label: 'Existing loan balances',
      unit: 'AUD total',
    },
    {
      key: 'creditCardLimits',
      label: 'Total credit card limits',
      unit: 'AUD total',
    },
    { key: 'loanTermYears', label: 'Loan term', unit: 'years', step: '1' },
  ];

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            Client Financial Profile
          </h2>
          <p className="text-xs text-slate-500">All amounts in AUD ($)</p>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {PRESET_CASES.map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() => applyPreset(preset.inputs)}
              className="rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-xs font-medium text-slate-700 transition hover:border-slate-300 hover:bg-slate-100"
            >
              {preset.label}
            </button>
          ))}
        </div>
      </div>

      {/* Applicant Type Toggle */}
      <div className="mb-4">
        <label className="mb-1.5 block text-xs font-medium text-slate-700">
          Applicant type
        </label>
        <div className="grid grid-cols-2 gap-2">
          {(['single', 'couple'] as const).map((type) => {
            const active = form.applicantType === type;
            return (
              <button
                key={type}
                type="button"
                onClick={() => updateField('applicantType', type)}
                className={`rounded-lg border px-3 py-2 text-sm font-medium capitalize transition ${
                  active
                    ? 'border-slate-900 bg-slate-900 text-white'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                {type}
              </button>
            );
          })}
        </div>
      </div>

      {/* Numeric Inputs */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {numberFields.map((field) => {
          const error = errors[field.key];
          return (
            <div key={field.key}>
              <div className="mb-1 flex items-center justify-between gap-2">
                <label
                  htmlFor={field.key}
                  className="text-xs font-medium text-slate-700"
                >
                  {field.label}
                </label>
                <span className="text-[11px] text-slate-400">{field.unit}</span>
              </div>
              <input
                id={field.key}
                type="number"
                inputMode="decimal"
                step={field.step ?? 'any'}
                value={form[field.key]}
                onChange={(e) => updateField(field.key, e.target.value)}
                className={`w-full rounded-lg border px-3 py-2 text-sm text-slate-900 outline-none transition focus:ring-2 ${
                  error
                    ? 'border-red-400 bg-red-50/40 focus:border-red-500 focus:ring-red-200'
                    : 'border-slate-200 bg-white focus:border-slate-900 focus:ring-slate-200'
                }`}
              />
              {error && (
                <p className="mt-1 text-xs font-medium text-red-600">{error}</p>
              )}
            </div>
          );
        })}
      </div>

      <div className="mt-5 flex items-center gap-2">
        <button
          type="submit"
          disabled={loading}
          className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
        >
          <Calculator className="h-4 w-4" />
          {loading ? 'Calculating...' : 'Calculate Borrowing Power'}
        </button>

        <button
          type="button"
          onClick={() => applyPreset(PRESET_CASES[1].inputs)}
          title="Reset to example values"
          className="rounded-lg border border-slate-200 p-2.5 text-slate-600 transition hover:bg-slate-50 hover:text-slate-900"
        >
          <RotateCcw className="h-4 w-4" />
        </button>
      </div>
    </form>
  );
}