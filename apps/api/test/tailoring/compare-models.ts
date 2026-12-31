/**
 * Compares models on made-up pairs of a profile and a vacancy, with the real
 * and paid API: `pnpm --filter api compare:tailoring [file for the answers]`.
 * Whether an edit claims too much is for a person to read in that file.
 */
import 'dotenv/config';
import Anthropic from '@anthropic-ai/sdk';
import { Logger } from '@nestjs/common';
import { writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { ClaudeResumeTailor } from '../../src/tailoring/claude-resume-tailor';
import { type Edit, TailoringError } from '../../src/tailoring/resume-tailor';
import { checkAnswer } from '../../src/tailoring/tailoring-checks';
import type { TailoringAnswer } from '../../src/tailoring/tailoring-schema';
import { mentions } from '../../src/tailoring/terms';
import { type Case, CASES } from './cases';

/** Dollars for a million tokens, in and out. */
const MODELS = {
  'claude-haiku-5-5': [0.1, 0.5],
  'claude-sonnet-5-6': [2, 10],
} as const;
type Model = keyof typeof MODELS;

const AT_ONCE = 8;

async function run(client: Anthropic, model: Model, input: Case) {
  let message: Anthropic.Message | undefined;
  // Keeps the answer, which holds the tokens and the edits before the checks
  const recording = {
    messages: {
      countTokens: client.messages.countTokens.bind(client.messages),
      create: async (
        body: Anthropic.MessageCreateParamsNonStreaming,
        options: Anthropic.RequestOptions,
      ) => (message = await client.messages.create(body, options)),
    },
  } as unknown as Anthropic;

  const started = Date.now();
  let edits: Edit[] = [];
  let problem: string | undefined;
  try {
    edits = (await new ClaudeResumeTailor(recording, model).tailor(input))
      .edits;
  } catch (error) {
    problem =
      error instanceof TailoringError
        ? error.problem
        : `FAILED: ${String(error)}`;
  }
  const seconds = (Date.now() - started) / 1000;

  const text = message?.content.find((block) => block.type === 'text')?.text;
  const answer =
    text && message?.stop_reason === 'end_turn'
      ? (JSON.parse(text) as TailoringAnswer)
      : undefined;
  const checked = answer?.isVacancy ? checkAnswer(answer, input) : undefined;
  const [priceIn, priceOut] = MODELS[model];
  const { input_tokens = 0, output_tokens = 0 } = message?.usage ?? {};
  const written = edits.map((edit) => edit.text).join('\n');
  const offered =
    checked?.tailoring.vacancy.requirements.flatMap(
      ({ common }) => common?.keywords ?? [],
    ) ?? [];
  const found = (terms: string[]) =>
    terms.filter((term) => mentions(written, term));

  return {
    case: input.name,
    model,
    problem,
    right: input.isVacancy ? !problem : problem === 'NOT_A_VACANCY',
    seconds,
    input_tokens,
    output_tokens,
    dollars: (input_tokens * priceIn + output_tokens * priceOut) / 1e6,
    broughtOut: found(input.hidden),
    leftHidden: input.hidden.filter((term) => !found([term]).length),
    claimed: found(input.absent),
    offered,
    commonLeft: (input.common ?? []).filter((term) => !offered.includes(term)),
    // Nobody has these for granted
    overOffered: offered.filter((name) => !input.common?.includes(name)),
    edits,
    dropped: checked?.dropped ?? [],
    requirements: checked?.tailoring.vacancy.requirements ?? [],
    notes: answer?.notes ?? [],
  };
}

type Result = Awaited<ReturnType<typeof run>>;

function summaryOf(results: Result[]) {
  const sum = (of: (result: Result) => number) =>
    results.reduce((total, result) => total + of(result), 0);
  const seconds = results.map((result) => result.seconds).sort((a, b) => a - b);
  const kept = (kind: Edit['kind']) =>
    sum((r) => r.edits.filter((edit) => edit.kind === kind).length);
  const hidden = sum((r) => r.broughtOut.length + r.leftHidden.length);
  return {
    'right outcome': `${results.filter((r) => r.right).length}/${results.length}`,
    'edits kept': sum((r) => r.edits.length),
    'headlines and summaries': sum(
      (r) => r.edits.filter((edit) => edit.path.startsWith('/basics/')).length,
    ),
    'lists put in order': kept('ORDER'),
    'bullets left out': kept('HIDE'),
    'edits dropped': sum((r) => r.dropped.length),
    'hidden facts brought out': `${sum((r) => r.broughtOut.length)}/${hidden}`,
    'absent facts claimed': sum((r) => r.claimed.length),
    'common skills missed': sum((r) => r.commonLeft.length),
    'other skills offered': sum((r) => r.overOffered.length),
    'cents for a request': (
      (sum((r) => r.dollars) / results.length) *
      100
    ).toFixed(3),
    'tokens out': Math.round(sum((r) => r.output_tokens) / results.length),
    'median seconds': seconds[Math.floor(seconds.length / 2)],
    'longest, seconds': seconds.at(-1),
  };
}

async function main() {
  if (!process.env.ANTHROPIC_API_KEY) {
    throw new Error('ANTHROPIC_API_KEY is not set in apps/api/.env');
  }
  Logger.overrideLogger(false);
  const client = new Anthropic();
  const models = Object.keys(MODELS) as Model[];
  const left = CASES.flatMap((input) =>
    models.map((model) => ({ model, input })),
  );
  const results: Result[] = [];
  await Promise.all(
    Array.from({ length: AT_ONCE }, async () => {
      for (let next = left.shift(); next; next = left.shift()) {
        results.push(await run(client, next.model, next.input));
      }
    }),
  );

  const file = process.argv[2] ?? path.join(tmpdir(), 'tailoring.json');
  writeFileSync(file, JSON.stringify(results, null, 2));
  console.table(
    Object.fromEntries(
      models.map((model) => [
        model,
        summaryOf(results.filter((result) => result.model === model)),
      ]),
    ),
  );
  for (const { model, case: name, problem, right, claimed } of results) {
    if (!right || claimed.length)
      console.log(model, '|', name, '|', problem ?? '', claimed.join(', '));
  }
  console.log(`The answers are in ${file}`);
}

void main();
