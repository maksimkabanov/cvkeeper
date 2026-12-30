import { useState } from "react";
import { Alert, Button, Stack, Text } from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { Handshake, Plus } from "lucide-react";
import { useNavigate } from "react-router";
import { OffersService } from "@repo/api-client";
import { ListSearch, useListSearch } from "../../lists/list-search";
import { LoadMore } from "../../lists/load-more";
import { SelectionBar } from "../../lists/selection-bar";
import { useProfileT } from "../../profile-data/i18n";
import { Modal } from "../../windows/windows";
import { NewOffer, StateBadge, useFoundOffers } from "../offers/offer-list";
import { offerProblemOf } from "../offers/offers";

/** The bar with those chosen and the way to put them into an offer, always in sight. */
export function ChosenPeople({
  profileDataIds,
  hidden,
  onClear,
}: {
  profileDataIds: string[];
  /** How many of them the last search did not find. */
  hidden: number;
  onClear: () => void;
}) {
  const { tr } = useProfileT();
  const [opened, setOpened] = useState(false);
  const count = profileDataIds.length;
  return (
    <>
      <ToOffer opened={opened} onClose={() => setOpened(false)} profileDataIds={profileDataIds} />
      <SelectionBar
        count={count}
        hidden={hidden}
        onClear={onClear}
        actions={[
          {
            key: "offer",
            label: tr("company.search.toOffer"),
            icon: <Handshake size={16} />,
            fits: count,
            onStart: () => setOpened(true),
          },
        ]}
      />
    </>
  );
}

/** The window that asks which offer the profiles go into. */
export function ToOffer({
  opened,
  onClose,
  profileDataIds,
}: {
  opened: boolean;
  onClose: () => void;
  profileDataIds: string[];
}) {
  const { tr } = useProfileT();
  return (
    <Modal opened={opened} onClose={onClose} title={tr("company.search.whichOffer")}>
      <OfferChoice profileDataIds={profileDataIds} />
    </Modal>
  );
}

/** Puts the people into an offer of the company, or into a new one, and opens it. */
function OfferChoice({ profileDataIds }: { profileDataIds: string[] }) {
  const { tr } = useProfileT();
  const navigate = useNavigate();
  const search = useListSearch();
  const { items, hasMore, loading, failed, loadMore, reload } = useFoundOffers(search.query);
  const [creating, setCreating] = useState(false);
  /** The offer the people are going into. */
  const [target, setTarget] = useState<string>();
  const [problem, setProblem] = useState<string>();

  /** Resolves to why the people were refused. */
  const add = async (id: string) => {
    try {
      await OffersService.offersControllerAddPeople(id, { profileDataIds });
    } catch (error) {
      const { key, values } = offerProblemOf(error);
      return tr(key, values);
    }
  };

  const addTo = async (id: string) => {
    if (target) return;
    setTarget(id);
    setProblem(undefined);
    const refused = await add(id);
    setTarget(undefined);
    if (refused) setProblem(refused);
    else navigate(`/offers/${id}`);
  };

  if (creating) {
    return (
      <NewOffer
        onCancel={() => setCreating(false)}
        onCreated={async (id) => {
          const refused = await add(id);
          // The offer is there: another try would make a second one
          if (refused) notifications.show({ color: "yellow", message: refused });
          navigate(`/offers/${id}`);
        }}
      />
    );
  }
  return (
    <Stack gap="md">
      <Button variant="light" leftSection={<Plus size={16} />} onClick={() => setCreating(true)} disabled={!!target}>
        {tr("company.offers.add")}
      </Button>
      {problem && <Alert color="yellow" role="alert">{problem}</Alert>}
      <ListSearch label={tr("company.offers.search")} search={search} list={{ items, hasMore }} />
      {items?.length === 0 && (
        <Text size="sm" c="dimmed" role="status">
          {tr(search.query ? "company.offers.nothing" : "company.search.offerEmpty")}
        </Text>
      )}
      <div className="max-h-[45dvh] overflow-y-auto">
        <ul className="divide-y divide-border">
          {items?.map((offer) => (
            <li key={offer.id}>
              <button
                type="button"
                aria-busy={target === offer.id}
                onClick={() => void addTo(offer.id)}
                className="flex w-full cursor-pointer items-center justify-between gap-3 rounded-md px-2 py-3 text-left transition-colors hover:bg-muted aria-busy:opacity-50"
              >
                <span className="min-w-0">
                  <Text span fw={600} display="block" className="wrap-anywhere">
                    {offer.title}
                  </Text>
                  <Text span size="sm" c="dimmed" className="wrap-anywhere">
                    {[offer.clientName, tr("company.offers.peopleCount", { count: offer.peopleCount })]
                      .filter(Boolean)
                      .join(" · ")}
                  </Text>
                </span>
                <StateBadge offer={offer} />
              </button>
            </li>
          ))}
        </ul>
        <LoadMore
          hasMore={hasMore || !items}
          loading={loading}
          failed={failed}
          onLoadMore={items ? loadMore : reload}
        />
      </div>
    </Stack>
  );
}
