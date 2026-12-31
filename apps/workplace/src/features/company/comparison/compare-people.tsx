import { useMemo, useState } from "react";
import { keepPreviousData, skipToken, useQuery } from "@tanstack/react-query";
import { Button, Stack, TagsInput, Text, Title } from "@mantine/core";
import { ArrowLeft, FileSpreadsheet } from "lucide-react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router";
import { PeopleService } from "@repo/api-client";
import { LoadFailed } from "../../../components/load-failed";
import { PageLoader } from "../../../components/page-loader";
import { xlsx } from "../../downloads/model/xlsx";
import { useSaveFile } from "../../downloads/save-file-context";
import { usePageTitle } from "../../page-title/use-page-title";
import { useProfileT } from "../../profile-data/i18n";
import { isSkill, SKILL_MAX_LENGTH } from "../people/search";
import { SkillLevelsWindow } from "../skill-levels/skill-levels-window";
import { type Compared, COMPARED_SKILLS_MAX, type ComparedPerson, isFromSearch, readCompared, writeCompared } from "./comparison";
import { comparisonSheets } from "./comparison-file";
import { ComparisonTable } from "./comparison-table";

const BACK = { variant: "subtle", leftSection: <ArrowLeft size={16} />, className: "-ml-3 self-start" };

/** Employees side by side by their technologies. Who and what is compared stands in the address. */
export function ComparePeople() {
  const { tr, locale } = useProfileT();
  const { saveFile } = useSaveFile();
  usePageTitle(tr("company.compare.heading"));
  const [params, setParams] = useSearchParams();
  const { state } = useLocation();
  const navigate = useNavigate();
  const address = params.toString();
  const compared = useMemo(() => readCompared(new URLSearchParams(address)), [address]);
  const { data, isError, isFetching, isPlaceholderData, refetch } = useComparison(compared);
  /** Whose levels are open. */
  const [rated, setRated] = useState<ComparedPerson>();
  /** Once for all that was changed there: many levels may be approved in a row. */
  const closeLevels = () => {
    setRated(undefined);
    void refetch();
  };
  // Of two spellings of one technology the api keeps the first
  const skills = (isPlaceholderData ? compared.skills : data?.skills) ?? compared.skills ?? [];
  const nobody = compared.employeeIds.length === 0 || data?.people.length === 0;

  // A name may hold a comma ("AWS (S3, Lambda)"): only what is typed is split, by the field itself
  const change = (names: string[]) =>
    setParams(writeCompared({ ...compared, skills: names.filter(isSkill) }), { replace: true, state });

  return (
    <Stack gap="lg">
      {isFromSearch(state) ? (
        // The entry of the search in the history holds who was chosen there
        <Button {...BACK} onClick={() => void navigate(-1)}>
          {tr("company.search.heading")}
        </Button>
      ) : (
        <Button {...BACK} component={Link} to="/employees">
          {tr("company.employees.title")}
        </Button>
      )}
      <div>
        <Title order={1} size="h2">
          {tr("company.compare.heading")}
        </Title>
        <Text c="dimmed" mt={4} maw={800}>
          {tr("company.compare.description")}
        </Text>
      </div>
      {nobody ? (
        <Text role="status">{tr("company.compare.nobody")}</Text>
      ) : (
        <>
          {(data || isError) && (
            <TagsInput
              label={tr("company.search.skills")}
              description={tr("company.compare.skillsHint", { count: COMPARED_SKILLS_MAX })}
              data={data?.others ?? []}
              value={skills}
              onChange={change}
              maxTags={COMPARED_SKILLS_MAX}
              maxLength={SKILL_MAX_LENGTH}
              splitChars={[",", ";"]}
              acceptValueOnBlur
              autoCapitalize="off"
              maw={800}
            />
          )}
          {isError && !isFetching ? (
            <LoadFailed title={tr("company.compare.failed")} onRetry={() => void refetch()} />
          ) : !data ? (
            <PageLoader />
          ) : data.skills.length === 0 ? (
            <Text role="status">{tr("company.compare.noSkills")}</Text>
          ) : (
            <>
              <Button
                variant="default"
                leftSection={<FileSpreadsheet size={16} />}
                className="self-start"
                // What is in the file is what is on the screen
                disabled={isPlaceholderData}
                onClick={() =>
                  saveFile({
                    name: `${tr("company.compare.heading")}.xlsx`,
                    blob: xlsx(comparisonSheets(data, { tr, locale })),
                  })
                }
              >
                {tr("company.compare.export")}
              </Button>
              <ComparisonTable comparison={data} busy={isPlaceholderData} onPerson={setRated} />
            </>
          )}
        </>
      )}
      {rated && <SkillLevelsWindow employee={rated} onClose={closeLevels} />}
    </Stack>
  );
}

/** Not under the key of the search of people, which asks again after every level: this one reads all profiles of many. */
function useComparison(compared: Compared) {
  return useQuery({
    queryKey: ["company", "comparison", compared],
    queryFn:
      compared.employeeIds.length > 0
        ? ({ signal }) => PeopleService.peopleControllerCompare(compared, signal)
        : skipToken,
    placeholderData: keepPreviousData,
    // Levels are changed on other pages too
    refetchOnMount: "always",
  });
}
