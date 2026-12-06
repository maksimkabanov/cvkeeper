import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma.service';
import {
  CreateProfileDataDto,
  UpdateProfileDataDto,
} from './dto/profile-data.dto';

@Injectable()
export class ProfileDataService {
  constructor(private readonly prisma: PrismaService) {}

  async create(userId: string, dto: CreateProfileDataDto) {
    return await this.prisma.profileData.create({
      data: {
        title: dto.title,
        content: dto.content,
        userId,
      },
    });
  }

  async findAll(userId: string) {
    return await this.prisma.profileData.findMany({
      where: { userId },
      orderBy: { updatedAt: 'desc' },
    });
  }

  async findOne(id: string, userId: string) {
    const profileData = await this.prisma.profileData.findFirst({
      where: { id, userId },
    });

    if (!profileData) {
      throw new NotFoundException(`ProfileData with ID ${id} not found`);
    }

    return profileData;
  }

  async update(id: string, userId: string, dto: UpdateProfileDataDto) {
    await this.findOne(id, userId); // Ensures existence and ownership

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

  async remove(id: string, userId: string) {
    await this.findOne(id, userId); // Ensures existence and ownership

    return this.prisma.profileData.delete({
      where: { id },
    });
  }
}
