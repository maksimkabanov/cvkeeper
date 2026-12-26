import { Building2, ChartNoAxesColumn, CreditCard, Gift, MessageSquareText, Users } from "lucide-react";
import AdminBusinessRequestsPage from "../../pages/admin-business-requests";
import AdminFeedbackPage from "../../pages/admin-feedback";
import AdminPlanInvitationsPage from "../../pages/admin-plan-invitations";
import AdminPlanRequestsPage from "../../pages/admin-plan-requests";
import AdminStepsPage from "../../pages/admin-steps";
import AdminUsersPage from "../../pages/admin-users";

/** The admin pages: their addresses under `/admin`, and how the page `/admin` lists them. */
export const ADMIN_SECTIONS = [
  { path: "steps", title: "admin.steps.title", icon: ChartNoAxesColumn, Page: AdminStepsPage },
  { path: "users", title: "admin.users.title", icon: Users, Page: AdminUsersPage },
  { path: "plan-invitations", title: "admin.invitations.title", icon: Gift, Page: AdminPlanInvitationsPage },
  { path: "plan-requests", title: "admin.planRequests.title", icon: CreditCard, Page: AdminPlanRequestsPage },
  { path: "business-requests", title: "admin.businessRequests.title", icon: Building2, Page: AdminBusinessRequestsPage },
  { path: "feedback", title: "admin.feedback.title", icon: MessageSquareText, Page: AdminFeedbackPage },
];
