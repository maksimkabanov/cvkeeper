import { useCompany } from "../company/use-company";

/** Whether the user has a list of skills: accounts of companies have none yet. */
export function useHasSkills(): boolean {
  const { mayEdit, status, checking } = useCompany();
  return mayEdit && checking !== "loading" && !status?.company;
}
