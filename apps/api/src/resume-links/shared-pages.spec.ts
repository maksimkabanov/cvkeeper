import { KEPT_CHARACTERS, PAGE_KEPT_MS, SharedPages } from './shared-pages';

/** What a reader cannot see from outside: how long and how much is kept. */
describe('SharedPages', () => {
  const pages = () => {
    const shared = new SharedPages();
    const made: string[] = [];
    const open = (key: string, html = key) =>
      shared.get(key, () => {
        made.push(key);
        return Promise.resolve(html);
      });
    return { made, open };
  };

  afterEach(() => jest.useRealTimers());

  it('makes a page anew once it is too old', async () => {
    jest.useFakeTimers();
    const { made, open } = pages();

    await open('a');
    jest.advanceTimersByTime(PAGE_KEPT_MS - 1);
    await open('a');
    expect(made).toEqual(['a']);

    jest.advanceTimersByTime(1);
    await open('a');
    expect(made).toEqual(['a', 'a']);
  });

  it('lets go of the page opened longest ago when there is no room', async () => {
    jest.useFakeTimers();
    const { made, open } = pages();
    const third = 'x'.repeat(Math.floor(KEPT_CHARACTERS / 3));

    for (const key of ['a', 'b', 'c']) await open(key, third);
    await open('a', third);
    await open('d', third);
    made.length = 0;

    for (const key of ['a', 'c', 'd']) await open(key, third);
    expect(made).toEqual([]);
    await open('b', third);
    expect(made).toEqual(['b']);
  });
});
