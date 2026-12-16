import { NotFoundException, ServiceUnavailableException } from '@nestjs/common';
import { RenderService } from '../render/render.service';
import { SAMPLE_RESUME } from '../render/sample-resume';
import { TemplateLibrary } from '../templates/template-library';
import { PrintBrowser } from './print-browser';
import { PRINTS_PER_HOUR, PrintService } from './print.service';
import { TooManyPrintsException } from './too-many-prints';

/**
 * Prints with a real headless Chromium (`pnpm --filter renderer exec
 * playwright-core install chromium-headless-shell`).
 */
jest.setTimeout(60_000);

/** Pages of a PDF as Chromium writes it: one `/Type /Page` object each. */
const pdfPages = (pdf: Buffer) =>
  pdf.toString('latin1').match(/\/Type\s*\/Page(?!s)/g)?.length ?? 0;

describe('PrintService', () => {
  const browser = new PrintBrowser();
  const service = new PrintService(
    new RenderService(new TemplateLibrary()),
    browser,
  );

  afterAll(() => browser.onModuleDestroy());

  it.each(['classic', 'highlight', 'simple'])(
    'prints the sample resume with "%s" on the pages of the preview',
    async (templateId) => {
      const printed = await service.print('a', {
        templateId,
        data: SAMPLE_RESUME,
      });
      expect(printed.fileName).toBe('Alex Morgan.pdf');
      expect(printed.pdf.subarray(0, 5).toString()).toBe('%PDF-');
      expect(printed.pages).toBeGreaterThan(1);
      expect(pdfPages(printed.pdf)).toBe(printed.pages);
      // Arial, or Liberation Sans of the same widths where there is no Arial.
      expect(printed.pdf.toString('latin1')).toMatch(
        /\/FontName\s*\/[A-Z]{6}\+(Arial|LiberationSans)/,
      );
    },
  );

  it.each(['classic', 'highlight', 'simple'])(
    'splits a paragraph longer than a page between its lines with "%s"',
    async (templateId) => {
      const words = Array.from({ length: 1500 }, (_, i) => `word${i}`);
      const { html } = new RenderService(new TemplateLibrary()).document({
        templateId,
        data: { basics: { name: 'Alex Morgan', summary: words.join(' ') } },
      });

      const context = await (await browser.get()).newContext();
      try {
        const page = await context.newPage();
        await page.setContent(html);
        // Set once the content is on its pages.
        await page.waitForFunction(
          "document.documentElement.style.getPropertyValue('--pg-scale')",
        );
        const pages = await page.evaluate<
          { words: string[]; overflows: boolean }[]
        >(`
          Array.from(document.querySelectorAll('.pg-pages .pg-body'), (body) => ({
            words: body.textContent.match(/word\\d+/g) ?? [],
            overflows: body.firstElementChild.getBoundingClientRect().bottom >
              body.getBoundingClientRect().bottom + 1,
          }))`);

        expect(pages.length).toBeGreaterThan(1);
        // The text starts on the first page: none is left for the name alone.
        expect(pages.every((each) => each.words.length > 0)).toBe(true);
        expect(pages.some((each) => each.overflows)).toBe(false);
        expect(pages.flatMap((each) => each.words)).toEqual(words);
      } finally {
        await context.close();
      }
    },
  );

  it('refuses an unknown template before printing', async () => {
    await expect(
      service.print('a', { templateId: 'missing', data: {} }),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('gives up on a page that never finishes its layout', async () => {
    await expect(
      service.printHtml('<!DOCTYPE html><p>no paginator</p>', 500),
    ).rejects.toBeInstanceOf(ServiceUnavailableException);
  });

  it('counts only the prints that gave a PDF', async () => {
    const limited = new PrintService(
      new RenderService(new TemplateLibrary()),
      browser,
    );
    const pdf = { pdf: Buffer.from('%PDF-'), pages: 1 };
    const print = () => limited.print('a', { templateId: 'simple', data: {} });

    const printHtml = jest.spyOn(limited, 'printHtml');
    printHtml.mockRejectedValueOnce(new ServiceUnavailableException());
    await expect(print()).rejects.toBeInstanceOf(ServiceUnavailableException);

    printHtml.mockResolvedValue(pdf);
    for (let i = 0; i < PRINTS_PER_HOUR; i += 1) await print();
    await expect(print()).rejects.toBeInstanceOf(TooManyPrintsException);
    expect(printHtml).toHaveBeenCalledTimes(PRINTS_PER_HOUR + 1);
  });

  it('keeps printing after Chromium has crashed', async () => {
    const running = await browser.get();
    await running.close();
    const printed = await service.print('a', {
      templateId: 'simple',
      data: { basics: { name: 'Анна' } },
    });
    expect(printed.fileName).toBe('Анна.pdf');
    expect(printed.pages).toBe(1);
  });
});
