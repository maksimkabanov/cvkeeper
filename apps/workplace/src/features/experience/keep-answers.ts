import { ExperienceService } from "@repo/api-client";
import { statusOf } from "../profile-data/api";
import { sameJson } from "../profile-data/model/document";
import type { JsonResume } from "../profile-data/model/types";
import { toStore } from "../profile-editor/snapshot";
import type { Answers } from "../tailoring/model/answers";
import { withAnswers } from "./model/answers";

/** Saves of other tabs to give way to before giving up. */
const TRIES = 3;

/**
 * Puts what the person has told under "I have this" into their history, if they have begun one. A version saved meanwhile is
 * never lost: the answers are added to it anew.
 */
export async function keepAnswers(resume: JsonResume, answers: Answers): Promise<"kept" | "nothing" | "failed"> {
  for (let attempt = 0; attempt < TRIES; attempt += 1) {
    try {
      const { content, updatedAt } = await ExperienceService.experienceControllerFind();
      if (!updatedAt) return "nothing";
      const history = content as JsonResume;
      const next = withAnswers(history, resume, answers);
      // Full lists take nothing
      if (!next || sameJson(toStore(next), toStore(history))) return "nothing";
      await ExperienceService.experienceControllerSave({ content: toStore(next), updatedAt });
      return "kept";
    } catch (error) {
      if (statusOf(error) !== 409) return "failed";
    }
  }
  return "failed";
}
