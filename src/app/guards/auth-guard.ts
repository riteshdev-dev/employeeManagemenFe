import { CanActivateFn, Router } from '@angular/router';
import { inject, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { AuthService } from '../service/auth';

export const authGuard: CanActivateFn = () => {
  const router = inject(Router);
  const authService = inject(AuthService);
  const platformId = inject(PLATFORM_ID);

  // Token lives in localStorage. The server has no session — don't treat that as logout.
  if (!isPlatformBrowser(platformId)) {
    return true;
  }

  if (authService.isLoggedIn) {
    return true;
  }
  return router.createUrlTree(['/login']);
};
