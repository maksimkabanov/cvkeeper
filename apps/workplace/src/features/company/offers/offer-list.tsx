import { useCallback, useState, type FormEvent } from "react";
import { Alert, Badge, Button, Card, Center, Group, Loader, Stack, Text, TextInput, Title } from "@mantine/core";
import { Plus } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { CompanyLookService, OffersService } from "@repo/api-client";
import { useInfiniteList } from "../../lists/infinite-list";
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

/** The offers the company made to its clients, the latest change first. */
export function OfferList() {
  const { tr, locale } = useProfileT();
  usePageTitle(tr("company.offers.title"));
  const fetchPage = useCallback(
    (cursor: string | undefined) => OffersService.offersControllerFindPage(undefined, cursor),
    [],
  );
  const { items, hasMore, loading, failed, loadMore, reload } = useInfiniteList(fetchPage);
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
        {items && items.length > 0 && addButton}
      </Group>
      {!items ? (
        failed ? (
          <Alert color="red" title={tr("company.offers.loadFailed")}>
            <Button size="xs" variant="light" color="red" onClick={reload}>
              {tr("profiles.retry")}
            </Button>
          </Alert>
        ) : (
          <Center py="xl">
            <Loader />
          </Center>
        )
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

/** Asks only for the name; the rest is on the page of the offer. It looks as the user printed last. */
export function NewOffer({ onCancel, onCreated }: { onCancel: () => void; onCreated: (id: string) => unknown }) {
  const { tr } = useProfileT();
  const { chosen, failed, retry } = useTemplateChoice();
  const [title, setTitle] = useState("");
  const [clientName, setClientName] = useState("");
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string>();

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!chosen || busy) return;
    setBusy(true);
    setProblem(undefined);
    try {
      const { look } = await CompanyLookService.companyLookControllerFind();
      const { id } = await OffersService.offersControllerCreate({
        ...(look ?? chosen.request),
        title: title.trim(),
        clientName: clientName.trim(),
      });
      await onCreated(id);
    } catch (error) {
      const { key, values } = offerProblemOf(error);
      setProblem(tr(key, values));
      setBusy(false);
    }
  };

  return (
    <form onSubmit={(event) => void submit(event)}>
      <Stack gap="sm">
        <TextInput
          data-autofocus
          label={tr("company.offers.fields.title")}
          description={tr("company.offers.fields.titleHint")}
          name="offer-title"
          autoComplete="off"
          maxLength={TITLE_MAX_LENGTH}
          value={title}
          onChange={(event) => setTitle(event.currentTarget.value)}
          readOnly={busy}
        />
        <TextInput
          label={tr("company.offers.fields.client")}
          description={tr("company.offers.fields.clientHint")}
          name="offer-client"
          autoComplete="off"
          maxLength={TITLE_MAX_LENGTH}
          value={clientName}
          onChange={(event) => setClientName(event.currentTarget.value)}
          readOnly={busy}
        />
        {problem && <Alert color="yellow" role="alert">{problem}</Alert>}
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
