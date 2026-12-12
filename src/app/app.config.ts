import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideClientHydration } from '@angular/platform-browser';
import { provideRouter, TitleStrategy, withInMemoryScrolling } from '@angular/router';
import { provideNgxUi } from '@wawjs/ngx-ui';
import { routes } from './app.routes';
import { SiteTitleStrategy } from './feature/seo/site-title.strategy';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes, withInMemoryScrolling({ anchorScrolling: 'enabled', scrollPositionRestoration: 'enabled' })),
    provideClientHydration(),
    provideNgxUi({ mode: 'dark', modes: ['light', 'dark'] }),
    { provide: TitleStrategy, useClass: SiteTitleStrategy },
  ],
};
