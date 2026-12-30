import { AuthGuard, useAuth } from "./components/auth-guard";
import { WorkplaceShell } from "./components/workplace-shell";
import { CompanyProvider } from "./features/company/company-provider";
import { SaveFileProvider } from "./features/downloads/components/save-file-provider";
import { NameLimitProvider } from "./features/name-limit/name-limit-provider";
import { NewPlanProvider } from "./features/plans/components/new-plan-provider";
import { PlanOfferProvider } from "./features/plans/components/plan-offer-provider";
import { QueryProvider } from "./features/queries/query-provider";
import { ResumeLinksProvider } from "./features/resume-links/components/resume-links-provider";
import { PrintsProvider } from "./features/resumes/components/prints-provider";
import { WorkplaceRoutes } from "./routes";

/** A component, as only what is inside the guard knows who is signed in. */
function Pages() {
  return <WorkplaceRoutes isAdmin={useAuth().isAdmin} shell={<WorkplaceShell />} />;
}

/** The providers stay when the interface changes to that of the admin and back: a PDF being made goes on. */
function App() {
  return (
    <AuthGuard>
      <QueryProvider>
        <CompanyProvider>
          <PlanOfferProvider>
            <NameLimitProvider>
              <SaveFileProvider>
                <PrintsProvider>
                  <ResumeLinksProvider>
                    <NewPlanProvider>
                      <Pages />
                    </NewPlanProvider>
                  </ResumeLinksProvider>
                </PrintsProvider>
              </SaveFileProvider>
            </NameLimitProvider>
          </PlanOfferProvider>
        </CompanyProvider>
      </QueryProvider>
    </AuthGuard>
  );
}

export default App;
