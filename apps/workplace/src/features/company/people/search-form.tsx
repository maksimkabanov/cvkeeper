import { useId, useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { Autocomplete, Button, Collapse, Paper, Select, SimpleGrid, Stack, Text, TextInput } from "@mantine/core";
import { ChevronDown, Search } from "lucide-react";
import { useProfileT } from "../../profile-data/i18n";
import { SKILL_LEVELS } from "../../skills/model";
import {
  languageNames,
  LEVELS,
  readSearch,
  requestOf,
  SKILL_MAX_LENGTH,
  SKILLS_MAX,
  skillsOf,
  TEXT_MAX_LENGTH,
  writeSearch,
  type Asked,
} from "./search";

/** The technologies are one text, as they are typed. */
type SearchFields = Omit<Asked, "skills" | "levels" | "level"> & { skills: string; level: Asked["level"] | null };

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
  const { levels: askedLevels, ...others } = asked;
  const { register, handleSubmit, control, setError, formState } = useForm<SearchFields>({
    defaultValues: { ...others, skills: asked.skills.join(", "), level: asked.level ?? null },
  });
  /** By the name; not a field of the form, which would take "Node.js" for a path. */
  const [levels, setLevels] = useState(askedLevels);
  const [title, text, language, typed] = useWatch({ control, name: ["title", "text", "language", "skills"] });
  const named = skillsOf(typed).slice(0, SKILLS_MAX);
  const more = [title, text, language].filter((value) => value.trim()).length;
  const [open, setOpen] = useState(more > 0);
  const moreId = useId();

  const submit = handleSubmit(({ skills, level, ...rest }) => {
    const search = writeSearch({ ...rest, skills: skillsOf(skills), levels, level: level ?? undefined });
    if (requestOf(readSearch(search))) onSearch(search);
    else setError("root", { message: tr("company.search.empty") });
  });

  return (
    <Paper component="form" role="search" withBorder radius="lg" p="md" onSubmit={(event) => void submit(event)}>
      <Stack gap="md">
        <TextInput
          label={tr("company.search.skills")}
          description={tr("company.search.skillsHint")}
          placeholder={tr("company.search.skillExample")}
          autoComplete="off"
          autoCapitalize="off"
          error={formState.errors.skills?.message}
          {...register("skills", {
            validate: (typed) =>
              skillsOf(typed).length <= SKILLS_MAX || tr("company.search.tooMany", { count: SKILLS_MAX }),
          })}
        />
        {named.length > 0 && (
          <Stack component="ul" gap="xs" aria-label={tr("company.search.levels")}>
            {named.map((name) => (
              <li key={name} className="flex items-center justify-between gap-3">
                <Text className="min-w-0 wrap-anywhere">{name}</Text>
                <Select
                  aria-label={tr("company.search.leastOf", { skill: name })}
                  placeholder={tr("company.search.anySkillLevel")}
                  data={SKILL_LEVELS.map((level) => ({
                    value: String(level),
                    label: tr("company.search.least", { level: tr(`skills.levels.${level}`) }),
                  }))}
                  clearable
                  allowDeselect
                  value={levels[name] ? String(levels[name]) : null}
                  onChange={(level) => setLevels((now) => ({ ...now, [name]: Number(level) }))}
                  className="w-56 shrink-0"
                />
              </li>
            ))}
          </Stack>
        )}
        <Button
          variant="subtle"
          className="-ml-3 self-start pointer-coarse:h-10"
          rightSection={<ChevronDown size={16} className={open ? "rotate-180" : undefined} />}
          aria-expanded={open}
          aria-controls={moreId}
          onClick={() => setOpen(!open)}
        >
          {/* What is hidden still counts in the search */}
          {!open && more > 0 ? tr("company.search.moreCount", { count: more }) : tr("company.search.more")}
        </Button>
        <Collapse id={moreId} expanded={open}>
          <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="md">
            <TextInput
              label={tr("company.search.title")}
              autoComplete="off"
              maxLength={TEXT_MAX_LENGTH}
              {...register("title")}
            />
            <TextInput
              label={tr("company.search.text")}
              autoComplete="off"
              maxLength={TEXT_MAX_LENGTH}
              {...register("text")}
            />
            <Controller
              control={control}
              name="language"
              render={({ field }) => (
                <Autocomplete
                  label={tr("company.search.language")}
                  data={languageNames(locale)}
                  autoComplete="off"
                  maxLength={SKILL_MAX_LENGTH}
                  {...field}
                />
              )}
            />
            <Controller
              control={control}
              name="level"
              render={({ field }) => (
                <Select
                  label={tr("company.search.level")}
                  placeholder={tr("company.search.anyLevel")}
                  data={LEVELS.map((value) => ({
                    value,
                    label: value === "NATIVE" ? tr("company.search.native") : value,
                  }))}
                  clearable
                  disabled={!language.trim()}
                  {...field}
                />
              )}
            />
          </SimpleGrid>
        </Collapse>
        {formState.errors.root && (
          <Text size="sm" c="red" role="alert">
            {formState.errors.root.message}
          </Text>
        )}
        <Button type="submit" loading={busy} leftSection={<Search size={16} />} className="max-sm:w-full sm:self-start">
          {tr("company.search.find")}
        </Button>
      </Stack>
    </Paper>
  );
}
