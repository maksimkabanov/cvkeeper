import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '../generated/client';
import { PrismaService } from '../prisma.service';
import {
  CreateProfileDataDto,
  PROFILE_DATA_TITLE_MAX_LENGTH,
  UpdateProfileDataDto,
} from './dto/profile-data.dto';
import { JsonResumeDto } from './dto/json-resume.dto';

const COPY_SUFFIX = ' (copy)';

/** Title of a duplicate: `<title> (copy)`, cut to fit the title limit. */
export function copyTitle(
  title: string,
  maxLength = PROFILE_DATA_TITLE_MAX_LENGTH,
): string {
  const room = maxLength - COPY_SUFFIX.length;
  return `${title.slice(0, room)}${COPY_SUFFIX}`;
}

/**
 * The validated DTO is a class instance whose absent fields are own
 * `undefined` properties; store it as plain JSON with only the given fields.
 */
function toJson(content: JsonResumeDto): Prisma.InputJsonObject {
  return JSON.parse(JSON.stringify(content)) as Prisma.InputJsonObject;
}

@Injectable()
export class ProfileDataService {
  constructor(private readonly prisma: PrismaService) {}

  async create(orgId: string, createdById: string, dto: CreateProfileDataDto) {
    return await this.prisma.profileData.create({
      data: {
        title: dto.title,
        content: toJson(dto.content),
        orgId,
        createdById,
      },
    });
  }

  async findAll(orgId: string) {
    return await this.prisma.profileData.findMany({
      where: { orgId },
      orderBy: { updatedAt: 'desc' },
    });
  }

  async findOne(id: string, orgId: string) {
    const profileData = await this.prisma.profileData.findFirst({
      where: { id, orgId },
    });

    if (!profileData) {
      throw new NotFoundException(`ProfileData with ID ${id} not found`);
    }

    return profileData;
  }

  async update(id: string, orgId: string, dto: UpdateProfileDataDto) {
    await this.findOne(id, orgId); // Ensures existence and ownership

    return this.prisma.profileData.update({
      where: { id },
      data: {
        ...(dto.title !== undefined && { title: dto.title }),
        ...(dto.content !== undefined && { content: toJson(dto.content) }),
      },
    });
  }

  /** Copies a record of the organization into a new one by `createdById`. */
  async duplicate(id: string, orgId: string, createdById: string) {
    const source = await this.findOne(id, orgId); // Ensures existence and ownership

    return this.prisma.profileData.create({
      data: {
        title: copyTitle(source.title),
        content: source.content ?? Prisma.JsonNull,
        orgId,
        createdById,
      },
    });
  }

  /** Deletes a record that no resume shows; one in use gets 409. */
  async remove(id: string, orgId: string) {
    await this.findOne(id, orgId); // Ensures existence and ownership

    const inUse = () =>
      new ConflictException(
        'This profile data is used by resumes; delete them or pick other data first',
      );
    if (
      (await this.prisma.resume.count({ where: { profileDataId: id } })) > 0
    ) {
      throw inUse();
    }
    try {
      return await this.prisma.profileData.delete({ where: { id } });
    } catch (error) {
      // A resume made between the check and the delete.
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2003'
      ) {
        throw inUse();
      }
      throw error;
    }
  }
}
