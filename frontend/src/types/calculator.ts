export type ApplicantType = 'single' | 'couple';

export type LimitApplied =
  | 'servicing'
  | 'dti'
  | 'servicing_negative_surplus';

export interface ClientInputs {
  applicantType: ApplicantType;
  dependants: number;
  netMonthlyIncome: number;
  grossAnnualIncome: number;
  rentalMonthlyIncome: number;
  declaredLivingExpenses: number;
  existingLoanRepayments: number;
  existingLoanBalances: number;
  creditCardLimits: number;
  loanTermYears: number;
}

export interface LenderCalculationResult {
  lenderCode: string;
  lenderName: string;
  interestRate: number;
  assessmentRate: number;
  maxBorrowing: number;
  monthlyRepayment: number;
  limitApplied: LimitApplied;
  limitAppliedLabel: string;
  breakdown: {
    lenderMinLivingExpenses: number;
    livingExpensesUsed: number;
    countedRentalIncome: number;
    creditCardCommitment: number;
    monthlySurplus: number;
    servicingLimit: number;
    dtiLimit: number;
  };
}

export interface CalculationSummary {
  inputs: ClientInputs;
  results: LenderCalculationResult[];
  highestLenderCodes: string[];
  highestMaxBorrowing: number;
}

export interface SavedScenario extends ClientInputs {
  id: string;
  name: string;
  results: CalculationSummary;
  createdAt: string;
  updatedAt: string;
}

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
  toolsCalled?: string[];
  isError?: boolean;
}

export interface AskAiResponse {
  answer: string;
  toolsCalled: string[];
  model: string;
}