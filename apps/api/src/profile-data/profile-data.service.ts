import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma.service';
import {
  CreateProfileDataDto,
  UpdateProfileDataDto,
} from './dto/profile-data.dto';

@Injectable()
export class ProfileDataService {
  constructor(private readonly prisma: PrismaService) {}

  async create(orgId: string, createdById: string, dto: CreateProfileDataDto) {
    return await this.prisma.profileData.create({
      data: {
        title: dto.title,
        content: dto.content,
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
        ...(dto.content !== undefined && {
          content: dto.content,
        }),
      },
    });
  }

  async remove(id: string, orgId: string) {
    await this.findOne(id, orgId); // Ensures existence and ownership

    return this.prisma.profileData.delete({
      where: { id },
    });
  }
}
