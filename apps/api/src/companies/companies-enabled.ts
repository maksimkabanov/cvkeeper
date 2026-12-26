/**
 * Who may make a company: everybody, only who holds a plan of a company (from
 * an invitation to it), or nobody. Off unless set, as companies are not ready
 * for everybody.
 */
export type CompaniesOpenTo = 'everybody' | 'invited' | 'nobody';

export function companiesOpenTo(
  env: NodeJS.ProcessEnv = process.env,
): CompaniesOpenTo {
  if (env.COMPANIES_ENABLED === 'true') return 'everybody';
  return env.COMPANIES_ENABLED === 'invited' ? 'invited' : 'nobody';
}

/** Whether there are companies at all, even if not everybody may make one. */
export const companiesEnabled = (env?: NodeJS.ProcessEnv): boolean =>
  companiesOpenTo(env) !== 'nobody';
