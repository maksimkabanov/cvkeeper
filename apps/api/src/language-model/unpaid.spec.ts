import Anthropic from '@anthropic-ai/sdk';
import { tellingUnpaid, UnpaidModelError } from './unpaid';

const refusal = (
  status: number,
  type: string,
  message: string,
  error_code?: string,
) =>
  Anthropic.APIError.generate(
    status,
    {
      error: { type, message, ...(error_code && { details: { error_code } }) },
    },
    undefined,
    new Headers(),
  );

const ask = (error: Error) => tellingUnpaid(() => Promise.reject(error));

describe('tellingUnpaid', () => {
  it.each([
    ['a payment problem', refusal(402, 'billing_error', 'Check your payment')],
    [
      'an empty balance',
      refusal(
        400,
        'invalid_request_error',
        'Your credit balance is too low to access the Anthropic API.',
      ),
    ],
    [
      'the limit of the organization',
      refusal(
        400,
        'invalid_request_error',
        'You have reached your specified API usage limits. You will regain access on 2027-01-01.',
      ),
    ],
    [
      'the limit of the workspace',
      refusal(
        400,
        'invalid_request_error',
        'You have reached your specified workspace API usage limits.',
      ),
    ],
    [
      'the cap of the tier',
      refusal(
        429,
        'rate_limit_error',
        'You have reached your API usage limits',
        'enforced_spend_limit_reached',
      ),
    ],
    [
      'the cap of a contract',
      refusal(
        429,
        'rate_limit_error',
        'You have reached your API usage limits',
        'contract_spend_limit_reached',
      ),
    ],
  ])('tells %s', async (_name, error) => {
    await expect(ask(error)).rejects.toBeInstanceOf(UnpaidModelError);
  });

  it.each([
    ['a bad request', refusal(400, 'invalid_request_error', 'Invalid PDF')],
    ['too many requests', refusal(429, 'rate_limit_error', 'Slow down')],
    ['an overload', refusal(529, 'overloaded_error', 'Overloaded')],
    ['another error', new Error('Your credit balance is too low')],
  ])('leaves %s as it is', async (_name, error) => {
    await expect(ask(error)).rejects.toBe(error);
  });
});
