import Anthropic from '@anthropic-ai/sdk';
import { UnpaidModelError } from '../language-model/unpaid';
import {
  ClaudeResumeExtractor,
  INPUT_TOKENS_MAX,
} from './claude-resume-extractor';
import { ModelBusyError } from './resume-extractor';
import { docxOf, p } from '../../test/docx-file';
import { TEXT_MAX_LENGTH } from './docx/docx-part';

const PDF = Buffer.from('%PDF-1.7 test');

describe('ClaudeResumeExtractor', () => {
  const countTokens = jest.fn();
  const create = jest.fn();
  const extractor = new ClaudeResumeExtractor({
    messages: { countTokens, create },
  } as unknown as Anthropic);

  const answer = (body: unknown, stop_reason = 'end_turn') => ({
    stop_reason,
    usage: { input_tokens: 1, output_tokens: 1 },
    content: [
      { type: 'thinking', thinking: '' },
      { type: 'text', text: JSON.stringify(body) },
    ],
  });

  beforeEach(() => {
    jest.resetAllMocks();
    countTokens.mockResolvedValue({ input_tokens: 3000 });
  });

  it('is off without a key', () => {
    expect(new ClaudeResumeExtractor(undefined).enabled).toBe(false);
    expect(extractor.enabled).toBe(true);
  });

  it.each([
    ['429 that says when', 429, { 'retry-after': '20' }, 20_000],
    ['429 that does not', 429, {}, 10_000],
    ['429 with a very long wait', 429, { 'retry-after': '86400' }, 300_000],
    ['overload', 529, {}, 10_000],
  ])('asks for another time after a %s', async (_name, status, headers, ms) => {
    create.mockRejectedValue(
      Anthropic.APIError.generate(status, {}, '', new Headers(headers)),
    );

    const error: unknown = await extractor.read(PDF).catch((e: unknown) => e);

    expect(error).toBeInstanceOf(ModelBusyError);
    expect(error).toMatchObject({ retryAfterMs: ms });
  });

  it('sends the file and joins the parts of the resume without blanks', async () => {
    create
      .mockResolvedValueOnce(
        answer({
          isResume: true,
          resume: {
            basics: { name: ' Jane Doe ', email: '', location: { city: '' } },
            work: [{ id: 'w1', name: 'Acme', highlights: ['Led', ' '] }],
            projects: [],
          },
        }),
      )
      .mockResolvedValueOnce(
        answer({ isResume: true, resume: { skills: [{ name: 'Go' }] } }),
      );

    await expect(extractor.read(PDF)).resolves.toEqual({
      basics: { name: 'Jane Doe' },
      work: [{ id: 'w1', name: 'Acme', highlights: ['Led'] }],
      skills: [{ name: 'Go' }],
    });
    expect(create).toHaveBeenCalledTimes(2);
    const [request] = create.mock.calls[0] as [
      Anthropic.MessageCreateParamsNonStreaming,
    ];
    expect(request.messages[0].content[0]).toMatchObject({
      type: 'document',
      source: { data: PDF.toString('base64') },
    });
  });

  it('takes an address broken between two lines from the links of the file', async () => {
    const pdf = Buffer.from(
      '%PDF-1.4 /URI (https://www.linkedin.com/in/jane-doe?jobid=1&lipi=urn%3Ali)',
    );
    create
      .mockResolvedValueOnce(
        answer({
          isResume: true,
          resume: {
            basics: {
              profiles: [
                {
                  network: 'LinkedIn',
                  username: 'janedoe',
                  url: 'https://www.linkedin.com/in/janedoe',
                },
              ],
            },
          },
        }),
      )
      .mockResolvedValueOnce(answer({ isResume: true, resume: {} }));

    await expect(extractor.read(pdf)).resolves.toEqual({
      basics: {
        profiles: [
          {
            network: 'LinkedIn',
            username: 'jane-doe',
            url: 'https://www.linkedin.com/in/jane-doe',
          },
        ],
      },
    });
  });

  it('sends the text of a DOCX file, not the file', async () => {
    create.mockResolvedValue(
      answer({ isResume: true, resume: { basics: { name: 'Jane Doe' } } }),
    );

    await extractor.read(docxOf(p('Jane Doe') + p('Engineer')));

    const [request] = create.mock.calls[0] as [
      Anthropic.MessageCreateParamsNonStreaming,
    ];
    expect(request.messages[0].content[0]).toEqual({
      type: 'document',
      source: {
        type: 'text',
        media_type: 'text/plain',
        data: 'Jane Doe\nEngineer',
      },
    });
  });

  it.each([
    ['TOO_LONG', docxOf(p('a'.repeat(TEXT_MAX_LENGTH + 1)))],
    ['NOT_A_RESUME', docxOf(p(''))],
    [
      'UNREADABLE',
      docxOf('', { files: { 'word/document.xml': '<w>Jane Doe' } }),
    ],
  ])(
    'blames a DOCX file before asking the model: %s',
    async (problem, file) => {
      const error: unknown = await extractor
        .read(file)
        .catch((e: unknown) => e);

      expect(error).toMatchObject({ problem });
      // A cause is logged, and it may quote the file
      expect(error).not.toHaveProperty('cause');
      expect(countTokens).not.toHaveBeenCalled();
    },
  );

  it('refuses a long file before paying for it', async () => {
    countTokens.mockResolvedValue({ input_tokens: INPUT_TOKENS_MAX + 1 });

    await expect(extractor.read(PDF)).rejects.toMatchObject({
      problem: 'TOO_LONG',
    });
    expect(create).not.toHaveBeenCalled();
  });

  it.each([
    ['NOT_A_RESUME', answer({ isResume: false, resume: {} })],
    ['NOT_A_RESUME', answer({ isResume: true, resume: { work: [] } })],
    ['TOO_LONG', answer({}, 'max_tokens')],
    ['UNREADABLE', answer({}, 'refusal')],
  ])('blames the file: %s', async (problem, message) => {
    create.mockResolvedValue(message);

    await expect(extractor.read(PDF)).rejects.toMatchObject({ problem });
  });

  it('blames the file for a 400 of the check and nothing else', async () => {
    const error = (status: number) =>
      Anthropic.APIError.generate(status, undefined, 'no', new Headers());

    countTokens.mockRejectedValueOnce(error(400));
    await expect(extractor.read(PDF)).rejects.toMatchObject({
      problem: 'UNREADABLE',
    });

    countTokens.mockRejectedValueOnce(error(500));
    await expect(extractor.read(PDF)).rejects.toBeInstanceOf(ModelBusyError);

    create.mockRejectedValue(error(400));
    await expect(extractor.read(PDF)).rejects.toBeInstanceOf(
      Anthropic.BadRequestError,
    );
  });

  it('does not blame the file for the spend limit, also a 400', async () => {
    const message =
      'You have reached your specified workspace API usage limits.';
    countTokens.mockRejectedValue(
      Anthropic.APIError.generate(
        400,
        { error: { type: 'invalid_request_error', message } },
        undefined,
        new Headers(),
      ),
    );

    await expect(extractor.read(PDF)).rejects.toBeInstanceOf(UnpaidModelError);
  });
});
