import { Injectable } from '@nestjs/common';
import type { Prisma } from '../generated/client';
import { PrismaService } from '../prisma.service';
import { UsersService } from '../users/users.service';
import type {
  PreferencesDto,
  UpdatePreferencesDto,
} from './dto/preferences.dto';

/** A validated part as plain JSON with only the given fields. */
const toJson = (part: object) =>
  JSON.parse(JSON.stringify(part)) as Prisma.InputJsonObject;

/** How a user likes the workplace, the same on every device. */
@Injectable()
export class PreferencesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly users: UsersService,
  ) {}

  async find(userId: string): Promise<PreferencesDto> {
    const stored = await this.prisma.userPreferences.findUnique({
      where: { userId },
    });
    return {
      profileList: (stored?.profileList ??
        null) as PreferencesDto['profileList'],
      print: (stored?.print ?? null) as PreferencesDto['print'],
      language: (stored?.language ?? null) as PreferencesDto['language'],
      warnAboutReaders: stored?.warnAboutReaders ?? null,
    };
  }

  /** Replaces the given parts as a whole; the others stay as they are. */
  async update(
    userId: string,
    { profileList, print, language, warnAboutReaders }: UpdatePreferencesDto,
  ): Promise<void> {
    const parts = {
      ...(profileList && { profileList: toJson(profileList) }),
      ...(print && { print: toJson(print) }),
      ...(language && { language }),
      ...(warnAboutReaders !== undefined && { warnAboutReaders }),
    };
    await this.prisma.$transaction(async (tx) => {
      await this.users.lockActive(tx, userId);
      await tx.userPreferences.upsert({
        where: { userId },
        create: { userId, ...parts },
        update: parts,
      });
    });
  }
}
