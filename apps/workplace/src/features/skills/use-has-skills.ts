import { useCompany } from "../company/use-company";

/** Whether the user has a list of skills and a history of their experience: accounts of companies have neither yet. */
export function useHasSkills(): boolean {
  const { mayEdit, status, checking } = useCompany();
  return mayEdit && checking !== "loading" && !status?.company;
}
