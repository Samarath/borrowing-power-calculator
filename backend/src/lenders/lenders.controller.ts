import { Controller, Get } from '@nestjs/common';
import { LendersService } from './lenders.service';

@Controller('lenders')
export class LendersController {
  constructor(private readonly lendersService: LendersService) {}

  @Get()
  findAll() {
    return this.lendersService.findAll();
  }
}