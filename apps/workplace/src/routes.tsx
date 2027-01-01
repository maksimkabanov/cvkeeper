import { lazy, type ReactElement, Suspense } from "react";
import { Navigate, Route, Routes } from "react-router";
import { PageLoader } from "./components/page-loader";
import { EditorRoutes, KnownRole } from "./features/company/company-gate";
import { INVITATION_ROUTE } from "./features/plans/model/invitation";
import { loadPage } from "./features/lazy-pages/load-page";
import { NotFoundPage } from "./pages/not-found";

// Each page is a file of its own, so that the sign-in form does not wait for the editor
const ProfilesPage = lazy(() =>
  loadPage(() => import("./pages/profiles").then((page) => ({ default: page.ProfilesPage }))),
);
const ProfileReplacePage = lazy(() =>
  loadPage(() => import("./pages/profile-replace").then((page) => ({ default: page.ProfileReplacePage }))),
);
const ProfileEditorPage = lazy(() =>
  loadPage(() => import("./pages/profile-editor").then((page) => ({ default: page.ProfileEditorPage }))),
);
const ProfileLetterPage = lazy(() =>
  loadPage(() => import("./pages/profile-letter").then((page) => ({ default: page.ProfileLetterPage }))),
);
const ProfileTailorPage = lazy(() =>
  loadPage(() => import("./pages/profile-tailor").then((page) => ({ default: page.ProfileTailorPage }))),
);
const TailorManyPage = lazy(() =>
  loadPage(() => import("./pages/tailor-many").then((page) => ({ default: page.TailorManyPage }))),
);
const OfferedReviewPage = lazy(() =>
  loadPage(() => import("./pages/offered-review").then((page) => ({ default: page.OfferedReviewPage }))),
);
const ProfileReviewPage = lazy(() =>
  loadPage(() => import("./pages/profile-review").then((page) => ({ default: page.ProfileReviewPage }))),
);
const LinksPage = lazy(() =>
  loadPage(() => import("./pages/links").then((page) => ({ default: page.LinksPage }))),
);
const ExperiencePage = lazy(() =>
  loadPage(() => import("./pages/experience").then((page) => ({ default: page.ExperiencePage }))),
);
const ExperiencePickPage = lazy(() =>
  loadPage(() => import("./pages/experience-pick").then((page) => ({ default: page.ExperiencePickPage }))),
);
const SkillsPage = lazy(() =>
  loadPage(() => import("./pages/skills").then((page) => ({ default: page.SkillsPage }))),
);
const VacanciesPage = lazy(() =>
  loadPage(() => import("./pages/vacancies").then((page) => ({ default: page.VacanciesPage }))),
);
const EmployeesPage = lazy(() =>
  loadPage(() => import("./pages/employees").then((page) => ({ default: page.EmployeesPage }))),
);
const PeopleSearchPage = lazy(() =>
  loadPage(() => import("./pages/people-search").then((page) => ({ default: page.PeopleSearchPage }))),
);
const ComparePeoplePage = lazy(() =>
  loadPage(() => import("./pages/compare-people").then((page) => ({ default: page.ComparePeoplePage }))),
);
const ResumeUploadsPage = lazy(() =>
  loadPage(() => import("./pages/resume-uploads").then((page) => ({ default: page.ResumeUploadsPage }))),
);
const ImportEmployeesPage = lazy(() =>
  loadPage(() => import("./pages/import-employees").then((page) => ({ default: page.ImportEmployeesPage }))),
);
const EmployeesFromProfilesPage = lazy(() =>
  loadPage(() =>
    import("./pages/employees-from-profiles").then((page) => ({ default: page.EmployeesFromProfilesPage })),
  ),
);
const OffersPage = lazy(() =>
  loadPage(() => import("./pages/offers").then((page) => ({ default: page.OffersPage }))),
);
const AccountPage = lazy(() =>
  loadPage(() => import("./pages/account").then((page) => ({ default: page.AccountPage }))),
);
const InvitationPage = lazy(() =>
  loadPage(() => import("./pages/invitation").then((page) => ({ default: page.InvitationPage }))),
);

