import { Columns3, CopyPlus, Eye, FileDown, Handshake, Palette, Replace, Sparkles, UserPlus } from "lucide-react";
import type { ChoiceAction } from "../model/choice";

export const CHOICE_ICONS = {
  replace: Replace,
  pdfs: FileDown,
  sideBySide: Columns3,
  look: Palette,
  tailor: Sparkles,
  sharing: Eye,
  copies: CopyPlus,
  employees: UserPlus,
  offer: Handshake,
} as const satisfies Record<ChoiceAction, unknown>;
