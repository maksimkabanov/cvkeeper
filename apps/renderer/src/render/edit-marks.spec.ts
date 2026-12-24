import type { Page } from 'playwright-core';
import { PrintBrowser } from '../print/print-browser';
import { TemplateLibrary } from '../templates/template-library';
import { RenderService } from './render.service';
import { SAMPLE_RESUME } from './sample-resume';

// Starting Chromium takes a while on a busy machine
jest.setTimeout(20_000);

interface Laid {
  height: number;
  marks?: {
    path: string;
    fields: string[];
    left: number;
    top: number;
    width: number;
    height: number;
  }[];
}

/** What a page tells the window it is shown in, laid out by a real browser. */
describe('marks of a laid out page', () => {
  const browser = new PrintBrowser();
  const service = new RenderService(new TemplateLibrary());

  afterAll(() => browser.onApplicationShutdown());

  const open = async (
    width: number,
    editable: boolean,
    data: Record<string, unknown> = SAMPLE_RESUME,
  ) => {
    const context = await (
      await browser.get()
    ).newContext({ viewport: { width, height: 900 } });
    const page: Page = await context.newPage();
    await page.addInitScript(
      `window.laid = new Promise((resolve) => {
        window.addEventListener('message', (event) => resolve(event.data));
      });`,
    );
    const html = service.render({
      templateId: 'classic',
      data,
      editable,
    });
    await page.route('**/*', (route) =>
      route.fulfill({ contentType: 'text/html; charset=utf-8', body: html }),
    );
    await page.goto('http://preview.invalid/');
    return { page, laid: await page.evaluate<Laid>('window.laid') };
  };

  it('is as tall as its pages, also in a taller window', async () => {
    const { page, laid } = await open(390, true, { basics: { name: 'Ann' } });
    expect(laid.height).toBeGreaterThan(400);
    expect(laid.height).toBeLessThan(600);
    await page.context().close();
  });

  // Full size, and scaled down to a phone
  it.each([1000, 390])(
    'says where each element is at a width of %i',
    async (width) => {
      const { page, laid } = await open(width, true);
      const marks = laid.marks ?? [];
      const name = marks.find((mark) => mark.fields.includes('name'));
      const last = marks.filter((mark) => mark.path === 'languages[2]').at(-1);
      for (const [mark, text] of [
        [name, 'Alex Morgan'],
        [last, 'Catalan (Intermediate)'],
      ] as const) {
        if (!mark) throw new Error(`No mark for ${text}`);
        expect(mark.left).toBeGreaterThanOrEqual(0);
        expect(mark.left + mark.width).toBeLessThanOrEqual(width);
        expect(mark.top + mark.height).toBeLessThanOrEqual(laid.height);
        // The element is where its mark says
        const found = await page.evaluate(
          `(() => {
            const y = ${mark.top + mark.height / 2};
            window.scrollTo(0, y - 300);
            const x = ${mark.left + mark.width / 2};
            return document.elementFromPoint(x, y - window.scrollY)?.textContent;
          })()`,
        );
        expect(found).toBe(text);
      }
      await page.context().close();
    },
  );

  it('says nothing of a page that is not edited', async () => {
    const { page, laid } = await open(1000, false);
    expect(laid.height).toBeGreaterThan(0);
    expect(laid.marks).toBeUndefined();
    await page.context().close();
  });
});
