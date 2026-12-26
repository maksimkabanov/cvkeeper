import { useAuth } from "./components/auth-guard";
import { WorkplaceShell } from "./components/workplace-shell";
import { SaveFileProvider } from "./features/downloads/components/save-file-provider";
import { NameLimitProvider } from "./features/name-limit/name-limit-provider";
import { NewPlanProvider } from "./features/plans/components/new-plan-provider";
import { PlanOfferProvider } from "./features/plans/components/plan-offer-provider";
import { ResumeLinksProvider } from "./features/resume-links/components/resume-links-provider";
import { PrintsProvider } from "./features/resumes/components/prints-provider";
import { WorkplaceRoutes } from "./routes";

/** A component, as only what is inside the shell knows who is signed in. */
function Pages() {
  return <WorkplaceRoutes isAdmin={useAuth().isAdmin} />;
}

export function App() {
  return (
    <WorkplaceShell>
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
    </WorkplaceShell>
  );
}

export default App;
