import { CalculatorService } from './calculator.service';
import { ClientInputs, LenderRuleInput } from './calculator.types';

const TEST_LENDERS: LenderRuleInput[] = [
  {
    code: 'A',
    name: 'Lender A',
    interestRate: 6.09,
    assessmentBuffer: 3.0,
    rentalIncomeShare: 80,
    creditCardCommitmentRate: 3.0,
    minLivingSingle: 2500,
    minLivingCouple: 3700,
    extraPerDependant: 900,
    maxDti: 6,
  },
  {
    code: 'B',
    name: 'Lender B',
    interestRate: 5.89,
    assessmentBuffer: 3.0,
    rentalIncomeShare: 75,
    creditCardCommitmentRate: 3.8,
    minLivingSingle: 2700,
    minLivingCouple: 4000,
    extraPerDependant: 1000,
    maxDti: 7,
  },
  {
    code: 'C',
    name: 'Lender C',
    interestRate: 6.29,
    assessmentBuffer: 2.5,
    rentalIncomeShare: 85,
    creditCardCommitmentRate: 3.0,
    minLivingSingle: 2400,
    minLivingCouple: 3500,
    extraPerDependant: 800,
    maxDti: 6,
  },
];

describe('CalculatorService', () => {
  let service: CalculatorService;

  beforeEach(() => {
    service = new CalculatorService();
  });

  it('matches Reference Case 1 (single, no dependants)', () => {
    const inputs: ClientInputs = {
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
    };

    const summary = service.calculateAll(inputs, TEST_LENDERS);
    const byCode = Object.fromEntries(
      summary.results.map((r) => [r.lenderCode, r]),
    );

    expect(byCode.A.maxBorrowing).toBe(579000);
    expect(byCode.A.limitApplied).toBe('servicing');
    expect(byCode.A.monthlyRepayment).toBe(3504.97);

    expect(byCode.B.maxBorrowing).toBe(554000);
    expect(byCode.B.limitApplied).toBe('servicing');
    expect(byCode.B.monthlyRepayment).toBe(3282.43);

    expect(byCode.C.maxBorrowing).toBe(607000);
    expect(byCode.C.limitApplied).toBe('servicing');
    expect(byCode.C.monthlyRepayment).toBe(3753.21);

    expect(summary.highestLenderCodes).toEqual(['C']);
  });

  it('matches Reference Case 2 (couple, 2 dependants)', () => {
    const inputs: ClientInputs = {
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
    };

    const summary = service.calculateAll(inputs, TEST_LENDERS);
    const byCode = Object.fromEntries(
      summary.results.map((r) => [r.lenderCode, r]),
    );

    expect(byCode.A.maxBorrowing).toBe(935000);
    expect(byCode.A.limitApplied).toBe('dti');
    expect(byCode.A.monthlyRepayment).toBe(5660.01);

    expect(byCode.B.maxBorrowing).toBe(926000);
    expect(byCode.B.limitApplied).toBe('servicing');
    expect(byCode.B.monthlyRepayment).toBe(5486.52);

    expect(byCode.C.maxBorrowing).toBe(935000);
    expect(byCode.C.limitApplied).toBe('dti');
    expect(byCode.C.monthlyRepayment).toBe(5781.3);

    expect(summary.highestLenderCodes).toEqual(['A', 'C']);
  });

  it('matches Reference Case 3 (tight budget, single, 1 dependant)', () => {
    const inputs: ClientInputs = {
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
    };

    const summary = service.calculateAll(inputs, TEST_LENDERS);
    const byCode = Object.fromEntries(
      summary.results.map((r) => [r.lenderCode, r]),
    );

    expect(byCode.A.maxBorrowing).toBe(0);
    expect(byCode.A.limitApplied).toBe('servicing_negative_surplus');
    expect(byCode.A.monthlyRepayment).toBe(0);

    expect(byCode.B.maxBorrowing).toBe(0);
    expect(byCode.B.limitApplied).toBe('servicing_negative_surplus');
    expect(byCode.B.monthlyRepayment).toBe(0);

    expect(byCode.C.maxBorrowing).toBe(6000);
    expect(byCode.C.limitApplied).toBe('servicing');
    expect(byCode.C.monthlyRepayment).toBe(37.1);

    expect(summary.highestLenderCodes).toEqual(['C']);
  });

  it('clamps borrowing to $0 when existing loan balances exceed DTI cap', () => {
    const inputs: ClientInputs = {
      applicantType: 'single',
      dependants: 0,
      netMonthlyIncome: 8000,
      grossAnnualIncome: 100000,
      rentalMonthlyIncome: 0,
      declaredLivingExpenses: 2500,
      existingLoanRepayments: 1000,
      existingLoanBalances: 800000, // exceeds 6x and 7x DTI
      creditCardLimits: 0,
      loanTermYears: 30,
    };

    const summary = service.calculateAll(inputs, TEST_LENDERS);
    for (const r of summary.results) {
      expect(r.maxBorrowing).toBe(0);
      expect(r.monthlyRepayment).toBe(0);
      expect(r.limitApplied).toBe('dti');
    }
    expect(summary.highestLenderCodes).toEqual([]);
  });

  it('uses declared living expenses when higher than lender minimum', () => {
    const inputs: ClientInputs = {
      applicantType: 'single',
      dependants: 0,
      netMonthlyIncome: 10000,
      grossAnnualIncome: 180000,
      rentalMonthlyIncome: 0,
      declaredLivingExpenses: 5000,
      existingLoanRepayments: 0,
      existingLoanBalances: 0,
      creditCardLimits: 0,
      loanTermYears: 30,
    };

    const summary = service.calculateAll(inputs, TEST_LENDERS);
    for (const r of summary.results) {
      expect(r.breakdown.livingExpensesUsed).toBe(5000);
    }
  });

  it('handles zero income gracefully without NaN or negative values', () => {
    const inputs: ClientInputs = {
      applicantType: 'single',
      dependants: 0,
      netMonthlyIncome: 0,
      grossAnnualIncome: 0,
      rentalMonthlyIncome: 0,
      declaredLivingExpenses: 0,
      existingLoanRepayments: 0,
      existingLoanBalances: 0,
      creditCardLimits: 0,
      loanTermYears: 30,
    };

    const summary = service.calculateAll(inputs, TEST_LENDERS);
    for (const r of summary.results) {
      expect(r.maxBorrowing).toBe(0);
      expect(r.monthlyRepayment).toBe(0);
      expect(Number.isNaN(r.maxBorrowing)).toBe(false);
    }
  });
});