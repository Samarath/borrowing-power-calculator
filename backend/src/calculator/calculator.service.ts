import { Injectable } from '@nestjs/common';
import {
  CalculationSummary,
  ClientInputs,
  LenderCalculationResult,
  LenderRuleInput,
  LimitApplied,
} from './calculator.types';

@Injectable()
export class CalculatorService {
  calculateAll(
    inputs: ClientInputs,
    lenders: LenderRuleInput[],
  ): CalculationSummary {
    const results = lenders.map((lender) =>
      this.calculateForLender(inputs, lender),
    );

    const highestMaxBorrowing = results.reduce(
      (max, item) => Math.max(max, item.maxBorrowing),
      0,
    );

    const highestLenderCodes =
      highestMaxBorrowing > 0
        ? results
            .filter((item) => item.maxBorrowing === highestMaxBorrowing)
            .map((item) => item.lenderCode)
        : [];

    return {
      inputs,
      results,
      highestLenderCodes,
      highestMaxBorrowing,
    };
  }

  calculateForLender(
    inputs: ClientInputs,
    lender: LenderRuleInput,
  ): LenderCalculationResult {
    // 1. Living expenses used
    const baseMin =
      inputs.applicantType === 'couple'
        ? lender.minLivingCouple
        : lender.minLivingSingle;
    const lenderMinLivingExpenses =
      baseMin + lender.extraPerDependant * inputs.dependants;
    const livingExpensesUsed = Math.max(
      inputs.declaredLivingExpenses,
      lenderMinLivingExpenses,
    );

    // 2. Monthly surplus
    const countedRentalIncome =
      inputs.rentalMonthlyIncome * (lender.rentalIncomeShare / 100);
    const creditCardCommitment =
      inputs.creditCardLimits * (lender.creditCardCommitmentRate / 100);
    const monthlySurplus =
      inputs.netMonthlyIncome +
      countedRentalIncome -
      livingExpensesUsed -
      inputs.existingLoanRepayments -
      creditCardCommitment;

    // 3. Servicing limit (at interestRate + assessmentBuffer)
    const assessmentRate = lender.interestRate + lender.assessmentBuffer;
    const n = inputs.loanTermYears * 12;
    const servicingLimit =
      monthlySurplus <= 0 || n <= 0
        ? 0
        : this.calculatePresentValue(monthlySurplus, assessmentRate, n);

    // 4. DTI limit
    const rawDtiLimit =
      inputs.grossAnnualIncome * lender.maxDti - inputs.existingLoanBalances;
    const dtiLimit = Math.max(0, rawDtiLimit);

    // 5. Maximum borrowing (lower of servicing and DTI, rounded down to nearest $1,000)
    let limitApplied: LimitApplied;
    let limitAppliedLabel: string;

    if (monthlySurplus <= 0) {
      limitApplied = 'servicing_negative_surplus';
      limitAppliedLabel = 'Servicing (negative surplus)';
    } else if (servicingLimit <= dtiLimit) {
      limitApplied = 'servicing';
      limitAppliedLabel = 'Servicing';
    } else {
      limitApplied = 'dti';
      limitAppliedLabel = 'DTI';
    }

    const rawMaxBorrowing = Math.min(servicingLimit, dtiLimit);
    const maxBorrowing = Math.max(0, Math.floor(rawMaxBorrowing / 1000) * 1000);

    // 6. Monthly repayment on maxBorrowing at actual interest rate (no buffer)
    const rawMonthlyRepayment =
      maxBorrowing <= 0 || n <= 0
        ? 0
        : this.calculateMonthlyRepayment(maxBorrowing, lender.interestRate, n);
    const monthlyRepayment = this.roundToCents(rawMonthlyRepayment);

    return {
      lenderCode: lender.code,
      lenderName: lender.name,
      interestRate: lender.interestRate,
      assessmentRate: this.roundToCents(assessmentRate),
      maxBorrowing,
      monthlyRepayment,
      limitApplied,
      limitAppliedLabel,
      breakdown: {
        lenderMinLivingExpenses: this.roundToCents(lenderMinLivingExpenses),
        livingExpensesUsed: this.roundToCents(livingExpensesUsed),
        countedRentalIncome: this.roundToCents(countedRentalIncome),
        creditCardCommitment: this.roundToCents(creditCardCommitment),
        monthlySurplus: this.roundToCents(monthlySurplus),
        servicingLimit: this.roundToCents(servicingLimit),
        dtiLimit: this.roundToCents(dtiLimit),
      },
    };
  }

  private calculatePresentValue(
    monthlySurplus: number,
    annualRatePercent: number,
    months: number,
  ): number {
    const r = annualRatePercent / 100 / 12;
    if (r === 0) {
      return monthlySurplus * months;
    }
    return monthlySurplus * ((1 - Math.pow(1 + r, -months)) / r);
  }

  private calculateMonthlyRepayment(
    principal: number,
    annualRatePercent: number,
    months: number,
  ): number {
    const r = annualRatePercent / 100 / 12;
    if (r === 0) {
      return principal / months;
    }
    return principal * (r / (1 - Math.pow(1 + r, -months)));
  }

  private roundToCents(value: number): number {
    return Math.round((value + Number.EPSILON) * 100) / 100;
  }
}