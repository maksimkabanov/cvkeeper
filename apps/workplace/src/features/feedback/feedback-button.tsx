import { useState } from "react";
import { useLocation } from "react-router-dom";
import {
  ActionIcon,
  Alert,
  Anchor,
  Button,
  Chip,
  Group,
  Stack,
  Text,
  Textarea,
} from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { MessageSquarePlus } from "lucide-react";
import { AuthService } from "@repo/api-client";
import { Modal } from "../windows/windows";
import { APP_VERSION } from "../../app-version";
import { statusOf } from "../profile-data/api";
import { useProfileT } from "../profile-data/i18n";
import { feedbackPageOf } from "./page-address";

type FeedbackType = NonNullable<
  Parameters<typeof AuthService.authControllerAddFeedback>[0]["type"]
>;

const TYPES: FeedbackType[] = ["SUGGESTION", "BUG", "OTHER"];
/** `FEEDBACK_TEXT_MAX_LENGTH` of `auth`. */
const TEXT_MAX_LENGTH = 2000;

/**
 * The button in the corner of every page that writes to us. What was typed
 * stays when the window is closed, until it is sent.
 */
export function FeedbackButton() {
  const { tr, locale } = useProfileT();
  const { pathname, search } = useLocation();
  const [opened, setOpened] = useState(false);
  const [type, setType] = useState<FeedbackType>();
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [problem, setProblem] = useState<"failed" | "limit">();

  const send = async () => {
    setSending(true);
    setProblem(undefined);
    try {
      await AuthService.authControllerAddFeedback({
        type,
        text: text.trim(),
        page: feedbackPageOf(pathname, search),
        viewport: `${window.innerWidth}x${window.innerHeight}`,
        version: APP_VERSION,
      });
      setText("");
      setType(undefined);
      setOpened(false);
      notifications.show({ color: "green", message: tr("feedback.sent") });
    } catch (error) {
      setProblem(statusOf(error) === 429 ? "limit" : "failed");
    } finally {
      setSending(false);
    }
  };

  return (
    <>
      <ActionIcon
        className="fixed! right-3 bottom-3 z-50 shadow-md print:hidden md:right-4 md:bottom-4"
        variant="default"
        radius="xl"
        size={44}
        aria-label={tr("feedback.title")}
        title={tr("feedback.title")}
        onClick={() => setOpened(true)}
      >
        <MessageSquarePlus size={20} />
      </ActionIcon>
      <Modal
        opened={opened}
        onClose={() => setOpened(false)}
        title={tr("feedback.title")}
        closeButtonProps={{ "aria-label": tr("feedback.close") }}
      >
        <Stack gap="md">
          <Chip.Group
            value={type ?? null}
            onChange={(value) => setType(value as FeedbackType)}
          >
            <Group gap="xs" role="group" aria-label={tr("feedback.type")}>
              {TYPES.map((value) => (
                <Chip key={value} value={value} size="sm">
                  {tr(`feedback.types.${value}`)}
                </Chip>
              ))}
            </Group>
          </Chip.Group>
          <Textarea
            data-autofocus
            aria-label={tr("feedback.text")}
            placeholder={tr("feedback.placeholder")}
            autosize
            minRows={4}
            maxRows={12}
            maxLength={TEXT_MAX_LENGTH}
            value={text}
            readOnly={sending}
            onChange={(event) => setText(event.currentTarget.value)}
          />
          {problem && <Alert color="red">{tr(`feedback.${problem}`)}</Alert>}
          <Text size="xs" c="dimmed">
            {tr("feedback.note")}{" "}
            <Anchor href={`/${locale}/privacy`} target="_blank" size="xs" underline="always">
              {tr("profiles.pdf.privacyLink")}
            </Anchor>
          </Text>
          <Group justify="flex-end">
            <Button onClick={() => void send()} loading={sending} disabled={!text.trim()}>
              {tr("feedback.send")}
            </Button>
          </Group>
        </Stack>
      </Modal>
    </>
  );
}
