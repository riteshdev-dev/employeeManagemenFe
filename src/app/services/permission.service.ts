import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, Observable, tap } from 'rxjs';
import { environment } from '../../environments/environment';

export interface MyPermissionsPayload {
  roleId: number | null;
  roleSlug: string;
  isSuperAdmin: boolean;
  permissions: string[];
}

@Injectable({ providedIn: 'root' })
export class PermissionService {
  private http = inject(HttpClient);
  private apiUrl = `${environment.apiUrl}/rbac`;

  private permissionSet = new Set<string>();
  private loadedSubject = new BehaviorSubject(false);
  loaded$ = this.loadedSubject.asObservable();

  isSuperAdmin = false;
  roleSlug = '';

  setFromPayload(payload: MyPermissionsPayload | null | undefined): void {
    this.isSuperAdmin = !!payload?.isSuperAdmin;
    this.roleSlug = payload?.roleSlug || '';
    this.permissionSet = new Set(payload?.permissions || []);
    this.loadedSubject.next(true);
  }

  clear(): void {
    this.permissionSet.clear();
    this.isSuperAdmin = false;
    this.roleSlug = '';
    this.loadedSubject.next(false);
  }

  refresh(): Observable<any> {
    return this.http.get(`${this.apiUrl}/me/permissions`).pipe(
      tap((res: any) => {
        const data = res?.data || res;
        this.setFromPayload(data);
      })
    );
  }

  can(moduleKey: string, actionKey: string): boolean {
    if (this.isSuperAdmin) return true;
    return this.permissionSet.has(`${moduleKey}.${actionKey}`);
  }

  canKey(key: string): boolean {
    if (this.isSuperAdmin) return true;
    return this.permissionSet.has(key);
  }

  canViewModule(moduleKey: string): boolean {
    return this.can(moduleKey, 'view');
  }

  hasLoaded(): boolean {
    return this.loadedSubject.value;
  }
}