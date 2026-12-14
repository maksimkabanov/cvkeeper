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
function toJson(settings: ResumeSettingsDto = {}): Prisma.InputJsonObject {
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
 * Resumes: profile data of an organization shown with a built-in template
 * of the renderer and its settings. The template id is not checked against
 * the renderer: it answers 404 for an unknown one when the resume is shown.
 */
@Injectable()
export class ResumesService {
  constructor(private readonly prisma: PrismaService) {}

  async create(orgId: string, createdById: string, dto: CreateResumeDto) {
    await this.ensureProfileData(dto.profileDataId, orgId);

    return this.prisma.resume.create({
      data: {
        title: dto.title,
        profileDataId: dto.profileDataId,
        templateId: dto.templateId,
        settings: toJson(dto.settings),
        orgId,
        createdById,
      },
    });
  }

  /** A page of summaries of the organization's resumes, newest first. */
  async findPage(
    orgId: string,
    query: PageQueryDto,
  ): Promise<Page<ResumeSummaryDto>> {
    const { limit, take, after } = pageArgs(query);
    const rows = await this.prisma.resume.findMany({
      where: { orgId, ...afterCursor(after) },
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

  async findOne(id: string, orgId: string) {
    const resume = await this.prisma.resume.findFirst({
      where: { id, orgId },
    });
    if (!resume) {
      throw new NotFoundException(`Resume with ID ${id} not found`);
    }
    return resume;
  }

  async update(id: string, orgId: string, dto: UpdateResumeDto) {
    await this.findOne(id, orgId); // Ensures existence and ownership
    if (dto.profileDataId !== undefined) {
      await this.ensureProfileData(dto.profileDataId, orgId);
    }

    return this.prisma.resume.update({
      where: { id },
      data: {
        ...(dto.title !== undefined && { title: dto.title }),
        ...(dto.profileDataId !== undefined && {
          profileDataId: dto.profileDataId,
        }),
        ...(dto.templateId !== undefined && { templateId: dto.templateId }),
        ...(dto.settings !== undefined && { settings: toJson(dto.settings) }),
      },
    });
  }

  /** Copies a resume of the organization into a new one by `createdById`. */
  async duplicate(id: string, orgId: string, createdById: string) {
    const source = await this.findOne(id, orgId);

    return this.prisma.resume.create({
      data: {
        title: copyTitle(source.title, RESUME_TITLE_MAX_LENGTH),
        profileDataId: source.profileDataId,
        templateId: source.templateId,
        settings: source.settings ?? {},
        orgId,
        createdById,
      },
    });
  }

  async remove(id: string, orgId: string) {
    await this.findOne(id, orgId); // Ensures existence and ownership

    return this.prisma.resume.delete({ where: { id } });
  }

  /** A resume may only show profile data of its own organization. */
  private async ensureProfileData(profileDataId: string, orgId: string) {
    const profile = await this.prisma.profileData.findFirst({
      where: { id: profileDataId, orgId },
      select: { id: true },
    });
    if (!profile) {
      throw new BadRequestException(
        `profileDataId ${profileDataId} is not profile data of this organization`,
      );
    }
  }
}
