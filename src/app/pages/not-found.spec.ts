import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { I18nService } from '../core/i18n/i18n.service';
import NotFoundPage from './not-found';

describe('NotFoundPage', () => {
  it('links back to Discover', async () => {
    TestBed.configureTestingModule({
      imports: [NotFoundPage],
      providers: [provideRouter([])],
    });
    TestBed.inject(I18nService).setLanguage('en');
    const fixture = TestBed.createComponent(NotFoundPage);
    await fixture.whenStable();
    const link = (fixture.nativeElement as HTMLElement).querySelector('a');
    expect(link?.getAttribute('href')).toBe('/');
    expect(link?.textContent).toContain('Go to Discover');
  });

  it('names the page in a level-one heading', async () => {
    TestBed.configureTestingModule({
      imports: [NotFoundPage],
      providers: [provideRouter([])],
    });
    TestBed.inject(I18nService).setLanguage('en');
    const fixture = TestBed.createComponent(NotFoundPage);
    await fixture.whenStable();
    const h1 = (fixture.nativeElement as HTMLElement).querySelector('h1');
    expect(h1?.textContent?.trim()).toBe('Page not found');
  });
});
