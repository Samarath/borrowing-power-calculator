import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class LendersService {
  constructor(private readonly prisma: PrismaService) {}

  findAll() {
    return this.prisma.lenderRule.findMany({
      orderBy: { code: 'asc' },
    });
  }
}