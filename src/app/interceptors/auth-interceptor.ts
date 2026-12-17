import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { AuthService } from '../service/auth';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const authService = inject(AuthService);
  const token = authService.getToken();

  // Prevent browser 304 empty-body cache issues on API calls
  const cacheHeaders = {
    'Cache-Control': 'no-cache, no-store, must-revalidate',
    Pragma: 'no-cache',
    Expires: '0'
  };

  if (token) {
    return next(req.clone({
      setHeaders: {
        ...cacheHeaders,
        Authorization: `Bearer ${token}`
      }
    }));
  }

  return next(req.clone({ setHeaders: cacheHeaders }));
};
