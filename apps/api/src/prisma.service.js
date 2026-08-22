var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var PrismaService_1;
import { Injectable, Logger, } from '@nestjs/common';
import { PrismaClient } from './generated/client';
import { PrismaPg } from '@prisma/adapter-pg';
import { Pool } from 'pg';
let PrismaService = PrismaService_1 = class PrismaService extends PrismaClient {
    logger = new Logger(PrismaService_1.name);
    constructor() {
        // 1. Берем строку подключения из env или ставим безопасный fallback для CI/Swagger/Build
        const connectionString = process.env.DATABASE_URL || 'postgresql://noop:noop@localhost:5432/noop';
        // 2. Инициализируем пул соединений node-postgres и адаптер Prisma 7
        const pool = new Pool({ connectionString });
        const adapter = new PrismaPg(pool);
        // 3. Передаем адаптер в конструктор родительского класса PrismaClient
        super({ adapter });
    }
    async onModuleInit() {
        // Подключаемся только при реальном наличии DATABASE_URL
        if (process.env.DATABASE_URL) {
            try {
                await this.$connect();
                this.logger.log('Prisma connected to Database successfully');
            }
            catch (error) {
                this.logger.error('Failed to connect to Database', error);
            }
        }
        else {
            this.logger.warn('DATABASE_URL is missing. Skipping Prisma connection (Build/Swagger mode).');
        }
    }
    async onModuleDestroy() {
        if (process.env.DATABASE_URL) {
            await this.$disconnect();
        }
    }
};
PrismaService = PrismaService_1 = __decorate([
    Injectable(),
    __metadata("design:paramtypes", [])
], PrismaService);
export { PrismaService };
