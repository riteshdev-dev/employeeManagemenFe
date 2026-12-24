import { HttpInterceptorFn, HttpErrorResponse } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { MatSnackBar } from '@angular/material/snack-bar';
import { catchError, throwError } from 'rxjs';
import { AuthService } from '../service/auth';

let isHandlingSessionExpiry = false;

export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const snackBar = inject(MatSnackBar);
  const authService = inject(AuthService);
  const router = inject(Router);

  return next(req).pipe(
    catchError((error: HttpErrorResponse) => {
      const serverMsg = String(error.error?.message || '');
      const isLoginRequest = req.url.includes('/auth/login');
      const isTokenExpiredOrInvalid =
        !isLoginRequest && (
          error.status === 401 ||
          (error.status === 403 && /invalid or expired token/i.test(serverMsg))
        );

      if (isTokenExpiredOrInvalid) {
        if (!isHandlingSessionExpiry) {
          isHandlingSessionExpiry = true;
          authService.logout();
          snackBar.open('Your session has expired. Please log in again.', 'Close', {
            duration: 4000,
            horizontalPosition: 'end',
            verticalPosition: 'top'
          });
          router.navigate(['/login']).finally(() => {
            setTimeout(() => { isHandlingSessionExpiry = false; }, 1000);
          });
        }
        return throwError(() => error);
      }

      let errorMessage = 'An unexpected error occurred. Please try again.';

      if (error.status === 0) {
        errorMessage = 'Unable to connect to the server. Please check your network connection.';
      } else if (error.status === 400) {
        errorMessage = error.error?.message || 'Invalid request details provided.';
      } else if (error.status === 401) {
        errorMessage = error.error?.message || 'Invalid email or password.';
      } else if (error.status === 403) {
        errorMessage = error.error?.message || 'You do not have permission to perform this action.';
      } else if (error.status === 404) {
        errorMessage = error.error?.message || 'The requested resource or endpoint was not found.';
      } else if (error.status === 409) {
        errorMessage = error.error?.message || 'Action conflict: Data already exists or request already completed.';
      } else if (error.status >= 500) {
        errorMessage = error.error?.message || 'Server error encountered. Please try again later.';
      } else if (error.error?.message) {
        errorMessage = error.error.message;
      }

      snackBar.open(errorMessage, 'Close', {
        duration: 4000,
        horizontalPosition: 'end',
        verticalPosition: 'top'
      });

      return throwError(() => error);
    })
  );
};
