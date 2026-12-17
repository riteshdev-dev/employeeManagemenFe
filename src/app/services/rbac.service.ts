import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

@Injectable({ providedIn: 'root' })
export class RbacService {
  private http = inject(HttpClient);
  private apiUrl = `${environment.apiUrl}/rbac`;

  getCatalog(): Observable<any> {
    return this.http.get(`${this.apiUrl}/catalog`);
  }

  listRoles(): Observable<any> {
    return this.http.get(`${this.apiUrl}/roles`);
  }

  createRole(body: { name: string; description?: string }): Observable<any> {
    return this.http.post(`${this.apiUrl}/roles`, body);
  }

  updateRole(id: number, body: { name: string; description?: string }): Observable<any> {
    return this.http.put(`${this.apiUrl}/roles/${id}`, body);
  }

  toggleRole(id: number): Observable<any> {
    return this.http.patch(`${this.apiUrl}/roles/${id}/toggle`, {});
  }

  deleteRole(id: number): Observable<any> {
    return this.http.delete(`${this.apiUrl}/roles/${id}`);
  }

  getRolePermissions(id: number): Observable<any> {
    return this.http.get(`${this.apiUrl}/roles/${id}/permissions`);
  }

  saveRolePermissions(id: number, permissions: string[]): Observable<any> {
    return this.http.put(`${this.apiUrl}/roles/${id}/permissions`, { permissions });
  }

  listUsers(): Observable<any> {
    return this.http.get(`${this.apiUrl}/users`);
  }

  assignUserRole(userId: number, role_id: number): Observable<any> {
    return this.http.patch(`${this.apiUrl}/users/${userId}/role`, { role_id });
  }
}