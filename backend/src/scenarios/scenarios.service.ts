import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '../generated/prisma/client';
import { CalculatorService } from '../calculator/calculator.service';
import { ClientInputs } from '../calculator/calculator.types';
import { LendersService } from '../lenders/lenders.service';
import { PrismaService } from '../prisma/prisma.service';
import { CreateScenarioDto } from './dto/create-scenario.dto';
import { UpdateScenarioDto } from './dto/update-scenario.dto';

@Injectable()
export class ScenariosService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly lendersService: LendersService,
    private readonly calculatorService: CalculatorService,
  ) {}

  async create(dto: CreateScenarioDto) {
    const inputs: ClientInputs = {
      applicantType: dto.applicantType,
      dependants: dto.dependants,
      netMonthlyIncome: dto.netMonthlyIncome,
      grossAnnualIncome: dto.grossAnnualIncome,
      rentalMonthlyIncome: dto.rentalMonthlyIncome,
      declaredLivingExpenses: dto.declaredLivingExpenses,
      existingLoanRepayments: dto.existingLoanRepayments,
      existingLoanBalances: dto.existingLoanBalances,
      creditCardLimits: dto.creditCardLimits,
      loanTermYears: dto.loanTermYears ?? 30,
    };

    const lenders = await this.lendersService.findAll();
    const calculation = this.calculatorService.calculateAll(inputs, lenders);

    return this.prisma.scenario.create({
      data: {
        name: dto.name.trim(),
        ...inputs,
        results: calculation as unknown as Prisma.InputJsonValue,
      },
    });
  }

  findAll() {
    return this.prisma.scenario.findMany({
      orderBy: { updatedAt: 'desc' },
    });
  }

  async findOne(id: string) {
    const scenario = await this.prisma.scenario.findUnique({ where: { id } });
    if (!scenario) {
      throw new NotFoundException(`Scenario ${id} not found`);
    }
    return scenario;
  }

  async update(id: string, dto: UpdateScenarioDto) {
    const existing = await this.findOne(id);

    const mergedInputs: ClientInputs = {
      applicantType: dto.applicantType ?? existing.applicantType,
      dependants: dto.dependants ?? existing.dependants,
      netMonthlyIncome: dto.netMonthlyIncome ?? existing.netMonthlyIncome,
      grossAnnualIncome: dto.grossAnnualIncome ?? existing.grossAnnualIncome,
      rentalMonthlyIncome:
        dto.rentalMonthlyIncome ?? existing.rentalMonthlyIncome,
      declaredLivingExpenses:
        dto.declaredLivingExpenses ?? existing.declaredLivingExpenses,
      existingLoanRepayments:
        dto.existingLoanRepayments ?? existing.existingLoanRepayments,
      existingLoanBalances:
        dto.existingLoanBalances ?? existing.existingLoanBalances,
      creditCardLimits: dto.creditCardLimits ?? existing.creditCardLimits,
      loanTermYears: dto.loanTermYears ?? existing.loanTermYears,
    };

    const lenders = await this.lendersService.findAll();
    const calculation = this.calculatorService.calculateAll(
      mergedInputs,
      lenders,
    );

    return this.prisma.scenario.update({
      where: { id },
      data: {
        name: dto.name !== undefined ? dto.name.trim() : existing.name,
        ...mergedInputs,
        results: calculation as unknown as Prisma.InputJsonValue,
      },
    });
  }

  async remove(id: string) {
    await this.findOne(id);
    await this.prisma.scenario.delete({ where: { id } });
    return { deleted: true, id };
  }
}