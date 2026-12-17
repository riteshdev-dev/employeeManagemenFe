import { Component, OnInit, inject, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatTooltipModule } from '@angular/material/tooltip';
import { finalize } from 'rxjs/operators';
import { RbacService } from '../../services/rbac.service';
import { PermissionService } from '../../services/permission.service';

interface CatalogModule {
  module_key: string;
  name: string;
  actions: { action_key: string; label: string }[];
}

@Component({
  selector: 'app-role-management',
  standalone: true,
  imports: [
    CommonModule, FormsModule, MatButtonModule, MatIconModule,
    MatFormFieldModule, MatInputModule, MatSelectModule,
    MatProgressSpinnerModule, MatSnackBarModule, MatTooltipModule
  ],
  template: `
    <div class="rm">
      <header class="rm-head">
        <div class="rm-title">
          <div class="rm-mark"><mat-icon>admin_panel_settings</mat-icon></div>
          <div>
            <h2>Role Management</h2>
            <p>Create roles, assign them to people, and decide what each role can open or change.</p>
          </div>
        </div>
        <div class="rm-stats">
          <div><strong>{{ roles.length }}</strong><span>Roles</span></div>
          <div><strong>{{ users.length }}</strong><span>People</span></div>
          <div><strong>{{ activeRoles.length }}</strong><span>Active</span></div>
        </div>
      </header>

      <nav class="rm-tabs">
        <button type="button" [class.on]="tab === 'roles'" (click)="tab = 'roles'">
          <mat-icon>badge</mat-icon> Roles
        </button>
        <button type="button" [class.on]="tab === 'people'" (click)="tab = 'people'">
          <mat-icon>group</mat-icon> Assign
        </button>
        <button type="button" [class.on]="tab === 'perms'" (click)="tab = 'perms'">
          <mat-icon>tune</mat-icon> Permissions
        </button>
      </nav>

      <section *ngIf="tab === 'roles'" class="panel">
        <div class="create-bar">
          <mat-icon>add_circle</mat-icon>
          <input [(ngModel)]="newRoleName" placeholder="New role name, for example Payroll Clerk" (keyup.enter)="createRole()">
          <button type="button" class="btn primary" (click)="createRole()" [disabled]="!newRoleName.trim() || savingRole">
            {{ savingRole ? 'Creating…' : 'Create role' }}
          </button>
        </div>

        <div class="loader" *ngIf="loadingRoles"><mat-spinner diameter="28"></mat-spinner> Loading roles…</div>

        <div class="role-grid" *ngIf="!loadingRoles">
          <article class="role-card" *ngFor="let r of roles" [class.locked]="r.is_super_admin" [class.off]="!r.is_active">
            <div class="role-top">
              <div class="role-ico"><mat-icon>{{ r.is_super_admin ? 'shield' : 'badge' }}</mat-icon></div>
              <div class="role-meta" *ngIf="editingId !== r.id">
                <h3>{{ r.name }}</h3>
                <span>{{ r.slug }}</span>
              </div>
              <div class="role-meta edit" *ngIf="editingId === r.id">
                <input [(ngModel)]="editName" (keyup.enter)="saveEdit(r)" (keyup.escape)="editingId = null">
              </div>
            </div>
            <div class="pills">
              <span class="pill" [class.bad]="!r.is_active">{{ r.is_active ? 'Active' : 'Inactive' }}</span>
              <span class="pill teal" *ngIf="r.is_super_admin">Protected</span>
              <span class="pill" *ngIf="r.is_system && !r.is_super_admin">System</span>
              <span class="pill">{{ r.user_count || 0 }} people</span>
            </div>
            <div class="role-actions">
              <button type="button" *ngIf="editingId !== r.id" (click)="beginEdit(r)" [disabled]="r.is_super_admin" matTooltip="Rename">
                <mat-icon>edit</mat-icon>
              </button>
              <button type="button" *ngIf="editingId === r.id" (click)="saveEdit(r)" matTooltip="Save name"><mat-icon>check</mat-icon></button>
              <button type="button" (click)="toggleRole(r)" [disabled]="r.is_super_admin" matTooltip="Activate or deactivate">
                <mat-icon>{{ r.is_active ? 'toggle_on' : 'toggle_off' }}</mat-icon>
              </button>
              <button type="button" class="danger" (click)="deleteRole(r)"
                [disabled]="r.is_super_admin || r.is_system || (r.user_count > 0)" matTooltip="Delete unused role">
                <mat-icon>delete</mat-icon>
              </button>
            </div>
          </article>
        </div>
      </section>

      <section *ngIf="tab === 'people'" class="panel">
        <div class="create-bar">
          <mat-icon>search</mat-icon>
          <input [(ngModel)]="userQuery" placeholder="Search by name or email">
        </div>
        <div class="loader" *ngIf="loadingUsers"><mat-spinner diameter="28"></mat-spinner> Loading people…</div>
        <div class="people" *ngIf="!loadingUsers">
          <div class="person" *ngFor="let u of filteredUsers">
            <div class="avatar">{{ initials(u.name) }}</div>
            <div class="who">
              <strong>{{ u.name }}</strong>
              <span>{{ u.email }}</span>
            </div>
            <select [(ngModel)]="u._roleId" (ngModelChange)="assignRole(u)">
              <option *ngFor="let r of activeRoles" [ngValue]="r.id">{{ r.name }}</option>
            </select>
          </div>
          <p class="empty" *ngIf="filteredUsers.length === 0">No people match that search.</p>
        </div>
      </section>

      <section *ngIf="tab === 'perms'" class="panel">
        <div class="perm-bar">
          <label>
            Role
            <select [(ngModel)]="selectedRoleId" (ngModelChange)="loadRolePermissions()">
              <option [ngValue]="null" disabled>Choose a role</option>
              <option *ngFor="let r of editableRoles" [ngValue]="r.id">{{ r.name }}</option>
            </select>
          </label>
          <div class="perm-actions">
            <button type="button" class="btn ghost" (click)="selectAllGlobal(true)" [disabled]="!selectedRoleId">Select all</button>
            <button type="button" class="btn ghost" (click)="selectAllGlobal(false)" [disabled]="!selectedRoleId">Clear all</button>
            <button type="button" class="btn ghost" (click)="cancelPermissionEdits()" [disabled]="!permsDirty">Cancel</button>
            <button type="button" class="btn primary" (click)="savePermissions()" [disabled]="!selectedRoleId || savingPerms || !permsDirty">
              {{ savingPerms ? 'Saving…' : 'Save permissions' }}
            </button>
          </div>
        </div>
        <p class="dirty" *ngIf="permsDirty">You have unsaved changes.</p>
        <div class="loader" *ngIf="loadingPerms"><mat-spinner diameter="28"></mat-spinner> Loading permissions…</div>
        <p class="empty" *ngIf="!loadingPerms && !selectedRoleId">Pick a role to edit its access. Super Admin stays fully unlocked and cannot be changed here.</p>

        <div class="modules" *ngIf="!loadingPerms && selectedRoleId">
          <article class="mod" *ngFor="let mod of catalog">
            <div class="mod-head">
              <div>
                <h3>{{ mod.name }}</h3>
                <span>{{ grantedCount(mod) }} / {{ mod.actions.length }} on</span>
              </div>
              <div class="mod-links">
                <button type="button" (click)="selectModule(mod.module_key, true)">All</button>
                <button type="button" (click)="selectModule(mod.module_key, false)">None</button>
              </div>
            </div>
            <div class="toggles">
              <button type="button" class="tog" *ngFor="let action of mod.actions"
                [class.on]="isChecked(mod.module_key, action.action_key)"
                (click)="setPermission(mod.module_key, action.action_key, !isChecked(mod.module_key, action.action_key))">
                <mat-icon>{{ isChecked(mod.module_key, action.action_key) ? 'check_circle' : 'radio_button_unchecked' }}</mat-icon>
                {{ action.label }}
              </button>
            </div>
          </article>
        </div>
      </section>
    </div>
  `,
  styles: [`
    .rm { display: flex; flex-direction: column; gap: 16px; }
    .rm-head {
      display: flex; justify-content: space-between; gap: 16px; flex-wrap: wrap; align-items: center;
      background: #fff; border: 1px solid #e2e8f0; border-radius: 18px; padding: 18px 20px;
      box-shadow: 0 8px 24px rgba(15, 23, 42, 0.04);
    }
    .rm-title { display: flex; gap: 14px; align-items: center; }
    .rm-mark {
      width: 48px; height: 48px; border-radius: 14px; display: grid; place-items: center;
      background: linear-gradient(145deg, #0f766e, #0d9488); color: #fff;
    }
    h2 { margin: 0; font-size: 1.35rem; letter-spacing: -0.03em; }
    .rm-title p { margin: 4px 0 0; color: #64748b; font-size: 0.88rem; max-width: 520px; }
    .rm-stats { display: flex; gap: 10px; }
    .rm-stats div {
      min-width: 78px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px;
      padding: 8px 12px; display: flex; flex-direction: column;
    }
    .rm-stats strong { font-size: 1.15rem; color: #0f766e; }
    .rm-stats span { font-size: 0.72rem; color: #64748b; font-weight: 650; }
    .rm-tabs { display: flex; gap: 8px; flex-wrap: wrap; }
    .rm-tabs button {
      border: 1px solid #e2e8f0; background: #fff; color: #334155; border-radius: 999px;
      height: 38px; padding: 0 14px; display: inline-flex; align-items: center; gap: 6px;
      font: inherit; font-weight: 650; font-size: 0.86rem; cursor: pointer;
    }
    .rm-tabs button mat-icon { font-size: 18px; width: 18px; height: 18px; }
    .rm-tabs button.on { background: #0f766e; color: #fff; border-color: #0f766e; }
    .panel { display: flex; flex-direction: column; gap: 14px; }
    .create-bar, .perm-bar {
      display: flex; gap: 10px; align-items: center; background: #fff; border: 1px solid #e2e8f0;
      border-radius: 16px; padding: 10px 12px;
    }
    .create-bar mat-icon { color: #0f766e; }
    .create-bar input, .perm-bar select, .person select, .role-meta.edit input {
      flex: 1; border: 0; outline: none; font: inherit; font-size: 0.92rem; background: transparent; color: #0f172a; min-width: 0;
    }
    .perm-bar { flex-wrap: wrap; justify-content: space-between; }
    .perm-bar label { display: flex; flex-direction: column; gap: 4px; font-size: 0.72rem; font-weight: 700; color: #64748b; min-width: 220px; }
    .perm-bar select, .person select {
      height: 38px; border: 1px solid #d0d7e2; border-radius: 10px; padding: 0 10px; background: #fff; font-weight: 600;
    }
    .perm-actions, .mod-links { display: flex; gap: 8px; flex-wrap: wrap; }
    .btn {
      height: 38px; border-radius: 10px; border: 1px solid transparent; padding: 0 14px;
      font: inherit; font-weight: 700; font-size: 0.85rem; cursor: pointer;
    }
    .btn.primary { background: #0f766e; color: #fff; }
    .btn.primary:disabled { opacity: 0.45; cursor: not-allowed; }
    .btn.ghost { background: #fff; border-color: #d0d7e2; color: #334155; }
    .loader { display: flex; align-items: center; gap: 10px; color: #64748b; padding: 8px 4px; }
    .role-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: 12px; }
    .role-card {
      background: #fff; border: 1px solid #e2e8f0; border-radius: 16px; padding: 14px;
      display: flex; flex-direction: column; gap: 12px; box-shadow: 0 8px 24px rgba(15, 23, 42, 0.04);
    }
    .role-card.locked { background: linear-gradient(180deg, #f0fdfa, #fff 42%); }
    .role-card.off { opacity: 0.72; }
    .role-top { display: flex; gap: 10px; align-items: center; }
    .role-ico {
      width: 40px; height: 40px; border-radius: 12px; background: #f0fdfa; color: #0f766e;
      display: grid; place-items: center; flex-shrink: 0;
    }
    .role-meta { min-width: 0; flex: 1; }
    .role-meta h3 { margin: 0; font-size: 1rem; }
    .role-meta span { color: #64748b; font-size: 0.75rem; }
    .pills { display: flex; flex-wrap: wrap; gap: 6px; }
    .pill { background: #f1f5f9; color: #334155; border-radius: 999px; padding: 3px 8px; font-size: 0.72rem; font-weight: 700; }
    .pill.teal { background: #ccfbf1; color: #0f766e; }
    .pill.bad { background: #fee2e2; color: #991b1b; }
    .role-actions { display: flex; gap: 6px; }
    .role-actions button, .mod-links button {
      width: 34px; height: 34px; border-radius: 10px; border: 1px solid #e2e8f0; background: #fff;
      display: grid; place-items: center; cursor: pointer; color: #334155;
    }
    .mod-links button { width: auto; padding: 0 10px; font: inherit; font-size: 0.75rem; font-weight: 700; }
    .role-actions button:disabled { opacity: 0.35; cursor: not-allowed; }
    .role-actions .danger { color: #b91c1c; }
    .role-actions mat-icon { font-size: 18px; width: 18px; height: 18px; }
    .people { display: flex; flex-direction: column; gap: 8px; }
    .person {
      display: flex; align-items: center; gap: 12px; background: #fff; border: 1px solid #e2e8f0;
      border-radius: 14px; padding: 10px 12px;
    }
    .avatar {
      width: 38px; height: 38px; border-radius: 50%; background: #0f766e; color: #fff;
      display: grid; place-items: center; font-weight: 800; font-size: 0.75rem; flex-shrink: 0;
    }
    .who { flex: 1; min-width: 0; display: flex; flex-direction: column; }
    .who span { color: #64748b; font-size: 0.78rem; }
    .person select { width: 190px; flex: none; }
    .dirty { margin: 0; color: #b45309; font-weight: 700; font-size: 0.85rem; }
    .empty { color: #64748b; background: #fff; border: 1px dashed #cbd5e1; border-radius: 14px; padding: 22px; }
    .modules { display: grid; grid-template-columns: repeat(auto-fill, minmax(320px, 1fr)); gap: 12px; }
    .mod { background: #fff; border: 1px solid #e2e8f0; border-radius: 16px; padding: 14px; }
    .mod-head { display: flex; justify-content: space-between; gap: 8px; align-items: flex-start; margin-bottom: 10px; }
    .mod-head h3 { margin: 0; font-size: 0.98rem; }
    .mod-head span { color: #64748b; font-size: 0.75rem; }
    .toggles { display: flex; flex-wrap: wrap; gap: 8px; }
    .tog {
      border: 1px solid #e2e8f0; background: #f8fafc; color: #475569; border-radius: 999px;
      height: 32px; padding: 0 10px; display: inline-flex; align-items: center; gap: 4px;
      font: inherit; font-size: 0.78rem; font-weight: 700; cursor: pointer;
    }
    .tog mat-icon { font-size: 16px; width: 16px; height: 16px; }
    .tog.on { background: #f0fdfa; color: #0f766e; border-color: #99f6e4; }
    @media (max-width: 700px) {
      .person { flex-wrap: wrap; }
      .person select { width: 100%; }
    }
  `] })
