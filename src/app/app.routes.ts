import { Routes } from '@angular/router';
import { authGuard } from './guards/auth-guard';
import { permissionGuard } from './guards/permission-guard';
import { superAdminGuard } from './guards/super-admin-guard';

export const routes: Routes = [
  { path: 'login', loadComponent: () => import('./pages/login/login').then(m => m.Login) },
  { path: 'register', loadComponent: () => import('./pages/register/register').then(m => m.Register) },
  {
    path: '',
    loadComponent: () => import('./layout/shell/shell').then(m => m.Shell),
    canActivate: [authGuard],
    children: [
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
      { path: 'dashboard', canActivate: [permissionGuard], loadComponent: () => import('./pages/dashboard/dashboard').then(m => m.Dashboard) },
      { path: 'role-management', canActivate: [superAdminGuard], data: { superAdminOnly: true }, loadComponent: () => import('./pages/role-management/role-management').then(m => m.RoleManagement) },
      { path: 'employees', canActivate: [permissionGuard], loadComponent: () => import('./pages/employees/employees').then(m => m.Employees) },
      { path: 'departments', canActivate: [permissionGuard], loadComponent: () => import('./pages/departments/departments').then(m => m.Departments) },
      { path: 'designations', canActivate: [permissionGuard], loadComponent: () => import('./pages/designations/designations').then(m => m.Designations) },
      { path: 'attendance', canActivate: [permissionGuard], loadComponent: () => import('./pages/attendance/attendance').then(m => m.Attendance) },
      { path: 'leaves', canActivate: [permissionGuard], loadComponent: () => import('./pages/leaves/leaves').then(m => m.Leaves) },
      { path: 'payroll', canActivate: [permissionGuard], loadComponent: () => import('./pages/payroll/payroll').then(m => m.Payroll) },
      { path: 'tasks', canActivate: [permissionGuard], loadComponent: () => import('./pages/tasks/tasks').then(m => m.Tasks) },
      { path: 'performance', canActivate: [permissionGuard], loadComponent: () => import('./pages/performance/performance').then(m => m.Performance) },
      { path: 'holidays', canActivate: [permissionGuard], loadComponent: () => import('./pages/holidays/holidays').then(m => m.Holidays) },
      { path: 'announcements', canActivate: [permissionGuard], loadComponent: () => import('./pages/announcements/announcements').then(m => m.Announcements) },
      { path: 'reports', canActivate: [permissionGuard], loadComponent: () => import('./pages/reports/reports').then(m => m.Reports) },
      { path: 'notifications', canActivate: [permissionGuard], loadComponent: () => import('./pages/notifications/notifications').then(m => m.Notifications) },
      { path: 'profile', canActivate: [permissionGuard], loadComponent: () => import('./pages/profile/profile').then(m => m.Profile) },
      { path: 'settings', canActivate: [permissionGuard], loadComponent: () => import('./pages/settings/settings').then(m => m.Settings) },
    ]
  },
  { path: '**', redirectTo: 'login' }
];