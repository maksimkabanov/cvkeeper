import { useCallback, useMemo, useState, type ReactNode } from "react";
import { Modal } from "../../windows/windows";
import { useProfileT } from "../../profile-data/i18n";
import type { PlanSource } from "../model/offer";
import { OfferContext } from "../offer-context";
import { PlanOffers } from "./plan-offers";

/** Above the dialogs a limit may be reached in, such as the one that prints. */
const Z_INDEX = 300;

/** Holds the window with the paid plans, which any page opens with `usePlanOffer`. */
export function PlanOfferProvider({ children }: { children: ReactNode }) {
  const { tr } = useProfileT();
  const [opened, setOpened] = useState(false);
  const [asked, setAsked] = useState(0);
  /** Stays while the window closes, so its text does not change on the way. */
  const [offer, setOffer] = useState<{ source: PlanSource; reason?: string }>({
    source: "ACCOUNT",
  });

  const offerPlans = useCallback((source: PlanSource, reason?: string) => {
    setOffer({ source, reason });
    setOpened(true);
  }, []);
  const context = useMemo(() => ({ offerPlans, asked }), [offerPlans, asked]);

  return (
    <OfferContext.Provider value={context}>
      {children}
      <Modal
        opened={opened}
        onClose={() => setOpened(false)}
        title={tr(offer.reason ? "plans.limitTitle" : "plans.title")}
        size="lg"
        zIndex={Z_INDEX}
        closeButtonProps={{ "aria-label": tr("plans.close") }}
      >
        <PlanOffers source={offer.source} reason={offer.reason} onAsked={() => setAsked((count) => count + 1)} />
      </Modal>
    </OfferContext.Provider>
  );
}