export class RoleManagement implements OnInit {
  private rbac = inject(RbacService);
  private permissions = inject(PermissionService);
  private snackBar = inject(MatSnackBar);
  private cdr = inject(ChangeDetectorRef);

  roles: any[] = [];
  users: any[] = [];
  catalog: CatalogModule[] = [];
  selected = new Set<string>();
  savedSnapshot = new Set<string>();
  selectedRoleId: number | null = null;

  tab: 'roles' | 'people' | 'perms' = 'roles';
  newRoleName = '';
  userQuery = '';
  editingId: number | null = null;
  editName = '';
  loadingRoles = false;
  loadingUsers = false;
  loadingPerms = false;
  savingRole = false;
  savingPerms = false;
  permsDirty = false;

  roleColumns = ['name', 'status', 'users', 'actions'];
  userColumns = ['name', 'role'];

  actionColumns = [
    { key: 'view', label: 'View' },
    { key: 'create', label: 'Create' },
    { key: 'edit', label: 'Edit' },
    { key: 'delete', label: 'Delete' },
    { key: 'approve', label: 'Approve' },
    { key: 'reject', label: 'Reject' },
    { key: 'export', label: 'Export' },
    { key: 'checkin', label: 'Check-in' },
    { key: 'manage_balances', label: 'Balances' },
    { key: 'process', label: 'Process' },
    { key: 'mark_paid', label: 'Paid' },
    { key: 'assign', label: 'Assign' },
    { key: 'manage', label: 'Manage' },
  ];

