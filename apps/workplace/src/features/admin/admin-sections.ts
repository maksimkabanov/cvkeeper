import { type ComponentType, lazy } from "react";
import {
  Building2,
  ChartNoAxesColumn,
  CreditCard,
  Gift,
  type LucideIcon,
  MessageSquareText,
  Users,
} from "lucide-react";
import { loadPage } from "../lazy-pages/load-page";
import type { WaitingSection } from "./waiting";

type AdminSection = {
  /** Its address under `/admin`. */
  path: string;
  title: string;
  icon: LucideIcon;
  /** Set when something may wait there for an answer: the menu shows how much. */
  waiting?: WaitingSection;
  Page: ComponentType;
};

/** Each page is a chunk of its own, loaded when it is opened. */
const page = (load: () => Promise<{ default: ComponentType }>) => lazy(() => loadPage(load));

/** The admin pages in the order of the menu. `/admin` opens the first. */
export const ADMIN_SECTIONS: AdminSection[] = [
  {
    path: "steps",
    title: "admin.steps.title",
    icon: ChartNoAxesColumn,
    Page: page(() => import("../../pages/admin-steps")),
  },
  { path: "users", title: "admin.users.title", icon: Users, Page: page(() => import("../../pages/admin-users")) },
  {
    path: "business-requests",
    title: "admin.businessRequests.title",
    icon: Building2,
    waiting: "business-requests",
    Page: page(() => import("../../pages/admin-business-requests")),
  },
  {
    path: "plan-requests",
    title: "admin.planRequests.title",
    icon: CreditCard,
    waiting: "plan-requests",
    Page: page(() => import("../../pages/admin-plan-requests")),
  },
  {
    path: "feedback",
    title: "admin.feedback.title",
    icon: MessageSquareText,
    waiting: "feedback",
    Page: page(() => import("../../pages/admin-feedback")),
  },
  {
    path: "plan-invitations",
    title: "admin.invitations.title",
    icon: Gift,
    Page: page(() => import("../../pages/admin-plan-invitations")),
  },
];
