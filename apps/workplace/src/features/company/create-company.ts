/** State of the way to the account page that opens the form for a new company there. */
export const CREATE_COMPANY = { createCompany: true } as const;

export const asksForCompany = (state: unknown): boolean =>
  typeof state === "object" && state !== null && "createCompany" in state;
