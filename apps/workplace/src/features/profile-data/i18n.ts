import { useCallback } from "react";
import { useTranslation } from "@repo/i18n";
import type { ResumeIssue } from "./model/validate";

/** Replaces `{name}` placeholders. */
export function format(
  text: string,
  values: Record<string, string | number>,
): string {
  return text.replace(/\{(\w+)\}/g, (match, name: string) =>
    name in values ? String(values[name]) : match,
  );
}

/** `t` of `@repo/i18n` plus placeholders and a lookup chain of keys. */
export function useProfileT() {
  const { t, locale } = useTranslation();

  /** The first key that has a translation; the last key's fallback otherwise. */
  const tr = useCallback(
    (
      keys: string | string[],
      values?: Record<string, string | number>,
      fallback?: string,
    ) => {
      const list = Array.isArray(keys) ? keys : [keys];
      let text: string | undefined;
      for (const key of list) {
        const value = t(key, "\u0000");
        if (value !== "\u0000") {
          text = value;
          break;
        }
      }
      text ??= fallback ?? list[list.length - 1];
      return values ? format(text, values) : text;
    },
    [t],
  );

  const issueText = useCallback(
    (issue: ResumeIssue) =>
      tr(`profileEditor.issues.${issue.code}`, { limit: issue.limit ?? "" }),
    [tr],
  );

  return { tr, issueText, locale };
}
