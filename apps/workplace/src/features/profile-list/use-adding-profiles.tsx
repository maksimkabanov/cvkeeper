import { useEffect, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router";
import { useQueryClient } from "@tanstack/react-query";
import { ProfileDataService } from "@repo/api-client";
import { useAuth } from "../../components/auth-guard";
import { EmployeeSelect } from "../company/employee-select";
import { namesakeOf } from "../company/employees";
import { fetchAlike } from "../company/use-alike";
import { employeeQuery, useHasEmployees } from "../company/employee-queries";
import { useCompany } from "../company/use-company";
import { useNameLimit } from "../name-limit/name-limit-context";
import { nameLimitOf, profileLimitOf } from "../profile-data/api";
import { useNameDialog, type ProfileNames } from "../profile-data/components/name-dialog";
import { usePdfImport } from "../profile-data/components/pdf-import";
import { usePlanOffer } from "../plans/offer-context";
import { useImportReport } from "../profile-data/components/resume-import";
import { useProfileT } from "../profile-data/i18n";
import { freeTitle } from "../profile-data/model/names";
import { asksForPdfImport, withoutPdfImport } from "../profile-data/model/pdf-request";
import { titleForImport } from "../profile-data/model/transfer";
import { useJsonTools } from "../profile-json/use-json-tools";
import type { JsonResume, ProfileDataSummary } from "../profile-data/model/types";

type AskNames = ReturnType<typeof useNameDialog>["ask"];

/**
 * The ways to add a profile: a blank one, from a PDF and from JSON. `chosen` is the employee whose profiles the list
 * shows, `profiles` what it has loaded.
 */
export function useAddingProfiles({
  profiles,
  chosen,
  askNames,
  onFail: fail,
}: {
  profiles: ProfileDataSummary[] | undefined;
  chosen: string | null;
  askNames: AskNames;
  onFail: () => void;
}) {
  const { tr, locale } = useProfileT();
  const navigate = useNavigate();
  const { person } = useAuth();
  const { offerPlans } = usePlanOffer();
  const { tellNameLimit } = useNameLimit();
  const { manages, mayEdit } = useCompany();
  const hasEmployees = useHasEmployees();
  const client = useQueryClient();
  const jsonTools = useJsonTools();
  const showReport = useImportReport();

  /** A profile was not added: the account is at a limit, or it failed. Tells it and returns the reason. */
  const failToAdd = (error: unknown): string => {
    const names = nameLimitOf(error);
    if (names !== undefined) return tellNameLimit(names, "save");
    const limit = profileLimitOf(error);
    if (limit === undefined) {
      fail();
      return tr("profiles.errorGeneric");
    }
    const reason = tr("profiles.limitReached", { limit });
    offerPlans("PROFILES", reason);
    return reason;
  };

  const store = async ({ title, project, employeeId }: ProfileNames, content: JsonResume, search = "") => {
    const created = await ProfileDataService.profileDataControllerCreate({
      title,
      project,
      content,
      employeeId,
    });
    navigate({ pathname: `/profiles/${created.id}`, search });
  };

  const create = async (names: ProfileNames, content: JsonResume = {}) => {
    try {
      // From scratch: the guide leads through it, also after a reload
      await store(names, content, "?guide=basics");
      return true;
    } catch (error) {
      failToAdd(error);
      return false;
    }
  };

  /** The titles loaded so far: of a person, limited to a few profiles, all of them; in a company of one employee. */
  const titlesOf = (employeeId: string | null | undefined) =>
    (profiles ?? [])
      .filter(({ employee }) => (employee?.id ?? null) === (employeeId ?? null))
      .map(({ title }) => title);
  // In a company the employee names the profile, so the title is only filled in
  const defaultTitle = tr(manages ? "company.profileTitle" : "profiles.defaultTitle");
  const titleFor = (employeeId: string | null) => freeTitle(defaultTitle, titlesOf(employeeId));
  /** Whose resume the PDF is; undefined until it is chosen. */
  const [chosenForPdf, setChosenForPdf] = useState<string | null>();
  const ofPdf = chosenForPdf === undefined ? chosen : chosenForPdf;

  /** The only employee a resume names, if the user manages a company. Rejects when the api gives no answer. */
  const namesakeIdOf = async (name: string | undefined) => {
    if (!manages || !name?.trim()) return undefined;
    const { items } = await fetchAlike({ people: [{ name }], ids: [] });
    return namesakeOf(items, name)?.id;
  };

  const pdf = usePdfImport({
    suggestedTitle: titleFor(ofPdf),
    employeeField: hasEmployees && (
      <EmployeeSelect
        label={tr("company.employee")}
        description={tr("company.employees.fromResume")}
        value={ofPdf}
        onChange={setChosenForPdf}
      />
    ),
    onCreate: async (title, content) =>
      store(
        {
          title,
          project: "",
          employeeId: ofPdf ?? (await namesakeIdOf(content.basics?.name)),
        },
        content,
      ),
  });

  // The site's "Fill in from your PDF" opens the dialog once, when it can open
  const [search, setSearch] = useSearchParams();
  const pdfRequested = asksForPdfImport(search);
  const pdfAction = mayEdit ? pdf.action : undefined;
  const pdfRequestTaken = useRef(false);
  useEffect(() => {
    if (pdfRequested && !mayEdit) return setSearch(withoutPdfImport, { replace: true });
    if (!pdfRequested || !pdfAction || pdfAction.loading || pdfRequestTaken.current) return;
    pdfRequestTaken.current = true;
    setSearch(withoutPdfImport, { replace: true });
    pdfAction.open();
  }, [pdfRequested, pdfAction, mayEdit, setSearch]);

  /** A person starts at once, with what the sign-up has told; in a company one first chooses whose resume it is. */
  const [starting, setStarting] = useState(false);
  const onNew = async () => {
    if (starting) return;
    if (!manages) {
      setStarting(true);
      const { name, email } = person;
      await create({ title: titleFor(null), project: "" }, { basics: { name, email } });
      setStarting(false);
      return;
    }
    const names = await askNames({
      heading: tr("profiles.newTitle"),
      confirm: tr("profiles.create"),
      title: titleFor(chosen),
      titleFor,
      employeeId: chosen,
    });
    if (!names) return;
    // The dialog knows them already when they were chosen there
    const employee = names.employeeId
      ? await client.ensureQueryData(employeeQuery(names.employeeId)).catch(() => "failed" as const)
      : undefined;
    if (employee === "failed") return fail();
    await create(names, employee ? { basics: { name: employee.fullName } } : undefined);
  };

  const onImport = async (file: File) => {
    const imported = await jsonTools?.readJsonFile(file, locale);
    if (!imported) return;
    // The dialog lets one choose, so it opens without an answer too
    const whose = chosen ?? (await namesakeIdOf(imported.content.basics?.name).catch(() => undefined));
    const names = await askNames({
      heading: tr("profiles.importTitle"),
      confirm: tr("profiles.importConfirm"),
      title: titleForImport(file.name, defaultTitle),
      project: "",
      employeeId: whose ?? null,
      // In the open dialog, so that a refusal does not cost the user the names and the choice of the file
      submit: async (names) => {
        try {
          await store(names, imported.content);
          return undefined;
        } catch (error) {
          return failToAdd(error);
        }
      },
    });
    if (names) showReport(imported);
  };

  return { pdf, pdfAction, starting, onNew, onImport, titlesOf, failToAdd };
}
