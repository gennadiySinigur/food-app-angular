import { ChangeDetectionStrategy, Component, inject } from '@angular/core';

import { I18nService } from '../core/i18n/i18n.service';
import { LanguageSwitcher } from '../layout/language-switcher';
import { ProfileMenu } from '../layout/profile-menu';
import { EmptyState } from '../ui/states';
import { Skeleton } from '../ui/skeleton';

/** Discover. Phase 1 shows the frame; search, categories and recipes come in phase 2. */
@Component({
  selector: 'zk-discover-page',
  imports: [EmptyState, Skeleton, LanguageSwitcher, ProfileMenu],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="zk-container page">
      <div class="phone-bar">
        <span class="logo">{{ i18n.t('app.name') }}</span>
        <div class="phone-actions">
          <zk-language-switcher />
          <zk-profile-menu />
        </div>
      </div>

      <h1 class="title">{{ i18n.t('discover.title') }}</h1>

      <zk-empty-state
        [heading]="i18n.t('discover.comingTitle')"
        [text]="i18n.t('discover.comingText')"
      />

      <div class="grid" aria-hidden="true">
        @for (i of placeholders; track i) {
          <div class="card">
            <zk-skeleton
              aspectRatio="4 / 3"
              [height]="null"
              radius="var(--zk-radius-card)"
            />
            <zk-skeleton width="80%" height="1.1em" />
            <zk-skeleton width="50%" height="0.9em" />
          </div>
        }
      </div>
    </div>
  `,
  styles: `
    .page {
      display: flex;
      flex-direction: column;
      gap: var(--zk-space-8);
      padding-block: var(--zk-space-6) var(--zk-space-8);
    }
    @media (min-width: 768px) {
      .page {
        padding-block: var(--zk-space-12) var(--zk-space-16);
      }
    }
    .phone-bar {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: var(--zk-space-3);
    }
    @media (min-width: 768px) {
      .phone-bar {
        display: none;
      }
    }
    .logo {
      font-size: 1.25rem;
      font-weight: 700;
      letter-spacing: -0.02em;
    }
    .phone-actions {
      display: flex;
      align-items: center;
      gap: var(--zk-space-2);
    }
    .title {
      font-size: var(--zk-text-2xl);
      line-height: 1.12;
      letter-spacing: -0.03em;
    }
    @media (min-width: 768px) {
      .title {
        font-size: 3rem;
        line-height: 1.08;
      }
    }
    .grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: var(--zk-space-6) var(--zk-space-3);
    }
    @media (min-width: 768px) {
      .grid {
        grid-template-columns: repeat(3, minmax(0, 1fr));
        gap: var(--zk-space-8) var(--zk-space-6);
      }
    }
    @media (min-width: 1024px) {
      .grid {
        grid-template-columns: repeat(4, minmax(0, 1fr));
      }
    }
    .card {
      display: flex;
      flex-direction: column;
      gap: 10px;
    }
  `,
})
export default class DiscoverPage {
  protected readonly i18n = inject(I18nService);
  protected readonly placeholders = [1, 2, 3, 4, 5, 6, 7, 8];
}
