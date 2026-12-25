import { useCallback, useEffect, useRef, useState } from "react";
import { OffersService } from "@repo/api-client";
import { statusOf } from "../../profile-data/api";
import { useProfileT } from "../../profile-data/i18n";
import { offerProblemOf, type Offer } from "./offers";

/** Sends a change, which answers with the whole offer. Resolves to why it was refused; undefined when it is saved. */
export type ChangeOffer = (request: () => Promise<Offer>) => Promise<string | undefined>;

/** An offer and its changes, sent one after another: an older answer must not replace a newer one. */
export function useOffer(id: string) {
  const { tr } = useProfileT();
  const [offer, setOffer] = useState<Offer>();
  const [failed, setFailed] = useState<"missing" | "failed">();
  const [busy, setBusy] = useState(false);
  const last = useRef<Promise<unknown>>(Promise.resolve());

  const load = useCallback(() => {
    let current = true;
    setFailed(undefined);
    OffersService.offersControllerFindOne(id).then(
      (loaded) => current && setOffer(loaded),
      (error: unknown) => current && setFailed(statusOf(error) === 404 ? "missing" : "failed"),
    );
    return () => {
      current = false;
    };
  }, [id]);
  useEffect(load, [load]);

  const change: ChangeOffer = (request) => {
    const send = async () => {
      setBusy(true);
      try {
        setOffer(await request());
        return undefined;
      } catch (error) {
        const { key, values } = offerProblemOf(error);
        return tr(key, values);
      } finally {
        setBusy(false);
      }
    };
    const sent = last.current.then(send);
    last.current = sent;
    return sent;
  };

  return { offer, failed, retry: () => void load(), busy, change };
}
