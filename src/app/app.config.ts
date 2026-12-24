import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter } from '@angular/router';
import { routes } from './app.routes';
import { provideClientHydration, withHttpTransferCacheOptions } from '@angular/platform-browser';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';
import { MAT_SNACK_BAR_DEFAULT_OPTIONS } from '@angular/material/snack-bar';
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
    ),
    // Global toaster position & style: top-right green theme
    {
      provide: MAT_SNACK_BAR_DEFAULT_OPTIONS,
      useValue: {
        duration: 3500,
        horizontalPosition: 'end',
        verticalPosition: 'top',
        panelClass: ['app-snackbar']
      }
    }
  ]
};
