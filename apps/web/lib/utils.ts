import { CONSTANTS } from "@/constants";
import { defaultLocale } from "@/i18n/config";
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export const getWorkspacePath = (locale: string, path: string = "") => {
  if (locale === defaultLocale) {
    return `/${CONSTANTS.WORKSPACE_URL}${path}`;
  }
  return `/${locale}/${CONSTANTS.WORKSPACE_URL}${path}`;
};

export const getRootPath = (locale: string) => {
  return locale === defaultLocale ? "/" : `/${locale}`;
};