  get activeRoles() {
    return this.roles.filter(r => r.is_active);
  }

  get editableRoles() {
    return this.roles.filter(r => !r.is_super_admin);
  }

  get filteredUsers() {
    const q = this.userQuery.trim().toLowerCase();
    if (!q) return this.users;
    return this.users.filter(u =>
      (u.name || '').toLowerCase().includes(q) || (u.email || '').toLowerCase().includes(q)
    );
  }

  initials(name: string): string {
    return (name || '?').split(' ').map(p => p[0]).join('').toUpperCase().slice(0, 2);
  }

  grantedCount(mod: CatalogModule): number {
    return mod.actions.filter(a => this.isChecked(mod.module_key, a.action_key)).length;
  }

  beginEdit(r: any): void {
    this.editingId = r.id;
    this.editName = r.name;
  }

  saveEdit(r: any): void {
    const name = this.editName.trim();
    if (!name) return;
    this.rbac.updateRole(r.id, { name, description: r.description }).subscribe({
      next: () => {
        this.editingId = null;
        this.snackBar.open('Role updated', 'OK', { duration: 2500 });
        this.loadRoles();
      },
      error: (e) => this.snackBar.open(e.error?.message || 'Update failed', 'Close', { duration: 4000 })
    });
  }

  ngOnInit(): void {
    this.loadRoles();
    this.loadUsers();
    this.rbac.getCatalog().subscribe({
      next: (res: any) => {
        this.catalog = res?.data?.modules || [];
        this.cdr.detectChanges();
      }
    });
  }

