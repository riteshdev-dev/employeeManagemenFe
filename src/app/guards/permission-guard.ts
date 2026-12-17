import { CanActivateFn, Router, ActivatedRouteSnapshot } from '@angular/router';
import { inject, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { MatSnackBar } from '@angular/material/snack-bar';
import { map, catchError } from 'rxjs/operators';
import { of } from 'rxjs';
import { PermissionService } from '../services/permission.service';
import { AuthService } from '../service/auth';
import { ROUTE_PERMISSIONS } from '../core/nav-registry';

export const permissionGuard: CanActivateFn = (route: ActivatedRouteSnapshot) => {
  const router = inject(Router);
  const permissions = inject(PermissionService);
  const authService = inject(AuthService);
  const snackBar = inject(MatSnackBar);
  const platformId = inject(PLATFORM_ID);

  if (!isPlatformBrowser(platformId)) return true;
  if (!authService.isLoggedIn) return router.createUrlTree(['/login']);

  const decide = () => {
    const pathKey = route.routeConfig?.path || '';
    const permissionKey =
      route.data?.['permission'] ||
      (pathKey ? ROUTE_PERMISSIONS[pathKey] : '');

    if (route.data?.['superAdminOnly'] && !permissions.isSuperAdmin && !authService.isSuperAdmin()) {
      snackBar.open("You don't have permission to access this page.", 'Close', { duration: 3000 });
      return router.createUrlTree(['/dashboard']);
    }

    if (!permissionKey || permissions.canKey(permissionKey)) return true;

    snackBar.open("You don't have permission to access this page.", 'Close', {
      duration: 3000,
      horizontalPosition: 'end',
      verticalPosition: 'top',
    });
    return router.createUrlTree(['/dashboard']);
  };

  // On refresh, permissions are not in memory yet. Wait for them before deciding.
  if (permissions.hasLoaded()) return decide();

  return permissions.refresh().pipe(
    map(() => decide()),
    catchError(() => of(router.createUrlTree(['/login'])))
  );
};