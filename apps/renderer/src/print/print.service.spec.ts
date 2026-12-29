import { NotFoundException, ServiceUnavailableException } from '@nestjs/common';
import { RenderService } from '../render/render.service';
import { SAMPLE_RESUME } from '../render/sample-resume';
import { TemplateLibrary } from '../templates/template-library';
import { PrintBrowser } from './print-browser';
import { PrintService } from './print.service';

/**
 * Prints with a real headless Chromium (`pnpm --filter renderer exec
 * playwright-core install chromium-headless-shell`).
 */
jest.setTimeout(60_000);

/** Pages of a PDF as Chromium writes it: one `/Type /Page` object each. */
const pdfPages = (pdf: Buffer) =>
  pdf.toString('latin1').match(/\/Type\s*\/Page(?!s)/g)?.length ?? 0;

const TEMPLATE_IDS = new TemplateLibrary().list().map(({ meta }) => meta.id);

describe('PrintService', () => {
  const browser = new PrintBrowser();
  const service = new PrintService(
    new RenderService(new TemplateLibrary()),
    browser,
  );

  afterAll(() => browser.onApplicationShutdown());

  it.each(TEMPLATE_IDS)(
    'prints the sample resume with "%s" on the pages of the preview',
    async (templateId) => {
      const printed = await service.print({
        templateId,
        data: SAMPLE_RESUME,
      });
      expect(printed.fileName).toBe('Alex Morgan.pdf');
      expect(printed.pdf.subarray(0, 5).toString()).toBe('%PDF-');
      expect(printed.pages).toBeGreaterThan(1);
      expect(pdfPages(printed.pdf)).toBe(printed.pages);
      // The structure a screen reader goes by.
      expect(printed.pdf.toString('latin1')).toMatch(/\/StructTreeRoot\s/);
      // Arial, or Liberation Sans of the same widths where there is no Arial.
      expect(printed.pdf.toString('latin1')).toMatch(
        /\/FontName\s*\/[A-Z]{6}\+(Arial|LiberationSans)/,
      );
    },
  );

  it.each(TEMPLATE_IDS)(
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

  it.each([
    ['nothing without a company', {}, null],
    ['the person when asked to', { settings: { showFooter: true } }, ''],
    ['the company and the person', { brand: { name: '<Acme>' } }, '<Acme> · '],
    [
      'nothing when it is off',
      { brand: { name: 'Acme' }, settings: { showFooter: false } },
      null,
    ],
  ])('puts under the pages after the first %s', async (_what, more, start) => {
    const rendering = new RenderService(new TemplateLibrary());
    const context = await (await browser.get()).newContext();
    try {
      for (const templateId of TEMPLATE_IDS) {
        const request = { templateId, data: SAMPLE_RESUME, ...more };
        const page = await context.newPage();
        await page.setContent(rendering.document(request).html);
        await page.waitForFunction(
          "document.documentElement.style.getPropertyValue('--pg-scale')",
        );
        const pages = await page.evaluate<
          { texts: string[]; overlaps: boolean }[]
        >(`
          Array.from(document.querySelectorAll('.pg-page'), (each) => {
            const footer = each.querySelector('.pg-footer');
            return {
              texts: Array.from(footer?.children ?? [], (part) => part.textContent),
              overlaps: footer !== null && footer.getBoundingClientRect().top <
                each.querySelector('.pg-body').getBoundingClientRect().bottom,
            };
          })`);
        expect(pages.length).toBeGreaterThan(1);
        expect(pages.map(({ texts }) => texts)).toEqual(
          pages.map((_, index) =>
            index === 0 || start === null
              ? []
              : [`${start}Alex Morgan`, `${index + 1} / ${pages.length}`],
          ),
        );
        expect(pages.some(({ overlaps }) => overlaps)).toBe(false);
      }
    } finally {
      await context.close();
    }
  });

  it('refuses an unknown template before printing', async () => {
    await expect(
      service.print({ templateId: 'missing', data: {} }),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('gives up on a page that never finishes its layout', async () => {
    await expect(
      service.printHtml('<!DOCTYPE html><p>no paginator</p>', 500),
    ).rejects.toBeInstanceOf(ServiceUnavailableException);
  });

  it('keeps printing after Chromium has crashed', async () => {
    const running = await browser.get();
    await running.close();
    const printed = await service.print({
      templateId: 'simple',
      data: { basics: { name: 'Анна' } },
    });
    expect(printed.fileName).toBe('Анна.pdf');
    expect(printed.pages).toBe(1);
  });

  it('lets the other print end in a Chromium that was given up', async () => {
    const own = new PrintBrowser();
    const printer = new PrintService(
      new RenderService(new TemplateLibrary()),
      own,
    );
    const slow = await own.get();
    const other = printer.print({ templateId: 'simple', data: SAMPLE_RESUME });
    while (slow.contexts().length === 0) {
      await new Promise((resolve) => setTimeout(resolve, 1));
    }
    own.discard(own.get());

    expect((await other).pages).toBeGreaterThan(1);
    expect(await own.get()).not.toBe(slow);
    await own.onApplicationShutdown();
    expect(slow.isConnected()).toBe(false);
  });

  it('prints in a new Chromium when the running one hangs', async () => {
    const hung = await browser.get();
    const session = await hung.newBrowserCDPSession();
    const { processInfo } = await session.send('SystemInfo.getProcessInfo');
    const pid = processInfo.find(({ type }) => type === 'browser')!.id;
    process.kill(pid, 'SIGSTOP');
    try {
      // Both places are taken, so a print after them needs one to be free again
      const stuck = [1, 2].map(() => service.printHtml('<p>stuck</p>', 500));
      for (const result of await Promise.allSettled(stuck)) {
        expect(result).toMatchObject({
          status: 'rejected',
          reason: expect.any(ServiceUnavailableException) as unknown,
        });
      }
      const printed = await service.print({
        templateId: 'simple',
        data: { basics: { name: 'Anna' } },
      });
      expect(printed.pages).toBe(1);
      expect(await browser.get()).not.toBe(hung);
    } finally {
      process.kill(pid, 'SIGKILL');
    }
    // The end of the old one must not take the new one away
    const current = await browser.get();
    while (hung.isConnected()) {
      await new Promise((resolve) => setTimeout(resolve, 1));
    }
    expect(await browser.get()).toBe(current);
  });
});