  loadRoles(): void {
    this.loadingRoles = true;
    this.rbac.listRoles().pipe(finalize(() => { this.loadingRoles = false; this.cdr.detectChanges(); }))
      .subscribe({
        next: (res: any) => { this.roles = res?.data || []; },
        error: () => this.snackBar.open('Failed to load roles', 'Close', { duration: 3000 })
      });
  }

  loadUsers(): void {
    this.loadingUsers = true;
    this.rbac.listUsers().pipe(finalize(() => { this.loadingUsers = false; this.cdr.detectChanges(); }))
      .subscribe({
        next: (res: any) => {
          this.users = (res?.data || []).map((u: any) => ({
            ...u,
            _roleId: u.role_id || this.roles.find(r => r.slug === u.role_slug)?.id
          }));
        },
        error: () => this.snackBar.open('Failed to load users', 'Close', { duration: 3000 })
      });
  }

  createRole(): void {
    this.savingRole = true;
    this.rbac.createRole({ name: this.newRoleName.trim() }).pipe(finalize(() => { this.savingRole = false; this.cdr.detectChanges(); }))
      .subscribe({
        next: () => {
          this.newRoleName = '';
          this.snackBar.open('Role created', 'OK', { duration: 2500 });
          this.loadRoles();
        },
        error: (e) => this.snackBar.open(e.error?.message || 'Create failed', 'Close', { duration: 4000 })
      });
  }

