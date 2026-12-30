import { useCallback, useMemo, useState } from "react";
import { useDebouncedValue } from "@mantine/hooks";
import { queryOptions, useQuery, useQueryClient } from "@tanstack/react-query";
import { EmployeesService } from "@repo/api-client";
import type { Named } from "@repo/same-person";
import { fetchAnew } from "../queries/query-changes";
import { EMPLOYEE_EMAIL_MAX_LENGTH, EMPLOYEE_NAME_MAX_LENGTH } from "./employees";
import { employeeQuery } from "./employee-queries";
import type { Employee } from "./use-company";

/** As many as the api compares in one request. */
const AT_ONCE_MAX = 1000;

type Asked = { people: Named[]; ids: string[] };

/** As the api takes a person: what is longer than the name or the email of an employee is of none. */
const sentOf = ({ name, email }: Named): Named => {
  const [fullName, address] = [name?.trim().slice(0, EMPLOYEE_NAME_MAX_LENGTH), email?.trim()];
  return {
    ...(fullName && { name: fullName }),
    ...(address && address.length <= EMPLOYEE_EMAIL_MAX_LENGTH && { email: address }),
  };
};
const keyOf = (person: Named) => JSON.stringify(sentOf(person));
const NOBODY = keyOf({});

export async function fetchAlike({ people, ids }: Asked, signal?: AbortSignal) {
  const items = new Map<string, Employee>();
  let start = 0;
  let room: number;
  do {
    const end = start + AT_ONCE_MAX;
    const part = { people: people.slice(start, end).map(sentOf), ids: ids.slice(start, end) };
    const found = await EmployeesService.employeesControllerAlike(part, signal);
    for (const employee of found.items) items.set(employee.id, employee);
    room = Math.max(0, found.limit - found.total);
    start = end;
  } while (start < Math.max(people.length, ids.length));
  return { items: [...items.values()], room, people: new Set(people.map(keyOf)), ids: new Set(ids) };
}

const alikeQuery = (asked: string) =>
  queryOptions({
    queryKey: ["company", "employees", "alike", asked],
    queryFn: ({ signal }) => fetchAlike(JSON.parse(asked) as Asked, signal),
    // An answer of a minute ago may miss who was added since, and they would look new again
    gcTime: 0,
  });

/**
 * The employees who may be among these people, found by the server, and those with these ids while they are there: what
 * `employeesLike` finds among them it would find among all. Nothing is asked without `people`.
 */
export function useAlike(people: Named[] | undefined, ids: string[] = []) {
  const client = useQueryClient();
  const wanted = people && JSON.stringify({ people: distinct(people), ids: [...new Set(ids)].sort() });
  const [asked] = useDebouncedValue(wanted, 300, { leading: true });
  const query = useQuery({ ...alikeQuery(asked ?? ""), enabled: asked !== undefined });
  const { refetch } = query;
  // The last answer stays for those it is about, while the next one is on its way and when it does not come
  const [last, setLast] = useState(query.data);
  if (query.data && query.data !== last) setLast(query.data);
  const data = query.data ?? last;

  // Chosen or added a moment ago, so the answer is not about them yet: a dropdown or the page has put them there
  const recent = ids.filter((id) => data && !data.ids.has(id)).join();
  const employees = useMemo(() => {
    if (!data) return undefined;
    const known = new Set(data.items.map(({ id }) => id));
    const others = recent
      .split(",")
      .flatMap((id) => (id && !known.has(id) ? (client.getQueryData(employeeQuery(id).queryKey) ?? []) : []));
    return [...data.items, ...others];
  }, [client, data, recent]);

  /** Whether the server has compared this person: before that nobody may be taken for a new one. */
  const isCompared = useCallback(
    (person: Named) => {
      const key = keyOf(person);
      return key === NOBODY || data?.people.has(key) === true;
    },
    [data],
  );
  /** Whether the answer is about the employee with this id. */
  const isAnswered = useCallback((id: string) => data?.ids.has(id) === true, [data]);
  /** As they are now; undefined when the api gives no answer. */
  const latest = useCallback(
    async () => (asked === undefined ? undefined : fetchAnew(client, alikeQuery(asked)).catch(() => undefined)),
    [client, asked],
  );

  return {
    employees,
    room: data?.room ?? 0,
    /** The last comparison did not come; the earlier `employees` stay. */
    failed: query.isError && !query.data,
    retry: () => void refetch(),
    isCompared,
    isAnswered,
    latest,
  };
}

const distinct = (people: Named[]): Named[] => {
  const keys = new Set(people.map(keyOf));
  keys.delete(NOBODY);
  return [...keys].sort().map((key) => JSON.parse(key) as Named);
};
