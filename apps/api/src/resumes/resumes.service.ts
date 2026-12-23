import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '../generated/client';
import {
  afterCursor,
  LIST_ORDER,
  Page,
  PageQueryDto,
  pageArgs,
  toPage,
} from '../pagination/pagination';
import { PrismaService } from '../prisma.service';
import { copyTitle } from '../profile-data/profile-data.service';
import {
  CreateResumeDto,
  RESUME_TITLE_MAX_LENGTH,
  ResumeSummaryDto,
  UpdateResumeDto,
} from './dto/resume.dto';
import { ResumeSettingsDto } from './dto/resume-settings.dto';

/** The validated settings as plain JSON with only the given fields. */
export function settingsToJson(
  settings: ResumeSettingsDto = {},
): Prisma.InputJsonObject {
  return JSON.parse(JSON.stringify(settings)) as Prisma.InputJsonObject;
}

/** `settings.accentColor` of a stored resume, if set. */
function accentColorOf(settings: Prisma.JsonValue): string | null {
  if (settings && typeof settings === 'object' && !Array.isArray(settings)) {
    const color = settings.accentColor;
    if (typeof color === 'string') return color;
  }
  return null;
}

/**
 * Resumes: profile data of a user shown with a built-in template of the
 * renderer and its settings. The template id is not checked against
 * the renderer: it answers 404 for an unknown one when the resume is shown.
 */
@Injectable()
export class ResumesService {
  constructor(private readonly prisma: PrismaService) {}

  async create(userId: string, dto: CreateResumeDto) {
    await this.ensureProfileData(dto.profileDataId, userId);

    return this.prisma.resume.create({
      data: {
        title: dto.title,
        profileDataId: dto.profileDataId,
        templateId: dto.templateId,
        settings: settingsToJson(dto.settings),
        createdById: userId,
      },
    });
  }

  /** A page of summaries of the user's resumes, newest first. */
  async findPage(
    userId: string,
    query: PageQueryDto,
  ): Promise<Page<ResumeSummaryDto>> {
    const { limit, take, after } = pageArgs(query);
    const rows = await this.prisma.resume.findMany({
      where: { createdById: userId, ...afterCursor(after) },
      orderBy: LIST_ORDER,
      take,
      select: {
        id: true,
        title: true,
        templateId: true,
        settings: true,
        updatedAt: true,
        profileDataId: true,
        profileData: { select: { title: true } },
      },
    });
    return toPage(
      rows.map(({ settings, profileData, ...row }) => ({
        ...row,
        accentColor: accentColorOf(settings),
        profileDataTitle: profileData.title,
      })),
      limit,
    );
  }

  async findOne(id: string, userId: string) {
    const resume = await this.prisma.resume.findFirst({
      where: { id, createdById: userId },
    });
    if (!resume) {
      throw new NotFoundException(`Resume with ID ${id} not found`);
    }
    return resume;
  }

  async update(id: string, userId: string, dto: UpdateResumeDto) {
    await this.findOne(id, userId); // Ensures existence and ownership
    if (dto.profileDataId !== undefined) {
      await this.ensureProfileData(dto.profileDataId, userId);
    }

    return this.prisma.resume.update({
      where: { id },
      data: {
        ...(dto.title !== undefined && { title: dto.title }),
        ...(dto.profileDataId !== undefined && {
          profileDataId: dto.profileDataId,
        }),
        ...(dto.templateId !== undefined && { templateId: dto.templateId }),
        ...(dto.settings !== undefined && {
          settings: settingsToJson(dto.settings),
        }),
      },
    });
  }

  /** Copies a resume of the user into a new one. */
  async duplicate(id: string, userId: string) {
    const source = await this.findOne(id, userId);

    return this.prisma.resume.create({
      data: {
        title: copyTitle(source.title, RESUME_TITLE_MAX_LENGTH),
        profileDataId: source.profileDataId,
        templateId: source.templateId,
        settings: source.settings ?? {},
        createdById: userId,
      },
    });
  }

  async remove(id: string, userId: string) {
    await this.findOne(id, userId); // Ensures existence and ownership

    return this.prisma.resume.delete({ where: { id } });
  }

  /** A resume may only show profile data of its user. */
  private async ensureProfileData(profileDataId: string, userId: string) {
    const profile = await this.prisma.profileData.findFirst({
      where: { id: profileDataId, createdById: userId },
      select: { id: true },
    });
    if (!profile) {
      throw new BadRequestException(
        `profileDataId ${profileDataId} is not profile data of this user`,
      );
    }
  }
}
