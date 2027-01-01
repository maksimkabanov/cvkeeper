import { Injectable, NotFoundException } from '@nestjs/common';

import { pageArgs, toPage } from '../admin/paging';
import { CaptchaService } from '../captcha/captcha.service';
import { ServiceLimitReachedException } from '../limit-reached';
import { CodeMailService } from '../mail/code-mail.service';
import type { MailLanguage } from '../mail/mail-language';
import { priceOf } from '../plans/plans';
import { PrismaService } from '../../prisma.service';
import { DAY_MS } from '../../durations';
import {
  AddBusinessRequestDto,
  BusinessRequestsPageDto,
  BusinessRequestsQueryDto,
} from './business-requests.dto';

/** Of everyone together in 24 hours: each sends us an email, and a flood of them must end somewhere. */
export const BUSINESS_REQUESTS_A_DAY = 100;

/** Companies that ask for a plan on the site, as making a company is not open to everybody. */
@Injectable()
export class BusinessRequestsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly captcha: CaptchaService,
    private readonly mail: CodeMailService,
  ) {}

  async add(
    { captchaToken, ...request }: AddBusinessRequestDto,
    language: MailLanguage,
  ): Promise<void> {
    await this.captcha.verify(captchaToken);

    const lastDay = await this.prisma.businessRequest.findMany({
      where: { createdAt: { gt: new Date(Date.now() - DAY_MS) } },
      orderBy: { createdAt: 'desc' },
      take: BUSINESS_REQUESTS_A_DAY,
      select: { createdAt: true },
    });
    if (lastDay.length >= BUSINESS_REQUESTS_A_DAY) {
      throw new ServiceLimitReachedException(
        new Date(lastDay[lastDay.length - 1].createdAt.getTime() + DAY_MS),
        'taken all the requests',
      );
    }

    const { name, email, company, website, position, plan, tasks, comment } =
      request;
    await this.prisma.businessRequest.create({
      data: {
        name,
        email,
        company,
        website: website || null,
        position: position || null,
        plan: plan ?? null,
        priceCents: plan ? priceOf(plan) : null,
        tasks: tasks ?? [],
        comment: comment || null,
        language,
      },
    });
    this.mail.sendAdminNotice('businessRequest');
  }

  /** A page of the requests for the admin, newest first. */
  async page(
    query: BusinessRequestsQueryDto,
  ): Promise<BusinessRequestsPageDto> {
    const { limit, take, after, orderBy } = pageArgs(query);
    const states = {
      waiting: { answeredAt: null },
      answered: { answeredAt: { not: null } },
    };
    const [rows, waiting] = await Promise.all([
      this.prisma.businessRequest.findMany({
        where: { AND: [query.state ? states[query.state] : {}, after] },
        orderBy,
        take,
      }),
      this.prisma.businessRequest.count({ where: states.waiting }),
    ]);
    return { ...toPage(rows, limit), waiting };
  }

  /** Marks a request as answered or waiting; marking it again keeps the first date. */
  async mark(id: string, answered: boolean): Promise<void> {
    const request = await this.prisma.businessRequest.findUnique({
      where: { id },
    });
    if (!request) throw new NotFoundException();
    if ((request.answeredAt !== null) === answered) return;
    // updateMany: it may be deleted meanwhile
    await this.prisma.businessRequest.updateMany({
      where: { id },
      data: { answeredAt: answered ? new Date() : null },
    });
  }

  /** One that is gone already is no failure: the aim is reached. */
  async remove(id: string): Promise<void> {
    await this.prisma.businessRequest.deleteMany({ where: { id } });
  }
}
