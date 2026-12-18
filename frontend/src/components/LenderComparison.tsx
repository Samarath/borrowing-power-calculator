'use client';

import { Award, CheckCircle2, AlertTriangle } from 'lucide-react';
import type { CalculationSummary, LimitApplied } from '@/types/calculator';

interface LenderComparisonProps {
  summary: CalculationSummary | null;
  loading: boolean;
}

function formatWholeAud(amount: number): string {
  return new Intl.NumberFormat('en-AU', {
    style: 'currency',
    currency: 'AUD',
    maximumFractionDigits: 0,
  }).format(amount);
}

function formatExactAud(amount: number): string {
  return new Intl.NumberFormat('en-AU', {
    style: 'currency',
    currency: 'AUD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

function limitBadgeStyle(limit: LimitApplied): string {
  if (limit === 'dti') {
    return 'bg-amber-50 text-amber-800 border-amber-200';
  }
  if (limit === 'servicing_negative_surplus') {
    return 'bg-red-50 text-red-700 border-red-200';
  }
  return 'bg-blue-50 text-blue-700 border-blue-200';
}

export function LenderComparison({ summary, loading }: LenderComparisonProps) {
  if (loading && !summary) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500 shadow-sm">
        Calculating lender borrowing limits...
      </div>
    );
  }

  if (!summary) {
    return (
      <div className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
        Enter client details and click{' '}
        <span className="font-medium text-slate-700">
          Calculate Borrowing Power
        </span>{' '}
        to compare lenders.
      </div>
    );
  }

  const { results, highestLenderCodes, highestMaxBorrowing } = summary;

  return (
    <section className="space-y-4">
      {/* Top Banner */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-5 py-4 shadow-sm">
        <div>
          <p className="text-xs font-medium tracking-wide text-slate-500 uppercase">
            Maximum Borrowing Power
          </p>
          <p className="mt-0.5 text-2xl font-bold text-slate-900">
            {formatWholeAud(highestMaxBorrowing)}
          </p>
        </div>

        {highestLenderCodes.length > 0 ? (
          <div className="flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3.5 py-1.5 text-xs font-semibold text-emerald-800">
            <Award className="h-4 w-4" />
            <span>
              Highest:{' '}
              {highestLenderCodes.map((c) => `Lender ${c}`).join(' & ')}
            </span>
          </div>
        ) : (
          <div className="flex items-center gap-2 rounded-full border border-red-200 bg-red-50 px-3.5 py-1.5 text-xs font-semibold text-red-700">
            <AlertTriangle className="h-4 w-4" />
            <span>No borrowing capacity across lenders</span>
          </div>
        )}
      </div>

      {/* Side-by-Side Lender Cards */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {results.map((item) => {
          const isHighest = highestLenderCodes.includes(item.lenderCode);

          return (
            <div
              key={item.lenderCode}
              className={`flex flex-col rounded-xl border bg-white p-5 shadow-sm transition ${
                isHighest
                  ? 'border-emerald-500 ring-1 ring-emerald-500/30'
                  : 'border-slate-200'
              }`}
            >
              {/* Card Header */}
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    {item.lenderName}
                  </h3>
                  <p className="text-xs text-slate-500">
                    Rate {item.interestRate.toFixed(2)}% (assessed at{' '}
                    {item.assessmentRate.toFixed(2)}%)
                  </p>
                </div>

                {isHighest && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-2.5 py-0.5 text-[11px] font-semibold text-white">
                    <CheckCircle2 className="h-3 w-3" />
                    Best
                  </span>
                )}
              </div>

              {/* Headline Figure */}
              <div className="mt-4 border-b border-slate-100 pb-4">
                <p className="text-xs text-slate-500">Max borrowing</p>
                <p className="mt-0.5 text-3xl font-extrabold tracking-tight text-slate-900">
                  {formatWholeAud(item.maxBorrowing)}
                </p>

                <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-[11px] text-slate-500">
                      Est. monthly repayment
                    </p>
                    <p className="text-sm font-semibold text-slate-800">
                      {formatExactAud(item.monthlyRepayment)}/mo
                    </p>
                  </div>

                  <span
                    className={`rounded-md border px-2 py-1 text-[11px] font-semibold ${limitBadgeStyle(
                      item.limitApplied,
                    )}`}
                  >
                    {item.limitAppliedLabel}
                  </span>
                </div>
              </div>

              {/* Transparent Math Breakdown */}
              <dl className="mt-4 space-y-2 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-slate-500">Living expenses used</dt>
                  <dd className="font-medium text-slate-800">
                    {formatWholeAud(item.breakdown.livingExpensesUsed)}/mo
                    <span className="ml-1 text-[10px] text-slate-400">
                      (min {formatWholeAud(item.breakdown.lenderMinLivingExpenses)})
                    </span>
                  </dd>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <dt className="text-slate-500">Counted rental income</dt>
                  <dd className="font-medium text-slate-800">
                    {formatWholeAud(item.breakdown.countedRentalIncome)}/mo
                  </dd>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <dt className="text-slate-500">Credit card commitment</dt>
                  <dd className="font-medium text-slate-800">
                    -{formatWholeAud(item.breakdown.creditCardCommitment)}/mo
                  </dd>
                </div>

                <div className="flex items-center justify-between gap-2 border-t border-slate-100 pt-2">
                  <dt className="font-medium text-slate-700">Monthly surplus</dt>
                  <dd
                    className={`font-semibold ${
                      item.breakdown.monthlySurplus <= 0
                        ? 'text-red-600'
                        : 'text-emerald-700'
                    }`}
                  >
                    {formatExactAud(item.breakdown.monthlySurplus)}
                  </dd>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <dt className="text-slate-500">Servicing limit</dt>
                  <dd className="font-medium text-slate-800">
                    {formatWholeAud(item.breakdown.servicingLimit)}
                  </dd>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <dt className="text-slate-500">DTI limit</dt>
                  <dd className="font-medium text-slate-800">
                    {formatWholeAud(item.breakdown.dtiLimit)}
                  </dd>
                </div>
              </dl>
            </div>
          );
        })}
      </div>
    </section>
  );
}