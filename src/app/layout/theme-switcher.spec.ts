import { TestBed } from '@angular/core/testing';

import { THEME_STORAGE_KEY, ThemeService } from '../core/theme/theme.service';
import { ThemeSwitcher } from './theme-switcher';

describe('ThemeSwitcher', () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.resetTestingModule();
  });

  function render() {
    const fixture = TestBed.createComponent(ThemeSwitcher);
    fixture.detectChanges();
    const trigger = fixture.nativeElement.querySelector(
      'button',
    ) as HTMLButtonElement;
    return { fixture, trigger };
  }

  it('names the current choice on the button', () => {
    const { trigger } = render();
    expect(trigger.getAttribute('aria-label')).toBe('Theme: Match device');
  });

  it('lists the three choices with the current one checked, and switches', async () => {
    const { fixture, trigger } = render();
    trigger.click();
    fixture.detectChanges();
    await fixture.whenStable();

    const items = Array.from(
      document.querySelectorAll<HTMLButtonElement>('[role="menuitemradio"]'),
    );
    expect(items.map((item) => item.textContent?.trim())).toEqual([
      'Match device',
      'Light',
      'Dark',
    ]);
    expect(items.map((item) => item.getAttribute('aria-checked'))).toEqual([
      'true',
      'false',
      'false',
    ]);

    items[2].click();
    fixture.detectChanges();
    TestBed.tick();

    expect(TestBed.inject(ThemeService).preference()).toBe('dark');
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe('dark');
    expect(document.documentElement.dataset['theme']).toBe('dark');
    expect(trigger.getAttribute('aria-label')).toBe('Theme: Dark');
  });
});
