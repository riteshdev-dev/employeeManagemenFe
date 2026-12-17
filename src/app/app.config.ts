import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter } from '@angular/router';
import { routes } from './app.routes';
import { provideClientHydration, withHttpTransferCacheOptions } from '@angular/platform-browser';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';
import { authInterceptor } from '../app/interceptors/auth-interceptor';
import { errorInterceptor } from '../app/interceptors/error-interceptor';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes),
    // Don't transfer-cache authenticated API calls — prevents stuck/empty hydrated pages
    provideClientHydration(
      withHttpTransferCacheOptions({
        includeRequestsWithAuthHeaders: false
      })
    ),
    provideAnimationsAsync(),
    // Use default XHR (not withFetch) — fetch+304 cache often returns empty bodies
    provideHttpClient(
      withInterceptors([authInterceptor, errorInterceptor])
    )
  ]
};
