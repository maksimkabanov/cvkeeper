import { CONSTANTS } from "./constants";
import { defaultLocale } from "@repo/i18n";
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export const getWorkspacePath = (locale: string, path: string = "") => {
  return `/${locale}/${CONSTANTS.WORKPLACE_URL}${path}`;
};

export const getRootPath = (locale: string) => {
  return `/${locale}`;
};

export function getLocalizedHref(path: string, locale: string) {
  return `/${locale}${path.startsWith("/") ? path : `/${path}`}`;
}
