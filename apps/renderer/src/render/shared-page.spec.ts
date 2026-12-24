import type { Page } from 'playwright-core';
import { PrintBrowser } from '../print/print-browser';
import { TemplateLibrary } from '../templates/template-library';
import { RenderService } from './render.service';
import { SAMPLE_RESUME } from './sample-resume';

/** Opens shared pages in a real headless Chromium, as the print tests do. */
jest.setTimeout(60_000);

const PHONE = { width: 375, height: 812 };
const TURNED_PHONE = { width: 812, height: 375 };
const COMPUTER = { width: 1280, height: 800 };

const library = new TemplateLibrary();
const TEMPLATE_IDS = library.list().map(({ meta }) => meta.id);

/** What a reader sees: whether there are pages, and how wide it all is. */
const look = (page: Page) =>
  page.evaluate<{ pages: number; width: number; text: string }>(`({
    pages: Array.from(document.querySelectorAll('.pg-pages .pg-page'))
      .filter((each) => each.getClientRects().length > 0).length,
    width: Math.max(...Array.from(document.querySelectorAll('.cv *'), (each) => {
      // The text of an element may stick out of its box
      const text = document.createRange();
      text.selectNodeContents(each);
      return Math.max(each.getBoundingClientRect().right,
        text.getBoundingClientRect().right);
    })),
    text: document.body.innerText,
  })`);

describe('shared page', () => {
  const browser = new PrintBrowser();
  const service = new RenderService(library);

  afterAll(() => browser.onApplicationShutdown());

  async function open(
    html: string,
    viewport: { width: number; height: number },
    use: (page: Page) => Promise<void>,
  ) {
    const context = await (await browser.get()).newContext({ viewport });
    try {
      const page = await context.newPage();
      await page.setContent(html);
      await page.waitForFunction(
        `document.documentElement.dataset.pgView ||
          document.documentElement.style.getPropertyValue('--pg-scale')`,
      );
      await use(page);
    } finally {
      await context.close();
    }
  }

  it.each(TEMPLATE_IDS)(
    'fits a phone without pages with "%s", and has them once it is turned',
    async (templateId) => {
      const html = service.renderShared({ templateId, data: SAMPLE_RESUME });
      await open(html, PHONE, async (page) => {
        const upright = await look(page);
        expect(upright.pages).toBe(0);
        expect(upright.width).toBeLessThanOrEqual(PHONE.width);
        expect(upright.text).toContain('Alex Morgan');

        await page.setViewportSize(TURNED_PHONE);
        await page.waitForSelector('html:not([data-pg-view])');
        const turned = await look(page);
        expect(turned.pages).toBeGreaterThan(1);
        expect(turned.text.match(/Alex Morgan/g)).toHaveLength(1);
      });
    },
  );

  it.each(TEMPLATE_IDS)(
    'cuts off no long word on a phone with "%s"',
    async (templateId) => {
      const long = 'https://example.com/' + 'a-long-address-'.repeat(8);
      const html = service.renderShared({
        templateId,
        settings: { tagStyle: 'pill', showPhoto: true },
        data: {
          basics: {
            ...SAMPLE_RESUME.basics,
            name: 'Александр Константинопольский',
            summary: long,
          },
          work: [
            {
              name: long,
              position: long,
              startDate: '2021-04',
              highlights: [long],
              keywords: [
                'Enterprise integration patterns with Apache Camel and Kafka',
              ],
            },
          ],
          projects: [{ name: long }],
        },
        brand: { name: long.slice(0, 100), website: long, email: long },
      });
      await open(html, PHONE, async (page) => {
        expect((await look(page)).width).toBeLessThanOrEqual(PHONE.width);
      });
    },
  );

  it('has the pages of the preview on a computer', async () => {
    const request = { templateId: 'classic', data: SAMPLE_RESUME };
    let shared = 0;
    await open(service.renderShared(request), COMPUTER, async (page) => {
      shared = (await look(page)).pages;
    });
    await open(service.render(request), COMPUTER, async (page) => {
      expect((await look(page)).pages).toBe(shared);
    });
    expect(shared).toBeGreaterThan(1);
  });

  it('leaves nothing to scroll to beside or below the pages', async () => {
    const html = service.renderShared({
      templateId: 'classic',
      data: SAMPLE_RESUME,
    });
    // Narrower than a page, so the pages are scaled down
    await open(html, { width: 700, height: 800 }, async (page) => {
      const [width, extra] = await page.evaluate<[number, number]>(`[
        document.documentElement.scrollWidth,
        document.documentElement.scrollHeight -
          document.documentElement.getBoundingClientRect().height,
      ]`);
      expect(width).toBeLessThanOrEqual(700);
      expect(extra).toBeLessThanOrEqual(1);
    });
  });

  it('keeps the pages of the preview on a phone', async () => {
    const html = service.render({ templateId: 'classic', data: SAMPLE_RESUME });
    await open(html, PHONE, async (page) => {
      expect((await look(page)).pages).toBeGreaterThan(1);
    });
  });

  it('opens links in a new tab without telling where they were', () => {
    const request = { templateId: 'classic', data: SAMPLE_RESUME };
    const shared = service.renderShared(request);
    expect(shared).toContain('<base target="_blank">');
    expect(shared).toContain('<meta name="referrer" content="no-referrer">');
    expect(service.render(request)).not.toContain('<base');
  });

  it('asks no other host for the photo', async () => {
    const html = service.renderShared({
      templateId: 'classic',
      data: { basics: { name: 'Jane', image: 'https://photos.test/me.png' } },
    });
    const context = await (await browser.get()).newContext();
    try {
      const page = await context.newPage();
      const asked: string[] = [];
      // What the page's policy blocks does not get here
      await page.route(/^https:/, (route) => {
        asked.push(route.request().url());
        return route.abort();
      });
      await page.setContent(html, { waitUntil: 'load' });
      expect(asked).toEqual([]);
    } finally {
      await context.close();
    }
  });
});
