import { CONSTANTS } from "./constants";
import { defaultLocale } from "@repo/i18n";
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export const getWorkspacePath = (locale: string, path: string = "") => {
  if (locale === defaultLocale) {
    return `/${CONSTANTS.WORKPLACE_URL}${path}`;
  }
  return `/${locale}/${CONSTANTS.WORKPLACE_URL}${path}`;
};

export const getRootPath = (locale: string) => {
  return locale === defaultLocale ? "/" : `/${locale}`;
};
