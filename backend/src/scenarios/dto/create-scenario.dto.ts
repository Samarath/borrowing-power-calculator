import { IsNotEmpty, IsString, MaxLength } from 'class-validator';
import { CalculateInputDto } from '../../calculator/dto/calculate-input.dto';

export class CreateScenarioDto extends CalculateInputDto {
  @IsString()
  @IsNotEmpty({ message: 'Scenario name is required' })
  @MaxLength(120, { message: 'Scenario name must be 120 characters or fewer' })
  name!: string;
}