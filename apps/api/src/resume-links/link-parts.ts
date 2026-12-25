import { randomBytes } from 'node:crypto';
import {
  BadRequestException,
  ServiceUnavailableException,
} from '@nestjs/common';
import type { Prisma } from '../generated/client';
import { RendererClient, RendererRefusal } from '../prints/renderer-client';
import type { ResumeSettingsDto } from '../resume-settings/resume-settings.dto';

/** 128 random bits: the address is the only key to a page open to anyone. */
export const newCode = () => randomBytes(16).toString('base64url');

/** What `newCode` makes. */
export const CODE = /^[\w-]{22}$/;

/** The validated settings as plain JSON with only the given fields. */
export const settingsToJson = (settings: ResumeSettingsDto = {}) =>
  JSON.parse(JSON.stringify(settings)) as Prisma.InputJsonObject;

/**
 * Refuses a template the renderer does not know: the link would be sent out
 * and never open.
 */
export async function assertTemplate(
  renderer: RendererClient,
  templateId: string,
): Promise<void> {
  try {
    await renderer.sharedPage({ templateId, settings: {}, data: {} });
  } catch (error) {
    if (error instanceof RendererRefusal) {
      throw error.final
        ? new BadRequestException(`There is no template ${templateId}`)
        : new ServiceUnavailableException('Templates cannot be checked now', {
            cause: error,
          });
    }
    throw error;
  }
}
