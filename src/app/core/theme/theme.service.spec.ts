import { TestBed } from '@angular/core/testing';

import { THEME_STORAGE_KEY, ThemeService } from './theme.service';

type Listener = (event: MediaQueryListEvent) => void;

/** A stand-in for matchMedia('(prefers-color-scheme: dark)') we can flip. */
function fakeDeviceTheme(dark: boolean) {
  const listeners = new Set<Listener>();
  const query = {
    matches: dark,
    addEventListener: (_: string, l: Listener) => listeners.add(l),
    removeEventListener: (_: string, l: Listener) => listeners.delete(l),
  };
  // jsdom has no matchMedia, so put one on the window for this test.
  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    writable: true,
    value: () => query as unknown as MediaQueryList,
  });
  return {
    set(next: boolean) {
      query.matches = next;
      listeners.forEach((l) => l({ matches: next } as MediaQueryListEvent));
    },
  };
}

describe('ThemeService', () => {
  let meta: HTMLMetaElement;

  beforeEach(() => {
    localStorage.clear();
    TestBed.resetTestingModule();
    delete document.documentElement.dataset['theme'];
    meta = document.createElement('meta');
    meta.name = 'theme-color';
    document.head.append(meta);
  });

  afterEach(() => {
    meta.remove();
    delete (window as Partial<Window>).matchMedia;
  });

  it('follows the device by default and changes with it', () => {
    const device = fakeDeviceTheme(true);
    const theme = TestBed.inject(ThemeService);
    TestBed.tick();

    expect(theme.preference()).toBe('system');
    expect(document.documentElement.dataset['theme']).toBe('dark');
    expect(meta.content).toBe('#1A1715');

    device.set(false);
    TestBed.tick();
    expect(document.documentElement.dataset['theme']).toBe('light');
    expect(meta.content).toBe('#FFFDFA');
  });

  it('keeps a chosen theme whatever the device does, and remembers it', () => {
    const device = fakeDeviceTheme(false);
    const theme = TestBed.inject(ThemeService);

    theme.setPreference('dark');
    TestBed.tick();
    expect(document.documentElement.dataset['theme']).toBe('dark');
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe('dark');

    device.set(true);
    device.set(false);
    TestBed.tick();
    expect(document.documentElement.dataset['theme']).toBe('dark');
  });

  it('starts from the remembered choice', () => {
    fakeDeviceTheme(true);
    localStorage.setItem(THEME_STORAGE_KEY, 'light');
    const theme = TestBed.inject(ThemeService);
    TestBed.tick();

    expect(theme.preference()).toBe('light');
    expect(document.documentElement.dataset['theme']).toBe('light');
  });

  it('forgets the choice when set back to the device', () => {
    fakeDeviceTheme(false);
    localStorage.setItem(THEME_STORAGE_KEY, 'dark');
    const theme = TestBed.inject(ThemeService);

    theme.setPreference('system');
    TestBed.tick();
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBeNull();
    expect(document.documentElement.dataset['theme']).toBe('light');
  });

  it('ignores a stored value it does not know', () => {
    fakeDeviceTheme(false);
    localStorage.setItem(THEME_STORAGE_KEY, 'purple');
    expect(TestBed.inject(ThemeService).preference()).toBe('system');
  });
});
