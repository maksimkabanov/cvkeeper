import { Prisma } from '../generated/client';
import type { PeopleSearchDto } from './people.dto';
import {
  documentPattern,
  skillPattern,
  wordPattern,
  wordsOf,
} from './patterns';

/** A job or a project with technologies; what the profile leaves out is null. */
export type EntryRow = {
  section: 'work' | 'projects';
  name: string | null;
  position: string | null;
  startDate: string | null;
  endDate: string | null;
  keywords: unknown;
};

export type PersonRow = {
  id: string;
  title: string;
  project: string;
  updatedAt: Date;
  employeeId: string | null;
  employeeName: string | null;
  name: string | null;
  label: string | null;
  languages: unknown;
  entries: EntryRow[] | null;
};

/** `(@ like_regex "..." flag "i" && ...)` of a path in JSON. */
const like = (patterns: string[]) =>
  patterns
    .map((pattern) => `@ like_regex ${JSON.stringify(pattern)} flag "i"`)
    .join(' && ');

const holds = (places: string[], patterns: string[]) =>
  places.map((place) => `exists(${place} ? (${like(patterns)}))`).join(' || ');

/** Where a profile names technologies. */
const SKILL_PLACES = [
  '@.work[*].keywords[*]',
  '@.projects[*].keywords[*]',
  '@.skills[*].keywords[*]',
  '@.skills[*].name',
];
const TITLE_PLACES = ['@.basics.label', '@.work[*].position'];

const matches = (condition: string) =>
  Prisma.sql`AND jsonb_path_exists(doc, ${`lax $ ? (${condition})`}::jsonpath)`;

const ENTRIES = Prisma.sql`(
  SELECT jsonb_agg(jsonb_build_object(
    'section', section, 'name', item ->> 'name', 'position', item ->> 'position',
    'startDate', item ->> 'startDate', 'endDate', item ->> 'endDate',
    'keywords', item -> 'keywords'))
  FROM (
    SELECT 'work' AS section, jsonb_path_query(doc, 'lax $.work[*] ? (exists(@.keywords[*]))') AS item
    UNION ALL
    SELECT 'projects', jsonb_path_query(doc, 'lax $.projects[*] ? (exists(@.keywords[*]))')
  ) AS named)`;

/**
 * The profiles in `scope` that name everything asked for, with what is needed
 * to count years and to judge a level. It reads all documents of the company,
 * so each is unpacked once (OFFSET 0 keeps the inner query apart).
 */
export function peopleQuery(
  scope: Prisma.Sql,
  { skills = [], title, language, text }: PeopleSearchDto,
): Prisma.Sql {
  const conditions = [
    ...skills.map(({ name }) =>
      matches(holds(SKILL_PLACES, [skillPattern(name)])),
    ),
    ...(title
      ? [matches(holds(TITLE_PLACES, wordsOf(title).map(wordPattern)))]
      : []),
    ...wordsOf(text ?? '').map(
      (word) => Prisma.sql`AND doc::text ~* ${documentPattern(word)}`,
    ),
  ];
  return Prisma.sql`
    SELECT id, title, project, "updatedAt", "employeeId", "employeeName",
      doc #>> '{basics,name}' AS name,
      doc #>> '{basics,label}' AS label,
      ${language ? Prisma.sql`doc -> 'languages'` : Prisma.sql`NULL`} AS languages,
      ${skills.length > 0 ? ENTRIES : Prisma.sql`NULL`} AS entries
    FROM (
      SELECT id, title, project, "updatedAt", "employeeId",
        (SELECT "fullName" FROM "Employee"
          WHERE "Employee".id = "ProfileData"."employeeId") AS "employeeName",
        -- Unpacked here. The address of the photo is no text to be found
        content #- '{basics,image}' AS doc
      FROM "ProfileData"
      WHERE ${scope}
      OFFSET 0
    ) AS searched
    WHERE true ${conditions.length > 0 ? Prisma.join(conditions, ' ') : Prisma.empty}`;
}

/** All that the profiles of an employee say of technologies. */
export type EmployeeProfileRow = {
  employeeId: string;
  skills: unknown;
  entries: EntryRow[] | null;
};

/**
 * What the profiles of these employees say of technologies. It finds them by
 * the index of `employeeId`, so it costs as much as they have, whatever the
 * size of the company.
 */
export const employeeProfilesQuery = (employeeIds: string[]): Prisma.Sql =>
  Prisma.sql`
    SELECT "employeeId", doc -> 'skills' AS skills, ${ENTRIES} AS entries
    FROM (
      SELECT id, "employeeId", "createdAt",
        -- Unpacked once, here
        content #- '{basics}' AS doc
      FROM "ProfileData"
      WHERE "employeeId" IN (${Prisma.join(employeeIds)})
      OFFSET 0
    ) AS chosen
    ORDER BY "createdAt", id`;
