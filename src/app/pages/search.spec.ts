import { TestBed } from '@angular/core/testing';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';

import { meal, provideFakeMealDb, summary } from '../../testing/meal-db';
import { I18nService } from '../core/i18n/i18n.service';
import SearchPage, { PAGE_SIZE } from './search';

describe('SearchPage', () => {
  const many = Array.from({ length: 30 }, (_, i) =>
    summary(String(i), `Beef dish ${i}`),
  );

  async function open(url: string) {
    TestBed.configureTestingModule({
      providers: [
        provideRouter(
          [{ path: 'search', component: SearchPage }],
          withComponentInputBinding(),
        ),
        provideFakeMealDb({
          byCategory: { Beef: many },
          search: { pie: [meal('1', 'Beef pie')] },
        }),
      ],
    });
    TestBed.inject(I18nService).setLanguage('en');
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl(url);
    await harness.fixture.whenStable();
    return harness;
  }

  it('shows the first page and loads more on request', async () => {
    const harness = await open('/search?category=Beef');
    const el = harness.routeNativeElement!;
    expect(el.querySelector('.count')?.textContent).toContain('30 recipes');
    expect(el.querySelectorAll('zk-recipe-card').length).toBe(PAGE_SIZE);
    const more = Array.from(el.querySelectorAll('button')).find((b) =>
      b.textContent?.includes('Show more'),
    );
    more!.click();
    await harness.fixture.whenStable();
    expect(el.querySelectorAll('zk-recipe-card').length).toBe(30);
  });

  it('marks the active category chip', async () => {
    const harness = await open('/search?category=Beef');
    const pressed = harness.routeNativeElement!.querySelector(
      '[aria-pressed="true"]',
    );
    expect(pressed?.textContent?.trim()).toBe('Beef');
  });

  it('suggests what to do when nothing matches', async () => {
    const harness = await open('/search?q=zzz');
    const el = harness.routeNativeElement!;
    expect(el.textContent).toContain('No recipes match that search');
    expect(el.textContent).toContain('Clear filters');
  });

  it('treats a typed category name as the category filter', async () => {
    const harness = await open(
      '/search?q=%D0%93%D0%BE%D0%B2%D1%8F%D0%B4%D0%B8%D0%BD%D0%B0',
    );
    expect(
      harness.routeNativeElement!.querySelector('.count')?.textContent,
    ).toContain('30 recipes');
  });
});
