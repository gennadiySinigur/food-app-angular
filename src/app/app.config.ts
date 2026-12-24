import {
  provideHttpClient,
  withFetch,
  withInterceptors,
} from '@angular/common/http';
import {
  ApplicationConfig,
  provideBrowserGlobalErrorListeners,
} from '@angular/core';
import {
  TitleStrategy,
  provideRouter,
  withComponentInputBinding,
  withInMemoryScrolling,
} from '@angular/router';
import { authHttpInterceptorFn, provideAuth0 } from '@auth0/auth0-angular';

import { environment } from '../environments/environment';
import { provideMealImages } from './core/api/meal-image-loader';
import { routes } from './app.routes';
import { TranslatedTitleStrategy } from './core/i18n/title-strategy';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(
      routes,
      withComponentInputBinding(),
      withInMemoryScrolling({
        scrollPositionRestoration: 'enabled',
        anchorScrolling: 'enabled',
      }),
    ),
    { provide: TitleStrategy, useExisting: TranslatedTitleStrategy },
    provideMealImages(),
    provideHttpClient(withFetch(), withInterceptors([authHttpInterceptorFn])),
    provideAuth0({
      domain: environment.auth0.domain,
      clientId: environment.auth0.clientId,
      authorizationParams: {
        redirect_uri: window.location.origin,
        audience: environment.auth0.audience,
      },
      // Browsers block the third-party cookie that silent sign-in relies on, so
      // the session is kept in this browser instead: it survives a reload or a
      // new tab. Refresh tokens renew it once the API allows offline access;
      // until then the hidden-iframe check is the fallback.
      cacheLocation: 'localstorage',
      useRefreshTokens: true,
      useRefreshTokensFallback: true,
      // Only calls to food-api carry the access token; TheMealDB never sees it.
      httpInterceptor: {
        allowedList: [`${environment.myRecipesBaseUrl}/*`],
      },
    }),
  ],
};
