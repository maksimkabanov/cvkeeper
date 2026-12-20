import { Component, type ReactNode } from "react";
import { Alert, Button, Stack, Text } from "@mantine/core";
import { useTranslation } from "@repo/i18n";

type Props = {
  children: ReactNode;
  /** Called on "Try again" before the part is shown anew, to clear what broke it. */
  onReset?: () => void;
};

type State = { failed: boolean };

/**
 * Keeps an error of one part of a page (the preview, the JSON editor) inside
 * it: the part shows a notice, the rest of the page and its unsaved edits
 * stay. React reports the error through `onCaughtError` of the root.
 */
export class SectionErrorBoundary extends Component<Props, State> {
  state: State = { failed: false };

  static getDerivedStateFromError(): State {
    return { failed: true };
  }

  private retry = () => {
    this.props.onReset?.();
    this.setState({ failed: false });
  };

  render() {
    return this.state.failed ? (
      <SectionFailed onRetry={this.retry} />
    ) : (
      this.props.children
    );
  }
}

function SectionFailed({ onRetry }: { onRetry: () => void }) {
  const { t } = useTranslation();
  return (
    <Alert role="alert" color="red" variant="light">
      <Stack gap="xs" align="flex-start">
        <Text size="sm">{t("sectionError.text")}</Text>
        <Button size="xs" variant="default" onClick={onRetry}>
          {t("sectionError.retry")}
        </Button>
      </Stack>
    </Alert>
  );
}
