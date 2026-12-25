import { useState } from "react";
import { Alert, Button, Center, Group, Loader, Paper, Stack, Text, TextInput, Title } from "@mantine/core";
import { useClipboard } from "@mantine/hooks";
import { modals } from "@mantine/modals";
import { notifications } from "@mantine/notifications";
import { ArrowLeft, Check, Copy, ExternalLink, Trash2 } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { OffersService } from "@repo/api-client";
import { usePageTitle } from "../../page-title/use-page-title";
import { statusOf } from "../../profile-data/api";
import { useProfileT } from "../../profile-data/i18n";
import { OfferDetails } from "./offer-details";
import { StateBadge } from "./offer-list";
import { OfferPeople } from "./offer-people";
import { offerAddress, offerStateOf, previewAddress, type Offer } from "./offers";
import { useOffer, type ChangeOffer } from "./use-offer";

/** One offer: its address, its text and its people. */
export function OfferEditor({ id }: { id: string }) {
  const { tr } = useProfileT();
  const { offer, failed, retry, busy, change } = useOffer(id);
  usePageTitle(offer?.title ?? tr("company.offers.title"));

  return (
    <Stack gap="lg" maw={800}>
      <Button
        component={Link}
        to="/offers"
        variant="subtle"
        leftSection={<ArrowLeft size={16} />}
        className="-ml-3 self-start"
      >
        {tr("company.offers.title")}
      </Button>
      {offer ? (
        <>
          <Group justify="space-between" gap="sm" wrap="nowrap" align="flex-start">
            <Title order={1} size="h2" className="wrap-anywhere">
              {offer.title}
            </Title>
            <StateBadge offer={offer} />
          </Group>
          <OfferSharing offer={offer} busy={busy} change={change} />
          <OfferPeople offer={offer} busy={busy} change={change} />
          <OfferDetails offer={offer} busy={busy} change={change} />
          <DeleteOffer offer={offer} />
        </>
      ) : failed ? (
        <Alert
          color="red"
          title={tr(failed === "missing" ? "company.offers.problems.gone" : "company.offers.loadFailed")}
        >
          {failed === "failed" && (
            <Button size="xs" variant="light" color="red" onClick={retry}>
              {tr("profiles.retry")}
            </Button>
          )}
        </Alert>
      ) : (
        <Center py="xl">
          <Loader />
        </Center>
      )}
    </Stack>
  );
}

/** What the client finds under the address, and the way to open and close it. */
function OfferSharing({ offer, busy, change }: { offer: Offer; busy: boolean; change: ChangeOffer }) {
  const { tr } = useProfileT();
  const clipboard = useClipboard();
  const [problem, setProblem] = useState<string>();
  const state = offerStateOf(offer);
  const live = state === "open" || state === "blocked";
  const address = offerAddress(offer.code);
  const setStatus = (status: Offer["status"]) =>
    void change(() => OffersService.offersControllerUpdate(offer.id, { status })).then(setProblem);

  return (
    <Paper withBorder radius="lg" p="md">
      <Stack gap="md">
        <Text size="sm">{tr(`company.offers.about.${state}`)}</Text>
        {state === "open" && (
          <Group gap="xs" align="flex-end">
            <TextInput
              label={tr("share.address")}
              value={address}
              readOnly
              onFocus={(event) => event.currentTarget.select()}
              className="min-w-0 flex-[1_1_14rem]"
            />
            <Button
              leftSection={clipboard.copied ? <Check size={16} /> : <Copy size={16} />}
              onClick={() => clipboard.copy(address)}
            >
              {tr(clipboard.copied ? "share.copied" : "share.copy")}
            </Button>
          </Group>
        )}
        {problem && <Alert color="yellow" role="alert">{problem}</Alert>}
        <Group gap="xs">
          {!live && (
            <Button loading={busy} disabled={offer.people.length === 0} onClick={() => setStatus("OPEN")}>
              {tr(state === "draft" ? "company.offers.open" : "company.offers.reopen")}
            </Button>
          )}
          {(state === "draft" || state === "open") && offer.people.length > 0 && (
            <Button
              component="a"
              href={state === "draft" ? previewAddress(offer.code) : address}
              target="_blank"
              rel="noopener"
              variant="default"
              leftSection={<ExternalLink size={16} />}
            >
              {tr("company.offers.preview")}
            </Button>
          )}
          {live && (
            <Button variant="default" loading={busy} onClick={() => setStatus("CLOSED")}>
              {tr("company.offers.close")}
            </Button>
          )}
        </Group>
      </Stack>
    </Paper>
  );
}

function DeleteOffer({ offer }: { offer: Offer }) {
  const { tr } = useProfileT();
  const navigate = useNavigate();
  const remove = async () => {
    try {
      await OffersService.offersControllerRemove(offer.id);
    } catch (error) {
      // Somebody else has deleted it
      if (statusOf(error) !== 404) {
        return notifications.show({ color: "red", message: tr("profiles.errorGeneric") });
      }
    }
    navigate("/offers");
  };
  const ask = () =>
    modals.openConfirmModal({
      title: tr("company.offers.deleteTitle"),
      children: <Text size="sm">{tr("company.offers.deleteText")}</Text>,
      labels: { confirm: tr("profiles.delete"), cancel: tr("company.cancel") },
      confirmProps: { color: "red" },
      onConfirm: () => void remove(),
    });

  return (
    <Button variant="subtle" color="red" leftSection={<Trash2 size={16} />} onClick={ask} className="self-start">
      {tr("company.offers.delete")}
    </Button>
  );
}