/** The admin pages with a menu of their own, which only an admin downloads. */
const AdminRoutes = lazy(() => loadPage(() => import("./features/admin/admin-routes")));

/**
 * The pages of the app, inside of `shell` with the menu of the user. The server decides what an admin may see; `isAdmin`
 * only keeps the pages out of sight.
 */
export function WorkplaceRoutes({ isAdmin, shell }: { isAdmin: boolean; shell: ReactElement }) {
  return (
    <Suspense fallback={<PageLoader />}>
      <Routes>
        <Route element={shell}>
          <Route
            path="profiles"
            element={
              <KnownRole>
                <ProfilesPage />
              </KnownRole>
            }
          />
          {/* An employee may propose changes here, when the company lets them: the page itself asks */}
          <Route
            path="profiles/:id"
            element={
              <KnownRole>
                <ProfileEditorPage />
              </KnownRole>
            }
          />
          {/* A new profile an employee offers the company */}
          <Route
            path="profiles/offered/:id"
            element={
              <KnownRole>
                <ProfileEditorPage offered />
              </KnownRole>
            }
          />
          {/* Employees tailor a profile too, when the owner offers it and pays: the page asks */}
          <Route
            path="profiles/:id/tailor"
            element={
              <KnownRole>
                <ProfileTailorPage />
              </KnownRole>
            }
          />
          {/* Their own: employees who tailor have them too */}
          <Route
            path="vacancies"
            element={
              <KnownRole>
                <VacanciesPage />
              </KnownRole>
            }
          />
          <Route element={<EditorRoutes />}>
            <Route path="profiles/offered/:id/review" element={<OfferedReviewPage />} />
            <Route path="profiles/replace" element={<ProfileReplacePage />} />
            <Route path="profiles/tailor" element={<TailorManyPage />} />
            <Route path="profiles/:id/letter" element={<ProfileLetterPage />} />
            <Route path="profiles/:id/review" element={<ProfileReviewPage />} />
            <Route path="links" element={<LinksPage />} />
            <Route path="experience" element={<ExperiencePage />} />
            <Route path="experience/pick" element={<ExperiencePickPage />} />
            <Route path="experience/skills" element={<SkillsPage />} />
            {/* Where the skills were until December 2026 */}
            <Route path="skills" element={<Navigate to="/experience/skills" replace />} />
          </Route>
          <Route path="employees" element={<EmployeesPage />} />
          <Route path="employees/search" element={<PeopleSearchPage />} />
          <Route path="employees/compare" element={<ComparePeoplePage />} />
          <Route path="employees/upload" element={<ResumeUploadsPage />} />
          <Route path="employees/import" element={<ImportEmployeesPage />} />
          <Route path="employees/from-profiles" element={<EmployeesFromProfilesPage />} />
          <Route path="offers" element={<OffersPage />} />
          <Route path="offers/:id" element={<OffersPage />} />
          <Route path="account" element={<AccountPage />} />
          <Route path={INVITATION_ROUTE} element={<InvitationPage />} />
          {/* The app starts with the profiles */}
          <Route index element={<Navigate to="/profiles" replace />} />
          {/* Pages the app had until December 2026 */}
          {["resumes/*", "templates"].map((path) => (
            <Route key={path} path={path} element={<Navigate to="/profiles" replace />} />
          ))}
          {!isAdmin && <Route path="*" element={<NotFoundPage />} />}
        </Route>
        {/* For an admin the chunk tells its pages from unknown addresses, so that no address of its pages is
            named here, in what everyone downloads */}
        {isAdmin && <Route path="*" element={<AdminRoutes shell={shell} />} />}
      </Routes>
    </Suspense>
  );
}
