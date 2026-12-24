import { useCallback, useEffect, useState } from "react";
import { CompanyResumesService } from "@repo/api-client";
import type { ResumeSettings } from "../resumes/model/settings";

type AnonymousResume = Awaited<
  ReturnType<typeof CompanyResumesService.anonymousResumesControllerAnonymize>
>;
export type ClientName = AnonymousResume["names"][number];

/** An anonymous resume: what stands instead of the name, empty for the initials. */
export type Anonymous = { alias: string };

/** How long it waits for the next letter of the alias. */
const DEBOUNCE_MS = 300;

/**
 * A resume without what names the person, as the api cuts it for readers of a link too. Nothing is asked for while
 * `anonymous` is undefined. `latest` tells that the resume belongs to what is chosen now: print nothing else.
 */
export function useAnonymousResume(
  content: object | undefined,
  anonymous: Anonymous | undefined,
  language: ResumeSettings["language"],
) {
  const [made, setMade] = useState<{ asked: string; resume: AnonymousResume }>();
  const [failed, setFailed] = useState(false);
  /** Grows when the names of the company change, or to try again. */
  const [round, setRound] = useState(0);
  const again = useCallback(() => setRound((current) => current + 1), []);

  const asked =
    content && anonymous
      ? JSON.stringify({ round, data: content, alias: anonymous.alias, language })
      : undefined;

  useEffect(() => {
    setFailed(false);
    if (!asked) return setMade(undefined);
    let current = true;
    const { data, alias, language } = JSON.parse(asked);
    const timer = window.setTimeout(() => {
      CompanyResumesService.anonymousResumesControllerAnonymize({ data, alias, language }).then(
        (resume) => current && setMade({ asked, resume }),
        () => current && setFailed(true),
      );
    }, DEBOUNCE_MS);
    return () => {
      current = false;
      window.clearTimeout(timer);
    };
  }, [asked]);

  return { resume: made?.resume, latest: made !== undefined && made.asked === asked, failed, again };
}