  startEditRole(r: any): void {
    const name = prompt('Role name', r.name);
    if (!name?.trim()) return;
    this.rbac.updateRole(r.id, { name: name.trim(), description: r.description }).subscribe({
      next: () => { this.snackBar.open('Role updated', 'OK', { duration: 2500 }); this.loadRoles(); },
      error: (e) => this.snackBar.open(e.error?.message || 'Update failed', 'Close', { duration: 4000 })
    });
  }

  toggleRole(r: any): void {
    this.rbac.toggleRole(r.id).subscribe({
      next: () => { this.loadRoles(); this.snackBar.open('Role status updated', 'OK', { duration: 2500 }); },
      error: (e) => this.snackBar.open(e.error?.message || 'Failed', 'Close', { duration: 4000 })
    });
  }

  deleteRole(r: any): void {
    if (!confirm(`Delete role "${r.name}"?`)) return;
    this.rbac.deleteRole(r.id).subscribe({
      next: () => { this.loadRoles(); this.snackBar.open('Role deleted', 'OK', { duration: 2500 }); },
      error: (e) => this.snackBar.open(e.error?.message || 'Delete failed', 'Close', { duration: 4000 })
    });
  }

  assignRole(u: any): void {
    this.rbac.assignUserRole(u.id, u._roleId).subscribe({
      next: () => this.snackBar.open(`Role updated for ${u.name}`, 'OK', { duration: 2500 }),
      error: (e) => this.snackBar.open(e.error?.message || 'Assign failed', 'Close', { duration: 4000 })
    });
  }

