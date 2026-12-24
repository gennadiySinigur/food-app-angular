import { environment } from '../../../environments/environment';

/** Crawlers and test tools that run scripts: nobody is waiting for their recipes. */
const ROBOTS = /bot|crawl|spider|slurp|lighthouse|headless|preview|screenshot/i;

/**
 * Starts food-api as soon as the site is open, so it is up (or nearly) by the
 * time My recipes is. The free Render instance sleeps after 15 minutes without
 * requests and needs about a minute to start.
 *
 * It waits until the page has loaded and is idle, sends no token or cookies,
 * and ignores the answer: a failure here only means that the first real request
 * does the waking. Call it once per page load. Each wake-up keeps the instance
 * running for at least 15 minutes of the plan's monthly hours, so nothing
 * repeats it.
 */
export function wakeApi(): void {
  if (navigator.webdriver || ROBOTS.test(navigator.userAgent)) {
    return;
  }
  if (document.readyState === 'complete') {
    whenIdle(ping);
  } else {
    addEventListener('load', () => whenIdle(ping), { once: true });
  }
}

function ping(): void {
  fetch(`${environment.myRecipesBaseUrl}/health`, {
    cache: 'no-store',
    credentials: 'omit',
    priority: 'low',
  }).catch(() => undefined);
}

function whenIdle(run: () => void): void {
  if ('requestIdleCallback' in window) {
    requestIdleCallback(run, { timeout: 2000 });
  } else {
    setTimeout(run, 200);
  }
}
