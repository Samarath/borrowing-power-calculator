import { Type } from 'class-transformer';
import {
  IsIn,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import type { ApplicantType } from '../../calculator/calculator.types';

export class UpdateScenarioDto {
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  name?: string;

  @IsOptional()
  @IsIn(['single', 'couple'])
  applicantType?: ApplicantType;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(20)
  dependants?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  netMonthlyIncome?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  grossAnnualIncome?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  rentalMonthlyIncome?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  declaredLivingExpenses?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  existingLoanRepayments?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  existingLoanBalances?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  creditCardLimits?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(40)
  loanTermYears?: number;
}