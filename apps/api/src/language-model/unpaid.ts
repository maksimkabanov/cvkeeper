import Anthropic from '@anthropic-ai/sdk';

/**
 * The model answers nobody until the owner pays or raises a limit. The name is
 * what Sentry tells it apart by; the message is one
 * of `SAFE_MESSAGES` of `@repo/error-reporting`.
 */
export class UnpaidModelError extends Error {
  override readonly name = 'AiBillingProblem';

  constructor(options?: ErrorOptions) {
    super('The language model is out of credit or over its limit', options);
  }
}

/**
 * How the API begins the 400 of a spend limit set in the Console, and of an
 * empty balance. They have no code of their own, unlike the caps below.
 */
const UNPAID_MESSAGE =
  /^(You have reached your specified (workspace )?API usage limits|Your credit balance is too low)/;

/** The caps of the tier and of a contract, each a 429 like a rate limit. */
const UNPAID_CODES = new Set([
  'enforced_spend_limit_reached',
  'contract_spend_limit_reached',
]);

export function isUnpaid(error: unknown): boolean {
  if (!(error instanceof Anthropic.APIError)) return false;
  return (
    error.status === 402 ||
    UNPAID_CODES.has(error.errorCode ?? '') ||
    (error.status === 400 && UNPAID_MESSAGE.test(error.apiMessage ?? ''))
  );
}

/** Asks the model; throws `UnpaidModelError` when it refuses for want of money. */
export async function tellingUnpaid<T>(ask: () => Promise<T>): Promise<T> {
  try {
    return await ask();
  } catch (error) {
    throw isUnpaid(error) ? new UnpaidModelError({ cause: error }) : error;
  }
}
