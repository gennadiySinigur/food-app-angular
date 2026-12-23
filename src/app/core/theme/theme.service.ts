import {
  DOCUMENT,
  DestroyRef,
  Injectable,
  computed,
  effect,
  inject,
  signal,
} from '@angular/core';

export const THEME_PREFERENCES = ['system', 'light', 'dark'] as const;
export type ThemePreference = (typeof THEME_PREFERENCES)[number];
export type Theme = 'light' | 'dark';

export const THEME_STORAGE_KEY = 'zk.theme';

/** The browser bar colour for each theme: the page background. */
const THEME_COLORS: Record<Theme, string> = {
  light: '#FFFDFA',
  dark: '#1A1715',
};

export function isThemePreference(value: unknown): value is ThemePreference {
  return (
    typeof value === 'string' &&
    (THEME_PREFERENCES as readonly string[]).includes(value)
  );
}

/**
 * Light or dark colours. By default the app follows the device and changes
 * with it; a choice of Light or Dark is remembered in this browser.
 *
 * A small script in index.html applies the same rule before Angular starts,
 * so a dark device never sees a light flash on load.
 */
@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly document = inject(DOCUMENT);
  private readonly view = this.document.defaultView;
  private readonly storage = safeStorage(this.view);
  private readonly media = this.view?.matchMedia?.(
    '(prefers-color-scheme: dark)',
  );

  readonly preferences = THEME_PREFERENCES;
  readonly preference = signal<ThemePreference>(this.initialPreference());
  private readonly deviceDark = signal(this.media?.matches ?? false);

  /** The theme on screen now. */
  readonly theme = computed<Theme>(() => {
    const preference = this.preference();
    if (preference !== 'system') {
      return preference;
    }
    return this.deviceDark() ? 'dark' : 'light';
  });

  constructor() {
    const onDeviceChange = (event: MediaQueryListEvent) =>
      this.deviceDark.set(event.matches);
    this.media?.addEventListener?.('change', onDeviceChange);
    inject(DestroyRef).onDestroy(() =>
      this.media?.removeEventListener?.('change', onDeviceChange),
    );

    effect(() => {
      const theme = this.theme();
      const root = this.document.documentElement;
      root.dataset['theme'] = theme;
      this.document
        .querySelector('meta[name="theme-color"]')
        ?.setAttribute('content', THEME_COLORS[theme]);
    });

    effect(() => {
      const preference = this.preference();
      if (preference === 'system') {
        this.storage?.removeItem(THEME_STORAGE_KEY);
      } else {
        this.storage?.setItem(THEME_STORAGE_KEY, preference);
      }
    });
  }

  setPreference(preference: ThemePreference): void {
    this.preference.set(preference);
  }

  private initialPreference(): ThemePreference {
    const stored = this.storage?.getItem(THEME_STORAGE_KEY);
    return isThemePreference(stored) ? stored : 'system';
  }
}

function safeStorage(view: Window | null): Storage | null {
  try {
    return view?.localStorage ?? null;
  } catch {
    return null;
  }
}
