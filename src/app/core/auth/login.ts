import { DOCUMENT, Injectable, inject } from '@angular/core';
import { AuthService } from '@auth0/auth0-angular';
import { firstValueFrom } from 'rxjs';

import { I18nService } from '../i18n/i18n.service';

/** Opens Auth0's login page. After it the user is back on the page they left. */
@Injectable({ providedIn: 'root' })
export class Login {
  private readonly auth = inject(AuthService);
  private readonly document = inject(DOCUMENT);
  private readonly i18n = inject(I18nService);

  async open(): Promise<void> {
    const { pathname, search } = this.document.location;
    await firstValueFrom(
      this.auth.loginWithRedirect({
        appState: { target: pathname + search },
        authorizationParams: { ui_locales: this.i18n.language() },
      }),
    );
  }
}
