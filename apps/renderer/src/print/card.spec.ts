import { ServiceUnavailableException } from '@nestjs/common';
import { RenderService } from '../render/render.service';
import { SAMPLE_RESUME } from '../render/sample-resume';
import { TemplateLibrary } from '../templates/template-library';
import { CARD_SIZE, cardDocument } from './card-document';
import { CardService } from './card.service';
import { PrintBrowser } from './print-browser';

/** Draws with a real headless Chromium, as the print tests do. */
jest.setTimeout(60_000);

describe('the card of a shared resume', () => {
  const browser = new PrintBrowser();
  const renderer = new RenderService(new TemplateLibrary());
  const cards = new CardService(renderer, browser);

  afterAll(() => browser.onApplicationShutdown());

  const documentOf = (data: Record<string, unknown>, showPhoto = true) =>
    cardDocument(
      renderer.view({ templateId: 'classic', settings: { showPhoto }, data }),
    );

  it('is a JPEG small enough for every messenger', async () => {
    const picture = await cards.draw({
      templateId: 'classic',
      settings: { showPhoto: true },
      data: SAMPLE_RESUME,
    });
    expect(picture.subarray(0, 3).toString('hex')).toBe('ffd8ff');
    // WhatsApp shows no picture above 300 KB
    expect(picture.length).toBeLessThan(300 * 1024);
  });

  it('says who it is and names cvkeeper, but holds no contacts', () => {
    const html = documentOf(SAMPLE_RESUME);
    expect(html).toContain('Alex Morgan');
    expect(html).toContain('cvkeeper.maxkab.com');
    expect(html).not.toContain(SAMPLE_RESUME.basics.email);
    expect(html).not.toContain(SAMPLE_RESUME.basics.phone);
  });

  it.each([
    ['shows an uploaded photo', 'data:image/png;base64,AAAA', true, true],
    [
      'leaves out one the look hides',
      'data:image/png;base64,AAAA',
      false,
      false,
    ],
    [
      'leaves out one of another site',
      'https://example.com/a.png',
      true,
      false,
    ],
  ])('%s', (_what, image, showPhoto, shown) => {
    const html = documentOf({ basics: { name: 'Jane', image } }, showPhoto);
    expect(html.includes('<img')).toBe(shown);
  });

  it('shows data as text, never as markup', () => {
    const html = documentOf({
      basics: { name: '<b>Jane</b>', label: '"><script>' },
      skills: [{ name: '</div><i>' }],
    });
    expect(html).not.toMatch(/<b>|<script|<i>/);
  });

  it('keeps cvkeeper in sight under very long texts', async () => {
    const long = 'Александра-Константинопольская '.repeat(20);
    const html = documentOf({
      basics: { name: long, label: long, location: { city: long } },
      skills: [{ name: long }, { name: long }],
    });
    const context = await (
      await browser.get()
    ).newContext({
      viewport: CARD_SIZE,
    });
    try {
      const page = await context.newPage();
      await page.setContent(html);
      const [text, footer] = await page.evaluate<
        { top: number; bottom: number }[]
      >(
        `['.text', 'footer'].map((each) => {
          const { top, bottom } = document.querySelector(each).getBoundingClientRect();
          return { top, bottom };
        })`,
      );
      expect(text.top).toBeGreaterThanOrEqual(0);
      expect(text.bottom).toBeLessThanOrEqual(footer.top);
      expect(footer.bottom).toBeLessThanOrEqual(CARD_SIZE.height);
    } finally {
      await context.close();
    }
  });

  it('is drawn in a new Chromium when the running one hangs', async () => {
    const hung = await browser.get();
    const session = await hung.newBrowserCDPSession();
    const { processInfo } = await session.send('SystemInfo.getProcessInfo');
    const pid = processInfo.find(({ type }) => type === 'browser')!.id;
    process.kill(pid, 'SIGSTOP');
    try {
      await expect(cards.picture('<p>stuck</p>', 500)).rejects.toBeInstanceOf(
        ServiceUnavailableException,
      );
      const picture = await cards.draw({ templateId: 'classic', data: {} });
      expect(picture.subarray(0, 3).toString('hex')).toBe('ffd8ff');
    } finally {
      process.kill(pid, 'SIGKILL');
    }
  });
});
