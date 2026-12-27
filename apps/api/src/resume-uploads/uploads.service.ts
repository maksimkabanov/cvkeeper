import {
  BadRequestException,
  ConflictException,
  HttpStatus,
  Injectable,
  NotFoundException,
  PayloadTooLargeException,
  ServiceUnavailableException,
  UnprocessableEntityException,
} from '@nestjs/common';
import type { Account } from '@repo/common-auth';
import { lockManaged, managedBy } from '../access/membership';
import { EmployeesService } from '../companies/employees.service';
import { Entitlements } from '../entitlements/entitlements.service';
import { JobStatus, JobType, Prisma } from '../generated/client';
import { makeRoom } from '../jobs/job-files';
import { OVER } from '../jobs/job-queue';
import { PrismaService } from '../prisma.service';
import { ProfileDataService } from '../profile-data/profile-data.service';
import type {
  ImportedResumeDto,
  ResumeFileProblemDto,
} from '../resume-import/dto/resume-import.dto';
import {
  ParseQueue,
  RESULT_KEPT_MS,
  UPLOAD_TRANSACTION,
} from '../resume-import/parse-queue';
import { ParseWorker } from '../resume-import/parse-worker';
import {
  ResumeExtractor,
  type ParseProblem,
} from '../resume-import/resume-extractor';
import {
  FILE_NAME_MAX,
  RESUME_FILE_MAX_BYTES,
} from '../resume-import/resume-import.service';
import { kindOf, problemOfKind } from '../resume-import/resume-file';
import { storableText } from '../storable-text';
import { UsersService } from '../users/users.service';
import { documentOf } from './json-file';
import {
  ConfirmedUploadDto,
  ConfirmUploadDto,
  UploadDto,
  UploadListDto,
} from './uploads.dto';

const MB = 1024 * 1024;

/** A larger one could not be sent back to be saved (`REQUEST_BODY_LIMIT`). */
export const JSON_FILE_MAX_BYTES = MB - 50 * 1024;

/** Files of a company that wait to be read or decided on. */
export const COMPANY_UPLOADS_MAX = 200;

/** What they and the texts read from them may take in the database. */
export const COMPANY_UPLOADS_MAX_BYTES = 100 * MB;

/**
 * The same of all companies together, as making one costs only an email. Only
 * for the disk: files for the model alone cannot reach it (`COMPANY_SERVICE_READS`).
 */
export const ALL_UPLOADS_MAX_BYTES = 2 * 1024 * MB;

/** Of a text shown in the list. */
const SHOWN_LENGTH = 200;

type Room = { files: number; bytes: number; all: number };

type UploadRow = {
  id: string;
  status: JobStatus;
  fileName: string;
  problem: string | null;
  createdAt: Date;
  finishedAt: Date | null;
  name: string | null;
  email: string | null;
  label: string | null;
};

const notFound = (id: string) =>
  new NotFoundException(`Upload with ID ${id} not found`);

const conflict = (code: string, message: string) =>
  new ConflictException({ statusCode: HttpStatus.CONFLICT, message, code });

/**
 * The resume files a company has uploaded: a list all its managers work on
 * together. There is no record of a batch: each file goes its own way, so one
 * that cannot be read holds nothing up, and the list is there on every device
 * until each file became a profile or was left out.
 */
