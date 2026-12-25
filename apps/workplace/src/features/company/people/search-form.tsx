import { useRef, useState, type FormEvent } from "react";
import { ActionIcon, Autocomplete, Button, Group, NumberInput, Paper, Select, SimpleGrid, Stack, Text, TextInput } from "@mantine/core";
import { Plus, Search, X } from "lucide-react";
import { useProfileT } from "../../profile-data/i18n";
import {
  languageNames,
  LEVELS,
  readSearch,
  requestOf,
  SKILL_MAX_LENGTH,
  SKILLS_MAX,
  TEXT_MAX_LENGTH,
  writeSearch,
  YEARS_MAX,
  type Asked,
} from "./search";

type SkillRow = Asked["skills"][number] & { key: number };

/** What a manager looks for. It starts with what was asked last. */
export function SearchForm({
  asked,
  busy,
  onSearch,
}: {
  asked: Asked;
  busy: boolean;
  onSearch: (search: URLSearchParams) => void;
}) {
  const { tr, locale } = useProfileT();
  const lastKey = useRef(asked.skills.length);
  const [skills, setSkills] = useState<SkillRow[]>(() =>
    (asked.skills.length > 0 ? asked.skills : [{ name: "" }]).map((skill, key) => ({ ...skill, key })),
  );
  const [title, setTitle] = useState(asked.title);
  const [language, setLanguage] = useState(asked.language);
  const [level, setLevel] = useState(asked.level);
  const [text, setText] = useState(asked.text);
  const [empty, setEmpty] = useState(false);

  const changeSkill = (key: number, change: Partial<SkillRow>) =>
    setSkills((rows) => rows.map((row) => (row.key === key ? { ...row, ...change } : row)));

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const search = writeSearch({ skills, title, language, level, text });
    const nothing = !requestOf(readSearch(search));
    setEmpty(nothing);
    if (!nothing) onSearch(search);
  };

  return (
    <Paper component="form" role="search" withBorder radius="lg" p="md" onSubmit={submit}>
      <Stack gap="md">
        <Stack gap="xs" component="fieldset">
          <Text component="legend" size="md" fw={500} mb={4}>
            {tr("company.search.skills")}
          </Text>
          {skills.map(({ key, name, years }, index) => (
            <Group key={key} gap="xs" wrap="nowrap">
              <TextInput
                className="min-w-0 flex-1"
                aria-label={tr("company.search.skill", { number: index + 1 })}
                placeholder={index === 0 ? tr("company.search.skillExample") : undefined}
                autoComplete="off"
                maxLength={SKILL_MAX_LENGTH}
                autoFocus={key >= asked.skills.length && key > 0}
                value={name}
                onChange={(event) => changeSkill(key, { name: event.currentTarget.value })}
              />
              <NumberInput
                className="w-32 shrink-0 sm:w-40"
                aria-label={tr("company.search.yearsOf", { number: index + 1 })}
                placeholder={tr("company.search.years")}
                min={1}
                max={YEARS_MAX}
                allowDecimal={false}
                allowNegative={false}
                hideControls
                value={years ?? ""}
                onChange={(value) => changeSkill(key, { years: Number(value) || undefined })}
              />
              <ActionIcon
                variant="subtle"
                color="gray"
                size={40}
                aria-label={tr("company.search.removeSkill", { number: index + 1 })}
                disabled={skills.length === 1 && !name && !years}
                onClick={() =>
                  setSkills((rows) =>
                    rows.length > 1 ? rows.filter((row) => row.key !== key) : [{ key: ++lastKey.current, name: "" }],
                  )
                }
              >
                <X size={16} />
              </ActionIcon>
            </Group>
          ))}
          <Text size="sm" c="dimmed">
            {tr("company.search.yearsHint")}
          </Text>
          {skills.length < SKILLS_MAX && (
            <Button
              variant="subtle"
              leftSection={<Plus size={16} />}
              className="-ml-3 self-start pointer-coarse:h-10"
              onClick={() => setSkills((rows) => [...rows, { key: ++lastKey.current, name: "" }])}
            >
              {tr("company.search.addSkill")}
            </Button>
          )}
        </Stack>
        <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="md">
          <TextInput
            label={tr("company.search.title")}
            autoComplete="off"
            maxLength={TEXT_MAX_LENGTH}
            value={title}
            onChange={(event) => setTitle(event.currentTarget.value)}
          />
          <TextInput
            label={tr("company.search.text")}
            autoComplete="off"
            maxLength={TEXT_MAX_LENGTH}
            value={text}
            onChange={(event) => setText(event.currentTarget.value)}
          />
          <Autocomplete
            label={tr("company.search.language")}
            data={languageNames(locale)}
            autoComplete="off"
            maxLength={SKILL_MAX_LENGTH}
            value={language}
            onChange={setLanguage}
          />
          <Select
            label={tr("company.search.level")}
            placeholder={tr("company.search.anyLevel")}
            data={LEVELS.map((value) => ({ value, label: value === "NATIVE" ? tr("company.search.native") : value }))}
            clearable
            disabled={!language.trim()}
            value={level ?? null}
            onChange={(value) => setLevel(LEVELS.find((known) => known === value))}
          />
        </SimpleGrid>
        {empty && (
          <Text size="sm" c="red" role="alert">
            {tr("company.search.empty")}
          </Text>
        )}
        <Button type="submit" loading={busy} leftSection={<Search size={16} />} className="max-sm:w-full sm:self-start">
          {tr("company.search.find")}
        </Button>
      </Stack>
    </Paper>
  );
}
