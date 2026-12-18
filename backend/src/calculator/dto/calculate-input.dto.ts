import { Type } from 'class-transformer';
import { IsIn, IsInt, IsNumber, IsOptional, Max, Min } from 'class-validator';
import type { ApplicantType } from '../calculator.types';

export class CalculateInputDto {
  @IsIn(['single', 'couple'], {
    message: 'applicantType must be either "single" or "couple"',
  })
  applicantType!: ApplicantType;

  @Type(() => Number)
  @IsInt({ message: 'dependants must be a whole number' })
  @Min(0, { message: 'dependants cannot be negative' })
  @Max(20, { message: 'dependants seems unreasonably high' })
  dependants!: number;

  @Type(() => Number)
  @IsNumber({}, { message: 'netMonthlyIncome must be a valid number' })
  @Min(0, { message: 'netMonthlyIncome cannot be negative' })
  netMonthlyIncome!: number;

  @Type(() => Number)
  @IsNumber({}, { message: 'grossAnnualIncome must be a valid number' })
  @Min(0, { message: 'grossAnnualIncome cannot be negative' })
  grossAnnualIncome!: number;

  @Type(() => Number)
  @IsNumber({}, { message: 'rentalMonthlyIncome must be a valid number' })
  @Min(0, { message: 'rentalMonthlyIncome cannot be negative' })
  rentalMonthlyIncome!: number;

  @Type(() => Number)
  @IsNumber({}, { message: 'declaredLivingExpenses must be a valid number' })
  @Min(0, { message: 'declaredLivingExpenses cannot be negative' })
  declaredLivingExpenses!: number;

  @Type(() => Number)
  @IsNumber({}, { message: 'existingLoanRepayments must be a valid number' })
  @Min(0, { message: 'existingLoanRepayments cannot be negative' })
  existingLoanRepayments!: number;

  @Type(() => Number)
  @IsNumber({}, { message: 'existingLoanBalances must be a valid number' })
  @Min(0, { message: 'existingLoanBalances cannot be negative' })
  existingLoanBalances!: number;

  @Type(() => Number)
  @IsNumber({}, { message: 'creditCardLimits must be a valid number' })
  @Min(0, { message: 'creditCardLimits cannot be negative' })
  creditCardLimits!: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'loanTermYears must be a whole number' })
  @Min(1, { message: 'loanTermYears must be at least 1 year' })
  @Max(40, { message: 'loanTermYears cannot exceed 40 years' })
  loanTermYears: number = 30;
}