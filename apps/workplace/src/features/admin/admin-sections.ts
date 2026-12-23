import { CreditCard, MessageSquareText, Users } from "lucide-react";
import AdminFeedbackPage from "../../pages/admin-feedback";
import AdminPlanRequestsPage from "../../pages/admin-plan-requests";
import AdminUsersPage from "../../pages/admin-users";

/** The admin pages: their addresses under `/admin`, and how the page `/admin` lists them. */
export const ADMIN_SECTIONS = [
  { path: "users", title: "admin.users.title", icon: Users, Page: AdminUsersPage },
  { path: "plan-requests", title: "admin.planRequests.title", icon: CreditCard, Page: AdminPlanRequestsPage },
  { path: "feedback", title: "admin.feedback.title", icon: MessageSquareText, Page: AdminFeedbackPage },
];
