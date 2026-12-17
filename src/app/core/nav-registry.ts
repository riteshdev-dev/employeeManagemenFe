export interface NavRegistryItem {
  icon: string;
  label: string;
  route: string;
  moduleKey: string;
  group: string;
  superAdminOnly?: boolean;
}

export const NAV_REGISTRY: NavRegistryItem[] = [
  { icon: 'admin_panel_settings', label: 'Role Management', route: '/role-management', moduleKey: 'role_management', group: 'Administration', superAdminOnly: true },
  { icon: 'dashboard', label: 'Dashboard', route: '/dashboard', moduleKey: 'dashboard', group: 'Overview' },
  { icon: 'people', label: 'Employees', route: '/employees', moduleKey: 'employees', group: 'Organization' },
  { icon: 'business', label: 'Departments', route: '/departments', moduleKey: 'departments', group: 'Organization' },
  { icon: 'badge', label: 'Designations', route: '/designations', moduleKey: 'designations', group: 'Organization' },
  { icon: 'access_time', label: 'Attendance', route: '/attendance', moduleKey: 'attendance', group: 'Workforce' },
  { icon: 'event_busy', label: 'Leaves', route: '/leaves', moduleKey: 'leaves', group: 'Workforce' },
  { icon: 'payments', label: 'Payroll', route: '/payroll', moduleKey: 'payroll', group: 'Workforce' },
  { icon: 'task_alt', label: 'Tasks', route: '/tasks', moduleKey: 'tasks', group: 'Work' },
  { icon: 'star', label: 'Performance', route: '/performance', moduleKey: 'performance', group: 'Work' },
  { icon: 'celebration', label: 'Holidays', route: '/holidays', moduleKey: 'holidays', group: 'Culture' },
  { icon: 'campaign', label: 'Announcements', route: '/announcements', moduleKey: 'announcements', group: 'Culture' },
  { icon: 'assessment', label: 'Reports', route: '/reports', moduleKey: 'reports', group: 'Insights' },
  { icon: 'notifications', label: 'Notifications', route: '/notifications', moduleKey: 'notifications', group: 'Account' },
  { icon: 'person', label: 'My Profile', route: '/profile', moduleKey: 'profile', group: 'Account' },
  { icon: 'settings', label: 'Settings', route: '/settings', moduleKey: 'settings', group: 'Account' },
];

export const ROUTE_PERMISSIONS: Record<string, string> = {};
for (const item of NAV_REGISTRY) {
  if (item.route) ROUTE_PERMISSIONS[item.route.replace(/^\//, '')] = `${item.moduleKey}.view`;
}
ROUTE_PERMISSIONS['role-management'] = 'role_management.view';