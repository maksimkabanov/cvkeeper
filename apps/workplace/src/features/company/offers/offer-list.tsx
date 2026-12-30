import { useState } from "react";
import { Alert, Badge, Button, Card, Group, Stack, Text, TextInput, Title } from "@mantine/core";
import { useMutation } from "@tanstack/react-query";
import { useForm, useWatch } from "react-hook-form";
import { Plus } from "lucide-react";
import { Link, useNavigate } from "react-router";
import { CompanyLookService, OffersService } from "@repo/api-client";
import { LoadFailed } from "../../../components/load-failed";
import { PageLoader } from "../../../components/page-loader";
import { useInfiniteList } from "../../lists/infinite-list";
import { ListSearch, useListSearch } from "../../lists/list-search";
import { LoadMore } from "../../lists/load-more";
import { usePageTitle } from "../../page-title/use-page-title";
import { useProfileT } from "../../profile-data/i18n";
import { useTemplateChoice } from "../../resumes/components/use-template-choice";
import { Modal } from "../../windows/windows";
import { offerProblemOf, offerStateOf, type OfferState, type OfferSummary } from "./offers";

const TITLE_MAX_LENGTH = 200;

/** Shades whose text is dark enough to read. */
const LOOKS: Record<OfferState, { variant: "light" | "outline"; color: string }> = {
  draft: { variant: "outline", color: "dark" },
  open: { variant: "light", color: "green" },
  over: { variant: "light", color: "yellow" },
  closed: { variant: "outline", color: "dark" },
  blocked: { variant: "outline", color: "red.9" },
};

export function StateBadge({ offer }: { offer: Pick<OfferSummary, "status" | "expiresAt" | "opens"> }) {
  const { tr } = useProfileT();
  const state = offerStateOf(offer);
  return (
    <Badge {...LOOKS[state]} tt="none" className="shrink-0">
      {tr(`company.offers.state.${state}`)}
    </Badge>
  );
}

/** The offers of the company, the latest change first, found by the words of `query` on the server. */
export const useFoundOffers = (query: string) =>
  useInfiniteList<OfferSummary>(
    ["company", "offers", query],
    (cursor, signal) => OffersService.offersControllerFindPage(undefined, cursor, query || undefined, signal),
    { keepsShown: true },
  );

/** The offers the company made to its clients. */
export function OfferList() {
  const { tr, locale } = useProfileT();
  usePageTitle(tr("company.offers.title"));
  const search = useListSearch();
  const { query } = search;
  const { items, hasMore, loading, failed, loadMore, reload } = useFoundOffers(query);
  const navigate = useNavigate();
  const [opened, setOpened] = useState(false);
  const day = new Intl.DateTimeFormat(locale, { dateStyle: "medium" });
  const addButton = (
    <Button leftSection={<Plus size={16} />} onClick={() => setOpened(true)} className="max-md:w-full">
      {tr("company.offers.add")}
    </Button>
  );

  return (
    <Stack gap="lg" maw={800}>
      <Modal opened={opened} onClose={() => setOpened(false)} title={tr("company.offers.add")}>
        <NewOffer onCancel={() => setOpened(false)} onCreated={(id) => navigate(`/offers/${id}`)} />
      </Modal>
      <Group justify="space-between" align="flex-end" gap="md">
        <Title order={1} size="h2">
          {tr("company.offers.title")}
        </Title>
        {items && (items.length > 0 || query) && addButton}
      </Group>
      <ListSearch label={tr("company.offers.search")} search={search} list={{ items, hasMore }} />
      {!items ? (
        failed ? (
          <LoadFailed title={tr("company.offers.loadFailed")} onRetry={reload} />
        ) : (
          <PageLoader />
        )
      ) : items.length === 0 && query ? (
        <Text c="dimmed" role="status">
          {tr("company.offers.nothing")}
        </Text>
      ) : items.length === 0 ? (
        <Card withBorder radius="lg" padding="xl">
          <Stack align="center" gap="md">
            <Text ta="center" maw={440}>
              {tr("company.offers.empty")}
            </Text>
            {addButton}
          </Stack>
        </Card>
      ) : (
        <>
          <Card withBorder radius="lg" padding={0} component="ul" className="divide-y divide-border">
            {items.map((offer) => (
              <li key={offer.id}>
                <Link
                  to={`/offers/${offer.id}`}
                  className="flex items-center justify-between gap-3 rounded-md px-4 py-3 transition-colors hover:bg-muted"
                >
                  <div className="min-w-0">
                    <Text fw={600} className="wrap-anywhere">
                      {offer.title}
                    </Text>
                    <Text size="sm" c="dimmed" className="wrap-anywhere">
                      {[
                        offer.clientName,
                        tr("company.offers.peopleCount", { count: offer.peopleCount }),
                        tr("company.offers.until", { date: day.format(new Date(offer.expiresAt)) }),
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </Text>
                  </div>
                  <StateBadge offer={offer} />
                </Link>
              </li>
            ))}
          </Card>
          <LoadMore hasMore={hasMore} loading={loading} failed={failed} onLoadMore={loadMore} />
        </>
      )}
    </Stack>
  );
}

type NewOfferFields = Record<"offer-title" | "offer-client", string>;

/** Asks only for the name; the rest is on the page of the offer. It looks as the user printed last. */
export function NewOffer({ onCancel, onCreated }: { onCancel: () => void; onCreated: (id: string) => unknown }) {
  const { tr } = useProfileT();
  const { chosen, failed, retry } = useTemplateChoice();
  const { register, handleSubmit, control } = useForm<NewOfferFields>({
    defaultValues: { "offer-title": "", "offer-client": "" },
  });
  const title = useWatch({ control, name: "offer-title" });

  const { mutate: create, isPending: busy, error } = useMutation({
    mutationFn: async ({ own, fields }: { own: NonNullable<typeof chosen>["request"]; fields: NewOfferFields }) => {
      const { look } = await CompanyLookService.companyLookControllerFind();
      return OffersService.offersControllerCreate({
        ...(look ?? own),
        title: fields["offer-title"].trim(),
        clientName: fields["offer-client"].trim(),
      });
    },
    onSuccess: ({ id }) => onCreated(id),
  });
  const problem = error && offerProblemOf(error);

  const submit = handleSubmit((fields) => {
    if (chosen && !busy) create({ own: chosen.request, fields });
  });

  return (
    <form onSubmit={(event) => void submit(event)}>
      <Stack gap="sm">
        <TextInput
          data-autofocus
          label={tr("company.offers.fields.title")}
          description={tr("company.offers.fields.titleHint")}
          autoComplete="off"
          maxLength={TITLE_MAX_LENGTH}
          readOnly={busy}
          {...register("offer-title")}
        />
        <TextInput
          label={tr("company.offers.fields.client")}
          description={tr("company.offers.fields.clientHint")}
          autoComplete="off"
          maxLength={TITLE_MAX_LENGTH}
          readOnly={busy}
          {...register("offer-client")}
        />
        {problem && <Alert color="yellow" role="alert">{tr(problem.key, problem.values)}</Alert>}
        {failed && (
          <Alert color="red" title={tr("templates.loadFailed")}>
            <Button size="xs" variant="light" color="red" onClick={retry}>
              {tr("templates.retry")}
            </Button>
          </Alert>
        )}
      </Stack>
      <Group justify="flex-end" mt="md" gap="xs">
        <Button variant="default" onClick={onCancel} disabled={busy}>
          {tr("company.cancel")}
        </Button>
        <Button type="submit" loading={busy} disabled={!title.trim() || !chosen}>
          {tr("company.offers.create")}
        </Button>
      </Group>
    </form>
  );
}
