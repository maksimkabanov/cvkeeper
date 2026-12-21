import { useCallback, useMemo, useState, type ReactNode } from "react";
import { Modal } from "@mantine/core";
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
  const [offering, setOffering] = useState(false);
  /** Stays while the window closes, so its text does not change on the way. */
  const [offer, setOffer] = useState<{ source: PlanSource; reason?: string }>({
    source: "ACCOUNT",
  });

  const offerPlans = useCallback((source: PlanSource, reason?: string) => {
    setOffer({ source, reason });
    setOpened(true);
    setOffering(true);
  }, []);
  const close = () => {
    setOpened(false);
    // Later than the key press that closes it: a dialog under it hears the same Escape
    setTimeout(() => setOffering(false));
  };
  const context = useMemo(() => ({ offerPlans, offering }), [offerPlans, offering]);

  return (
    <OfferContext.Provider value={context}>
      {children}
      <Modal
        opened={opened}
        onClose={close}
        title={tr(offer.reason ? "plans.limitTitle" : "plans.title")}
        size="lg"
        zIndex={Z_INDEX}
        closeButtonProps={{ "aria-label": tr("plans.close") }}
      >
        <PlanOffers source={offer.source} reason={offer.reason} />
      </Modal>
    </OfferContext.Provider>
  );
}
