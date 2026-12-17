import { Component, OnInit, OnDestroy, ViewChild, inject, PLATFORM_ID } from "@angular/core";
import { Router, RouterOutlet, RouterLink, RouterLinkActive } from "@angular/router";
import { CommonModule, isPlatformBrowser } from "@angular/common";
import { MatSidenavModule, MatSidenav } from "@angular/material/sidenav";
import { MatToolbarModule } from "@angular/material/toolbar";
import { MatIconModule } from "@angular/material/icon";
import { MatButtonModule } from "@angular/material/button";
import { MatListModule } from "@angular/material/list";
import { MatMenuModule } from "@angular/material/menu";
import { MatBadgeModule } from "@angular/material/badge";
import { MatDividerModule } from "@angular/material/divider";
import { MatTooltipModule } from "@angular/material/tooltip";
import { BreakpointObserver } from "@angular/cdk/layout";
import { Subject } from "rxjs";
import { takeUntil } from "rxjs/operators";
import { AuthService } from "../../service/auth";
import { NotificationService } from "../../services/notification.service";
import { PermissionService } from "../../services/permission.service";
import { NAV_REGISTRY, NavRegistryItem } from "../../core/nav-registry";

@Component({
  selector: "app-shell",
  standalone: true,
  imports: [
    CommonModule, RouterOutlet, RouterLink, RouterLinkActive,
    MatSidenavModule, MatToolbarModule, MatIconModule, MatButtonModule,
    MatListModule, MatMenuModule, MatBadgeModule, MatDividerModule, MatTooltipModule
  ],
  templateUrl: "./shell.html",
  styleUrl: "./shell.css"
})
export class Shell implements OnInit, OnDestroy {
  @ViewChild("sidenav") sidenav!: MatSidenav;
  authService = inject(AuthService);
  private router = inject(Router);
  private breakpointObserver = inject(BreakpointObserver);
  private notificationService = inject(NotificationService);
  private permissionService = inject(PermissionService);
  private platformId = inject(PLATFORM_ID);
  private destroy$ = new Subject<void>();
  isMobile = false;
  unreadCount = 0;

  get visibleNavItems(): NavRegistryItem[] {
    return NAV_REGISTRY.filter(item => {
      if (item.superAdminOnly) {
        return this.permissionService.isSuperAdmin || this.authService.isSuperAdmin();
      }
      return this.permissionService.canViewModule(item.moduleKey);
    });
  }

  get navGroups(): { name: string; items: NavRegistryItem[] }[] {
    const order = ["Administration", "Overview", "Organization", "Workforce", "Work", "Culture", "Insights", "Account"];
    const map = new Map<string, NavRegistryItem[]>();
    for (const item of this.visibleNavItems) {
      const list = map.get(item.group) || [];
      list.push(item);
      map.set(item.group, list);
    }
    return order
      .filter(name => map.has(name))
      .map(name => ({ name, items: map.get(name)! }));
  }

  get userInitials(): string {
    return (this.authService.currentUser?.name || "").split(" ").map((n: string) => n[0]).join("").toUpperCase().slice(0, 2);
  }
  get userName(): string { return this.authService.currentUser?.name || ""; }
  get userRole(): string { return this.authService.userRole; }
  get roleLabel(): string {
    const r: Record<string, string> = {
      super_admin: "Super Admin",
      admin: "Administrator",
      hr: "HR Manager",
      manager: "Manager",
      employee: "Employee"
    };
    return r[this.userRole] || this.userRole;
  }

  ngOnInit(): void {
    if (isPlatformBrowser(this.platformId)) {
      this.breakpointObserver.observe(["(max-width: 768px)"]).pipe(takeUntil(this.destroy$)).subscribe(r => { this.isMobile = r.matches; });
      this.notificationService.unreadCount$.pipe(takeUntil(this.destroy$)).subscribe(c => { this.unreadCount = c; });
      this.notificationService.refreshCount();
      this.permissionService.refresh().pipe(takeUntil(this.destroy$)).subscribe({
        error: () => {}
      });
    }
  }
  toggleSidenav(): void { this.sidenav?.toggle(); }
  onNavClick(): void { if (this.isMobile) this.sidenav?.close(); }
  logout(): void { this.authService.logout(); this.router.navigate(["/login"]); }
  ngOnDestroy(): void { this.destroy$.next(); this.destroy$.complete(); }
}