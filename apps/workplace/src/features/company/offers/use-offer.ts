import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { OffersService } from "@repo/api-client";
import { statusOf } from "../../profile-data/api";
import { useProfileT } from "../../profile-data/i18n";
import { putQueryData } from "../../queries/query-changes";
import { offerProblemOf, type Offer } from "./offers";

/** Sends a change, which answers with the whole offer. Resolves to why it was refused; undefined when it is saved. */
export type ChangeOffer = (request: () => Promise<Offer>) => Promise<string | undefined>;

/** An offer and its changes, sent one after another: an older answer must not replace a newer one. */
export function useOffer(id: string) {
  const { tr } = useProfileT();
  const client = useQueryClient();
  const queryKey = ["company", "offer", id];
  const { data: offer, error, refetch } = useQuery({
    queryKey,
    queryFn: (): Promise<Offer> => OffersService.offersControllerFindOne(id),
    // Its forms start with what is there: never with an offer of an earlier visit
    gcTime: 0,
  });
  const { mutateAsync, isPending: busy } = useMutation({
    mutationFn: (request: () => Promise<Offer>) => request(),
    scope: { id: `offer ${id}` },
    onSuccess: (changed) => putQueryData(client, queryKey, changed),
  });

  const change: ChangeOffer = async (request) => {
    try {
      await mutateAsync(request);
      return undefined;
    } catch (refusal) {
      const { key, values } = offerProblemOf(refusal);
      return tr(key, values);
    }
  };

  const failed = error ? (statusOf(error) === 404 ? "missing" : "failed") : undefined;
  return { offer, failed, retry: () => void refetch(), busy, change };
}
