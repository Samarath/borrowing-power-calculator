import { Type } from 'class-transformer';
import {
  IsArray,
  IsIn,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  ValidateNested,
} from 'class-validator';
import { CalculateInputDto } from '../../calculator/dto/calculate-input.dto';

export class ChatMessageDto {
  @IsIn(['user', 'assistant'])
  role!: 'user' | 'assistant';

  @IsString()
  @IsNotEmpty()
  @MaxLength(10000)
  content!: string;
}

export class AskAiDto {
  @IsString()
  @IsNotEmpty({ message: 'Please enter a question' })
  @MaxLength(1000, { message: 'Question must be 1,000 characters or fewer' })
  question!: string;

  @ValidateNested()
  @Type(() => CalculateInputDto)
  inputs!: CalculateInputDto;

  @IsOptional()
  @IsString()
  scenarioId?: string;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ChatMessageDto)
  history?: ChatMessageDto[];
}