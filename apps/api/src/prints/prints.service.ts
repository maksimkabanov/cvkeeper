import { Injectable } from '@nestjs/common';
import type { Account } from '@repo/common-auth';
import { Entitlements } from '../entitlements/entitlements.service';
import { PrismaService } from '../prisma.service';
import { UsersService } from '../users/users.service';
import type { PrintAllowanceDto } from './dto/print-allowance.dto';
import { PrintedPdf, RendererClient } from './renderer-client';

@Injectable()
export class PrintsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly users: UsersService,
    private readonly entitlements: Entitlements,
    private readonly renderer: RendererClient,
  ) {}

  allowance(account: Account): Promise<PrintAllowanceDto> {
    return this.entitlements.allowance(account, 'prints');
  }

  /**
   * Counts the print before it starts, so parallel ones cannot pass the limit
   * together, and gives it back when there is no PDF.
   */
  async print(
    account: Account,
    accessToken: string,
    request: unknown,
  ): Promise<PrintedPdf> {
    const use = await this.prisma.$transaction(async (tx) => {
      await this.users.lockActive(tx, account.userId);
      return this.entitlements.spend(tx, account, 'prints');
    });
    try {
      return await this.renderer.print(accessToken, request);
    } catch (error) {
      await this.prisma.$transaction((tx) =>
        this.entitlements.giveBack(tx, use),
      );
      throw error;
    }
  }
}
