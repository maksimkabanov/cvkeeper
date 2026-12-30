import { ConflictException, Injectable } from '@nestjs/common';
import { assertIndividual } from '../access/membership';
import { PrismaService } from '../prisma.service';
import { toJson } from '../profile-data/profile-data.service';
import { UsersService } from '../users/users.service';
import type { ExperienceDto, SaveExperienceDto } from './experience.dto';

const VERSION = { content: true, updatedAt: true } as const;

/** All a person has done, one document for all their resumes. For individuals. */
@Injectable()
export class ExperienceService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly users: UsersService,
  ) {}

  /** Also in a company: who has joined one may still take out what they wrote before. */
  async find(userId: string): Promise<ExperienceDto> {
    const stored = await this.prisma.experience.findUnique({
      where: { userId },
      select: VERSION,
    });
    return stored
      ? { ...stored, content: stored.content as ExperienceDto['content'] }
      : { content: {}, updatedAt: null };
  }

  /** Stores the first version, or the next one over `updatedAt`; 409 when another is stored. */
  save(
    userId: string,
    { content, updatedAt }: SaveExperienceDto,
  ): Promise<ExperienceDto> {
    return this.prisma.$transaction(async (tx) => {
      // Saves of one user wait for each other
      await this.users.lockActive(tx, userId);
      await assertIndividual(tx, userId);
      const stored = await tx.experience.findUnique({
        where: { userId },
        select: { updatedAt: true },
      });
      if (stored?.updatedAt.toISOString() !== asVersion(updatedAt)) {
        throw new ConflictException(
          'The experience was changed since it was loaded',
        );
      }
      const data = { content: toJson(content) };
      const saved = await tx.experience.upsert({
        where: { userId },
        create: { userId, ...data },
        update: data,
        select: VERSION,
      });
      return { ...saved, content: saved.content as ExperienceDto['content'] };
    });
  }
}

const asVersion = (updatedAt: string | undefined) =>
  updatedAt && new Date(updatedAt).toISOString();
