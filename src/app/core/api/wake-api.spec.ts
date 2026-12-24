import { environment } from '../../../environments/environment';
import { wakeApi } from './wake-api';

describe('wakeApi', () => {
  let fetchSpy: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    vi.useFakeTimers();
    fetchSpy = vi.fn(() => Promise.reject(new TypeError('Failed to fetch')));
    vi.stubGlobal('fetch', fetchSpy);
    vi.stubGlobal('requestIdleCallback', (run: () => void) =>
      setTimeout(run, 50),
    );
    visitor('Mozilla/5.0 (X11; Linux x86_64) Chrome/140.0.0.0 Safari/537.36');
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  function visitor(userAgent: string, webdriver = false): void {
    vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue(userAgent);
    Object.defineProperty(navigator, 'webdriver', {
      value: webdriver,
      configurable: true,
    });
  }

  it('calls the health address once, without token or cookies, when the page is idle', async () => {
    vi.spyOn(document, 'readyState', 'get').mockReturnValue('interactive');
    wakeApi();
    await vi.advanceTimersByTimeAsync(1000);
    expect(fetchSpy).not.toHaveBeenCalled();

    dispatchEvent(new Event('load'));
    expect(fetchSpy).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(50);
    expect(fetchSpy).toHaveBeenCalledTimes(1);
    const [url, init] = fetchSpy.mock.calls[0] as [string, RequestInit];
    expect(url).toBe(`${environment.myRecipesBaseUrl}/health`);
    expect(init.credentials).toBe('omit');
    expect(init.headers).toBeUndefined();

    // It failed: nothing is repeated and nothing is thrown.
    dispatchEvent(new Event('load'));
    await vi.advanceTimersByTimeAsync(600_000);
    expect(fetchSpy).toHaveBeenCalledTimes(1);
  });

  it('works when the page has already loaded', async () => {
    vi.spyOn(document, 'readyState', 'get').mockReturnValue('complete');
    wakeApi();
    await vi.advanceTimersByTimeAsync(50);
    expect(fetchSpy).toHaveBeenCalledTimes(1);
  });

  it.each([
    'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)',
    'Mozilla/5.0 (Linux; Android 11) Chrome/140.0.0.0 Mobile Chrome-Lighthouse',
    'Mozilla/5.0 (X11; Linux x86_64) HeadlessChrome/140.0.0.0 Safari/537.36',
  ])('lets the server sleep for %s', async (userAgent) => {
    visitor(userAgent);
    wakeApi();
    await vi.advanceTimersByTimeAsync(1000);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('lets the server sleep for automated browsers', async () => {
    visitor('Mozilla/5.0 Chrome/140.0.0.0', true);
    wakeApi();
    await vi.advanceTimersByTimeAsync(1000);
    expect(fetchSpy).not.toHaveBeenCalled();
  });
});
