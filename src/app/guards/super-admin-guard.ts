import { CanActivateFn, Router } from '@angular/router';
import { inject } from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';
import { AuthService } from '../service/auth';
import { PermissionService } from '../services/permission.service';

export const superAdminGuard: CanActivateFn = () => {
  const router = inject(Router);
  const auth = inject(AuthService);
  const permissions = inject(PermissionService);
  const snackBar = inject(MatSnackBar);

  if (!auth.isLoggedIn) return router.createUrlTree(['/login']);
  if (permissions.isSuperAdmin || auth.isSuperAdmin()) return true;

  snackBar.open("You don't have permission to access this page.", 'Close', { duration: 3000 });
  return router.createUrlTree(['/dashboard']);
};