import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { LendersService } from '../lenders/lenders.service';
import { CalculatorService } from './calculator.service';
import { CalculateInputDto } from './dto/calculate-input.dto';

@Controller('calculate')
export class CalculatorController {
  constructor(
    private readonly calculatorService: CalculatorService,
    private readonly lendersService: LendersService,
  ) {}

  @Post()
  @HttpCode(HttpStatus.OK)
  async calculate(@Body() dto: CalculateInputDto) {
    const lenders = await this.lendersService.findAll();
    return this.calculatorService.calculateAll(dto, lenders);
  }
}