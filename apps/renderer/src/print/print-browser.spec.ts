import { chromium } from 'playwright-core';
import { PrintBrowser } from './print-browser';

jest.setTimeout(60_000);

describe('PrintBrowser.warmUp', () => {
  const previousPath = process.env.CHROMIUM_PATH;
  let browser: PrintBrowser;

  beforeEach(() => {
    browser = new PrintBrowser();
  });

  afterEach(async () => {
    jest.restoreAllMocks();
    if (previousPath === undefined) delete process.env.CHROMIUM_PATH;
    else process.env.CHROMIUM_PATH = previousPath;
    await browser.onApplicationShutdown();
  });

  const draw = () =>
    browser.use({}, 20_000, async (context) =>
      (await context.newPage()).screenshot(),
    );

  it('starts Chromium, so the first card does not wait for it', async () => {
    const launch = jest.spyOn(chromium, 'launch');
    await browser.warmUp();
    expect(launch).toHaveBeenCalledTimes(1);
    expect(await draw()).toBeDefined();
    expect(launch).toHaveBeenCalledTimes(1);
  });

  it('leaves the service running when Chromium does not start', async () => {
    process.env.CHROMIUM_PATH = '/nowhere/chromium';
    await expect(browser.warmUp()).resolves.toBeUndefined();
    delete process.env.CHROMIUM_PATH;
    if (previousPath) process.env.CHROMIUM_PATH = previousPath;
    expect(await draw()).toBeDefined();
  });
});
