import { Module } from '@nestjs/common';
import { CalculatorModule } from '../calculator/calculator.module';
import { LendersModule } from '../lenders/lenders.module';
import { AiController } from './ai.controller';
import { AiService } from './ai.service';

@Module({
  imports: [LendersModule, CalculatorModule],
  controllers: [AiController],
  providers: [AiService],
})
export class AiModule {}