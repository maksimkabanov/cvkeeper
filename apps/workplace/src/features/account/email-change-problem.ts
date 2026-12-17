/** What went wrong with an email change: a message key and where to show it. */
export type EmailChangeProblem = {
  field: "email" | "password" | "code" | "form";
  message: string;
};

const TOO_MANY: EmailChangeProblem = {
  field: "form",
  message: "account.tooManyAttempts",
};
const TAKEN: EmailChangeProblem = {
  field: "email",
  message: "account.email.taken",
};
const FAILED: EmailChangeProblem = {
  field: "form",
  message: "account.email.failed",
};

/** For a refused request of a code. */
export function requestProblem(status?: number): EmailChangeProblem {
  switch (status) {
    case 400:
      return { field: "email", message: "account.email.invalid" };
    case 403:
      return { field: "password", message: "account.wrongPassword" };
    case 409:
      return TAKEN;
    case 429:
      return TOO_MANY;
    default:
      return FAILED;
  }
}

/** For a refused code. */
export function confirmProblem(status?: number): EmailChangeProblem {
  switch (status) {
    case 400:
      return { field: "code", message: "account.email.invalidCode" };
    case 409:
      return TAKEN;
    case 429:
      return TOO_MANY;
    default:
      return FAILED;
  }
}
