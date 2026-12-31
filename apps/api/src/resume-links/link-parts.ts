import { randomBytes } from 'node:crypto';
import {
  BadRequestException,
  ServiceUnavailableException,
} from '@nestjs/common';
import type { Prisma } from '../generated/client';
import { RendererClient, RendererRefusal } from '../prints/renderer-client';
import type {
  ResumeLookDto,
  ResumeSettingsDto,
} from '../resume-settings/resume-settings.dto';

/** 128 random bits: the address is the only key to a page open to anyone. */
export const newCode = () => randomBytes(16).toString('base64url');

/** What `newCode` makes. */
export const CODE = /^[\w-]{22}$/;

/** `<handle>~<name>`: a named link in the place of a code in the routes for readers. */
const NAMED = /^([a-z0-9-]+)~([a-z0-9-]+)$/;

/** Which link readers ask for; undefined when there can be none. */
export function linkAt(
  key: string,
): Prisma.ResumeLinkWhereUniqueInput | undefined {
  if (CODE.test(key)) return { code: key };
  const [, handleName, name] = NAMED.exec(key.toLowerCase()) ?? [];
  return handleName && name
    ? { handleName_name: { handleName, name } }
    : undefined;
}

/** The validated settings as plain JSON with only the given fields. */
export const settingsToJson = (settings: ResumeSettingsDto = {}) =>
  JSON.parse(JSON.stringify(settings)) as Prisma.InputJsonObject;

/** What `lookOf` reads. */
export const LOOK = {
  followsProfile: true,
  templateId: true,
  settings: true,
} satisfies Prisma.ResumeLinkSelect;

/** The look readers get: that of the profile as it was saved, or the link's own. */
export function lookOf(
  link: Prisma.ResumeLinkGetPayload<{ select: typeof LOOK }>,
  profile: { look: Prisma.JsonValue },
): ResumeLookDto {
  if (link.followsProfile && profile.look) {
    return profile.look as unknown as ResumeLookDto;
  }
  const { templateId, settings } = link;
  return { templateId, settings: settings as ResumeSettingsDto };
}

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
