/** Off unless switched on, as companies are not ready for everybody. */
export const companiesEnabled = (env: NodeJS.ProcessEnv = process.env) =>
  env.COMPANIES_ENABLED === 'true';
