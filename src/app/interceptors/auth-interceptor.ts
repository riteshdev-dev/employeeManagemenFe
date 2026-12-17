import { HttpInterceptorFn } from '@angular/common/http';
import { ApplicationRef, inject } from '@angular/core';
import { finalize } from 'rxjs/operators';
import { AuthService } from '../service/auth';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const authService = inject(AuthService);
  const appRef = inject(ApplicationRef);
  const token = authService.getToken();

  // Prevent browser 304 empty-body cache issues on API calls
  const cacheHeaders = {
    'Cache-Control': 'no-cache, no-store, must-revalidate',
    Pragma: 'no-cache',
    Expires: '0'
  };

  const request = token
    ? req.clone({ setHeaders: { ...cacheHeaders, Authorization: `Bearer ${token}` } })
    : req.clone({ setHeaders: cacheHeaders });

  return next(request).pipe(
    finalize(() => {
      // Zoneless app: a 200 response does not always repaint. Tick after the callback.
      setTimeout(() => {
        try { appRef.tick(); } catch { /* app tearing down */ }
      });
    })
  );
};