@Injectable()
export class UploadsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly users: UsersService,
    private readonly entitlements: Entitlements,
    private readonly employees: EmployeesService,
    private readonly profiles: ProfileDataService,
    private readonly extractor: ResumeExtractor,
    private readonly queue: ParseQueue,
    private readonly worker: ParseWorker,
  ) {}

  async list(account: Account): Promise<UploadListDto> {
    const organizationId = await managedBy(this.prisma, account.userId);
    const [{ limit, remaining }, refusal, rows] = await Promise.all([
      this.entitlements.allowance(account, 'parses'),
      this.entitlements.refusalOf(account, ['parses', 'parseAttempts']),
      this.rows(organizationId),
    ]);
    const waiting = rows.filter(({ finishedAt }) => finishedAt === null);
    const last = waiting.at(-1);
    return {
      readsPdf: this.extractor.enabled,
      maxPdfBytes: RESUME_FILE_MAX_BYTES,
      maxJsonBytes: JSON_FILE_MAX_BYTES,
      maxFiles: COMPANY_UPLOADS_MAX,
      limit,
      remaining,
      ...(refusal && { refusal }),
      ...(last && {
        secondsLeft: await this.queue.secondsLeft(
          organizationId,
          waiting.length,
          last,
        ),
      }),
      items: rows.map(toDto),
    };
  }

  /** Only what the list shows leaves the documents. */
  private rows(organizationId: string): Promise<UploadRow[]> {
    const basic = (field: string) =>
      Prisma.sql`left("result" #>> ${`{basics,${field}}`}::text[], ${SHOWN_LENGTH}::int)`;
    return this.prisma.$queryRaw<UploadRow[]>`
      SELECT "id", "status"::text AS "status", "fileName", "problem",
        "createdAt", "finishedAt",
        ${basic('name')} AS "name",
        ${basic('email')} AS "email",
        ${basic('label')} AS "label"
      FROM "Job"
      WHERE "organizationId" = ${organizationId} AND "type" = 'PARSE'
      ORDER BY "createdAt", "id"`;
  }

  /** Takes one file: a PDF or DOCX into the queue, JSON as it is. */
  async add(
    account: Account,
    { buffer, originalname }: { buffer: Buffer; originalname: string },
  ): Promise<void> {
    // Before anything is read: only managers may make us work
    await managedBy(this.prisma, account.userId);
    const fileName = storableText(originalname.slice(0, FILE_NAME_MAX));
    const forModel = kindOf(buffer) !== undefined;
    if (forModel && !this.extractor.enabled) {
      throw new ServiceUnavailableException('Reading files is switched off');
    }
    if (!forModel && buffer.length > JSON_FILE_MAX_BYTES) {
      throw new PayloadTooLargeException();
    }
    const document = forModel ? undefined : documentOf(buffer);
    if (!forModel && !document) throw notAResume(fileName, buffer);

    await makeRoom(this.prisma, null, buffer.length);
    await this.prisma.$transaction(async (tx) => {
      await this.users.lockActive(tx, account.userId);
      const organizationId = await lockManaged(tx, account.userId);
      await this.assertRoom(tx, organizationId, buffer.length);
      if (!document) {
        await this.queue.addForCompany(tx, account, organizationId, {
          fileName,
          file: buffer,
        });
        return;
      }
      const now = new Date();
      await tx.job.create({
        data: {
          createdById: account.userId,
          organizationId,
          type: JobType.PARSE,
          status: JobStatus.DONE,
          fileName,
          result: document as Prisma.InputJsonObject,
          // Paid with nothing, and over: nothing is ever given back
          usePeriodStart: now,
          finishedAt: now,
        },
        select: { id: true },
      });
    }, UPLOAD_TRANSACTION);
    if (forModel) this.worker.wake();
  }

  /** Refuses a file the company, or the disk, has no room for. */
  private async assertRoom(
    tx: Prisma.TransactionClient,
    organizationId: string,
    bytes: number,
  ): Promise<void> {
    // Reads the sizes without the files
    const size = Prisma.sql`COALESCE(pg_column_size("file"), 0)
      + COALESCE(pg_column_size("result"), 0)`;
    const ours = Prisma.sql`FILTER (WHERE "organizationId" = ${organizationId})`;
    const [room] = await tx.$queryRaw<Room[]>`
      SELECT (count(*) ${ours})::int AS "files",
        COALESCE(sum(${size}) ${ours}, 0)::float8 AS "bytes",
        COALESCE(sum(${size}), 0)::float8 AS "all"
      FROM "Job" WHERE "organizationId" IS NOT NULL`;
    if (
      room.files >= COMPANY_UPLOADS_MAX ||
      room.bytes + bytes > COMPANY_UPLOADS_MAX_BYTES
    ) {
      throw conflict(
        'UPLOADS_FULL',
        'Decide on the uploaded files first: they take all the room',
      );
    }
    if (room.all + bytes > ALL_UPLOADS_MAX_BYTES) {
      throw new ServiceUnavailableException('No room for files');
    }
  }

  /** The document of an upload that is read. */
  async draft(userId: string, id: string): Promise<ImportedResumeDto> {
    const organizationId = await managedBy(this.prisma, userId);
    const job = await this.prisma.job.findFirst({
      where: { ...this.read(organizationId), id },
      select: { fileName: true, result: true },
    });
    if (!job) throw notFound(id);
    return {
      fileName: job.fileName,
      content: job.result as Record<string, unknown>,
    };
  }

  private read(organizationId: string) {
    return { organizationId, type: JobType.PARSE, status: JobStatus.DONE };
  }

  /**
   * Leaves a file out. One that waits gives its reading back; one that is being
   * read is over in a moment (409).
   */
  async remove(userId: string, id: string): Promise<void> {
    const organizationId = await managedBy(this.prisma, userId);
    await this.queue.cancel(organizationId, id);
    const { count } = await this.prisma.job.deleteMany({
      where: { id, organizationId, type: JobType.PARSE, status: { in: OVER } },
    });
    if (count > 0) return;
    if (await this.prisma.job.count({ where: { id, organizationId } })) {
      throw conflict('BEING_READ', 'The file is being read');
    }
    throw notFound(id);
  }

  /**
   * Makes a profile of an upload, or puts it into one, and forgets the upload.
   * All of it or nothing: two managers cannot make two profiles of one file,
   * and a refusal leaves no employee without a profile.
   */
  async confirm(
    account: Account,
    id: string,
    { title, content, visibility, ...choice }: ConfirmUploadDto,
  ): Promise<ConfirmedUploadDto> {
    const { newEmployee, replaces } = choice;
    if ((choice.employeeId === undefined) === (newEmployee === undefined)) {
      throw new BadRequestException(
        'Exactly one of employeeId and newEmployee is needed',
      );
    }
    if (replaces && (newEmployee || visibility)) {
      throw new BadRequestException(
        'A replaced profile is of a known employee and keeps its visibility',
      );
    }
    const { userId } = account;
    return this.prisma.$transaction(async (tx) => {
      await this.users.lockActive(tx, userId);
      const organizationId = await lockManaged(tx, userId);
      const { count } = await tx.job.deleteMany({
        where: { ...this.read(organizationId), id },
      });
      if (count === 0) throw notFound(id);
      const employeeId =
        choice.employeeId ??
        (await this.employees.add(tx, organizationId, newEmployee!)).id;
      if (replaces) {
        const profile = { ...replaces, employeeId };
        await this.profiles.replaceContent(tx, userId, profile, content);
        return { profileId: replaces.id, employeeId };
      }
      const profile = await this.profiles.createIn(tx, account, {
        title,
        content,
        visibility,
        employeeId,
      });
      return { profileId: profile.id, employeeId };
    });
  }
}

function toDto(row: UploadRow): UploadDto {
  const { id, status, fileName, problem, createdAt, finishedAt } = row;
  return {
    id,
    status,
    fileName,
    createdAt,
    ...(problem !== null && { problem: problem as ParseProblem }),
    ...(finishedAt && {
      keptUntil: new Date(finishedAt.getTime() + RESULT_KEPT_MS),
    }),
    ...(row.name && { name: row.name }),
    ...(row.email && { email: row.email }),
    ...(row.label && { label: row.label }),
  };
}

function notAResume(fileName: string, file: Buffer) {
  const body: ResumeFileProblemDto = {
    statusCode: HttpStatus.UNPROCESSABLE_ENTITY,
    message: 'The file is neither a PDF nor a DOCX or JSON document',
    code: /\.json$/i.test(fileName) ? 'NOT_A_RESUME' : problemOfKind(file),
  };
  return new UnprocessableEntityException(body);
}
