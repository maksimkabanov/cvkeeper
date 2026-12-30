import { queryOptions, useQuery } from "@tanstack/react-query";
import { TailoringService } from "@repo/api-client";

const tailoringQuery = queryOptions({
  queryKey: ["tailoring", "enabled"],
  // The answer does not depend on the profile
  queryFn: async () => (await TailoringService.tailoringControllerStatus("any")).enabled,
  staleTime: Infinity,
});

/** Whether to offer tailoring, where it is `wanted`; the api switches it off for everybody at once. */
export function useTailoringEnabled(wanted = true): boolean {
  const { data } = useQuery({ ...tailoringQuery, enabled: wanted });
  return wanted && data === true;
}
