import { Module } from '@nestjs/common';
import { CalculatorModule } from '../calculator/calculator.module';
import { LendersModule } from '../lenders/lenders.module';
import { ScenariosController } from './scenarios.controller';
import { ScenariosService } from './scenarios.service';

@Module({
  imports: [LendersModule, CalculatorModule],
  controllers: [ScenariosController],
  providers: [ScenariosService],
  exports: [ScenariosService],
})
export class ScenariosModule {}