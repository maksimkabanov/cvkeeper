import { Badge, Button, Card, Group, List, Stack, Text, Textarea } from "@mantine/core";
import { Check, Pencil, X } from "lucide-react";
import { useProfileT } from "../../profile-data/i18n";
import { placeKeys } from "../../profile-data/model/replace";
import { schemaAt } from "../../profile-data/model/schema";
import type { JsonResume } from "../../profile-data/model/types";
import { entryNameOf, evidenceOf, firstOf, pathOf, type Decision, type Edit } from "../model/edits";
import { diffWords, type DiffPart } from "../model/word-diff";

/** As in the examples of the site: struck out, and under the highlighter. */
const LOOK = {
  del: "text-muted-foreground line-through",
  ins: "rounded-sm bg-marker box-decoration-clone px-0.5 text-foreground no-underline",
};

/** Tapped many times in a row on a phone. */
const TOUCH = "pointer-coarse:h-10";

function Diff({ parts, tag: Tag }: { parts: DiffPart[]; tag: "del" | "ins" }) {
  return (
    <Text size="sm" className="whitespace-pre-line [overflow-wrap:anywhere]">
      {parts.map(({ text, changed }, index) =>
        changed ? (
          <Tag key={index} className={LOOK[Tag]}>
            {text}
          </Tag>
        ) : (
          <span key={index}>{text}</span>
        ),
      )}
    </Text>
  );
}

type Props = {
  edit: Edit;
  content: JsonResume;
  /** What the vacancy asks for that this edit is about. */
  requirements: string[];
  outdated: boolean;
  decision?: Decision;
  disabled: boolean;
  /** Without a decision the edit is open again. */
  onDecide: (decision?: Decision) => void;
  /** The text being typed; none while the field is closed. */
  draft?: string;
  onDraft: (draft?: string) => void;
};

/** One suggestion: what changes, why, and what in the profile it rests on. */
export function EditCard(props: Props) {
  const { edit, content, requirements, outdated, decision, disabled, onDecide, onDraft } = props;
  const { tr } = useProfileT();
  // An edit may go out of date while its text is being typed
  const typed = outdated ? undefined : props.draft;
  const path = pathOf(edit.path);
  const place = placeKeys(path.join("."));
  // The list of all skills is no field of one
  const where = [entryNameOf(content, path), tr(path.length > 1 ? place.field : place.section)].filter(Boolean).join(" · ");
  const text = decision?.accepted ? decision.text : edit.text;
  const diff = diffWords(edit.before ?? "", text);
  const evidence = edit.kind === "ORDER" ? [] : evidenceOf(content, edit);
  const first = edit.kind === "ORDER" && !outdated ? firstOf(content, edit) : [];
  const hasText = edit.kind === "REPLACE" || edit.kind === "ADD_KEYWORD";
  // A keyword is an item of the list its path names
  const maxLength = schemaAt(edit.kind === "ADD_KEYWORD" ? [...path, 0] : path)?.maxLength;

  return (
    <Card component="article" withBorder radius="lg" padding="md" aria-label={where}>
      <Stack gap="sm">
        <Group justify="space-between" gap="xs">
          <Text size="xs" c="dimmed" className="[overflow-wrap:anywhere]">
            {where}
          </Text>
          {outdated ? (
            <Badge color="gray" variant="light" tt="none">
              {tr("tailor.outdated")}
            </Badge>
          ) : (
            decision && (
              <Badge color={decision.accepted ? "green" : "gray"} variant="light" tt="none">
                {tr(decision.accepted ? "tailor.accepted" : "tailor.rejected")}
              </Badge>
            )
          )}
        </Group>
        {typed !== undefined ? (
          <Textarea
            autosize
            autoFocus
            maxLength={maxLength}
            value={typed}
            onChange={(event) => onDraft(event.currentTarget.value)}
            aria-label={tr("tailor.newText")}
          />
        ) : (
          <div>
            {edit.kind === "HIDE" && (
              <Text size="xs" c="dimmed">
                {tr("tailor.leaveOut")}
              </Text>
            )}
            {edit.before !== null && <Diff parts={diff.before} tag="del" />}
            {edit.kind === "ORDER" && (
              <>
                <Text size="xs" c="dimmed">
                  {tr("tailor.putFirst")}
                </Text>
                <List type="ordered" listStyleType="decimal" size="sm" className="[overflow-wrap:anywhere]">
                  {first.map((text, index) => (
                    <List.Item key={index}>{text}</List.Item>
                  ))}
                </List>
              </>
            )}
            {edit.kind === "ADD_KEYWORD" && (
              <Text size="xs" c="dimmed">
                {tr("tailor.addKeyword")}
              </Text>
            )}
            {hasText && (
              <div className={edit.kind === "REPLACE" ? "mt-2" : undefined}>
                <Diff parts={diff.after} tag="ins" />
              </div>
            )}
          </div>
        )}
        <div>
          {edit.reason && <Text size="sm">{edit.reason}</Text>}
          {requirements.length > 0 && (
            <Text size="xs" c="dimmed" className="[overflow-wrap:anywhere]">
              {tr("tailor.asksFor", { requirements: requirements.join("; ") })}
            </Text>
          )}
          {evidence.length > 0 && (
            <Text size="xs" c="dimmed" lineClamp={3} className="[overflow-wrap:anywhere]">
              {tr("tailor.evidence", { evidence: evidence.join("; ") })}
            </Text>
          )}
        </div>
        {!outdated && (
          <Group gap="xs">
            {typed !== undefined ? (
              <>
                <Button
                  size="sm"
                  className={TOUCH}
                  variant="light"
                  disabled={disabled || !typed.trim()}
                  onClick={() => {
                    onDecide({ accepted: true, text: typed });
                    onDraft(undefined);
                  }}
                >
                  {tr("tailor.acceptTyped")}
                </Button>
                <Button size="sm" className={TOUCH} variant="default" onClick={() => onDraft(undefined)}>
                  {tr("profiles.cancel")}
                </Button>
              </>
            ) : (
              <>
                <Button
                  size="sm"
                  className={TOUCH}
                  variant={decision?.accepted ? "light" : "default"}
                  leftSection={<Check size={15} />}
                  aria-pressed={decision?.accepted === true}
                  disabled={disabled}
                  onClick={() => onDecide(decision?.accepted ? undefined : { accepted: true, text })}
                >
                  {tr("tailor.accept")}
                </Button>
                {hasText && (
                  <Button
                    size="sm"
                    className={TOUCH}
                    variant="default"
                    leftSection={<Pencil size={15} />}
                    disabled={disabled}
                    onClick={() => onDraft(text)}
                  >
                    {tr("tailor.edit")}
                  </Button>
                )}
                <Button
                  size="sm"
                  className={TOUCH}
                  variant={decision?.accepted === false ? "light" : "default"}
                  leftSection={<X size={15} />}
                  aria-pressed={decision?.accepted === false}
                  disabled={disabled}
                  onClick={() => onDecide(decision?.accepted === false ? undefined : { accepted: false })}
                >
                  {tr("tailor.reject")}
                </Button>
              </>
            )}
          </Group>
        )}
      </Stack>
    </Card>
  );
}