  loadRolePermissions(): void {
    if (!this.selectedRoleId) return;
    this.loadingPerms = true;
    this.rbac.getRolePermissions(this.selectedRoleId).pipe(finalize(() => { this.loadingPerms = false; this.cdr.detectChanges(); }))
      .subscribe({
        next: (res: any) => {
          const list: string[] = res?.data?.permissions || [];
          this.selected = new Set(list);
          this.savedSnapshot = new Set(list);
          this.permsDirty = false;
        },
        error: () => this.snackBar.open('Failed to load permissions', 'Close', { duration: 3000 })
      });
  }

  hasAction(mod: CatalogModule, actionKey: string): boolean {
    return mod.actions.some(a => a.action_key === actionKey);
  }

  isChecked(moduleKey: string, actionKey: string): boolean {
    return this.selected.has(`${moduleKey}.${actionKey}`);
  }

  setPermission(moduleKey: string, actionKey: string, checked: boolean): void {
    const key = `${moduleKey}.${actionKey}`;
    if (checked) this.selected.add(key);
    else this.selected.delete(key);
    this.syncDirty();
  }

  selectModule(moduleKey: string, all: boolean): void {
    const mod = this.catalog.find(m => m.module_key === moduleKey);
    if (!mod) return;
    for (const a of mod.actions) {
      const key = `${moduleKey}.${a.action_key}`;
      if (all) this.selected.add(key);
      else this.selected.delete(key);
    }
    this.syncDirty();
  }

  selectAllGlobal(all: boolean): void {
    for (const mod of this.catalog) {
      for (const a of mod.actions) {
        const key = `${mod.module_key}.${a.action_key}`;
        if (all) this.selected.add(key);
        else this.selected.delete(key);
      }
    }
    this.syncDirty();
  }

  cancelPermissionEdits(): void {
    this.selected = new Set(this.savedSnapshot);
    this.permsDirty = false;
  }

  savePermissions(): void {
    if (!this.selectedRoleId) return;
    this.savingPerms = true;
    this.rbac.saveRolePermissions(this.selectedRoleId, Array.from(this.selected))
      .pipe(finalize(() => { this.savingPerms = false; this.cdr.detectChanges(); }))
      .subscribe({
        next: () => {
          this.savedSnapshot = new Set(this.selected);
          this.permsDirty = false;
          this.snackBar.open('Permissions saved', 'OK', { duration: 2500 });
          this.permissions.refresh().subscribe();
        },
        error: (e) => this.snackBar.open(e.error?.message || 'Save failed', 'Close', { duration: 4000 })
      });
  }

  private syncDirty(): void {
    const a = Array.from(this.selected).sort().join('|');
    const b = Array.from(this.savedSnapshot).sort().join('|');
    this.permsDirty = a !== b;
    this.cdr.detectChanges();
  }
}
