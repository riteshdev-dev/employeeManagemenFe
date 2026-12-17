import { Component, inject, PLATFORM_ID } from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { AuthService } from '../../service/auth';
import { PermissionService } from '../../services/permission.service';
import { switchMap } from 'rxjs/operators';
import { of } from 'rxjs';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [
    CommonModule, ReactiveFormsModule, RouterLink,
    MatCardModule, MatFormFieldModule, MatInputModule,
    MatButtonModule, MatIconModule, MatProgressSpinnerModule, MatSnackBarModule
  ],
  template: `
    <div class="login-container">
      <mat-card class="login-card">
        <div class="header">
          <div class="logo-circle">
            <mat-icon>badge</mat-icon>
          </div>
          <h2>WorkNest</h2>
          <p>Sign in to your employee workspace</p>
        </div>

        <form [formGroup]="loginForm" (ngSubmit)="onSubmit()">
          <mat-form-field appearance="outline" class="full-width">
            <mat-label>Email Address</mat-label>
            <input matInput type="email" formControlName="email" placeholder="name@company.com">
            <mat-icon matPrefix>email</mat-icon>
            <mat-error *ngIf="loginForm.get('email')?.hasError('required')">Email is required</mat-error>
            <mat-error *ngIf="loginForm.get('email')?.hasError('email')">Enter a valid email</mat-error>
          </mat-form-field>

          <mat-form-field appearance="outline" class="full-width">
            <mat-label>Password</mat-label>
            <input matInput [type]="hidePassword ? 'password' : 'text'" formControlName="password">
            <mat-icon matPrefix>lock</mat-icon>
            <button mat-icon-button matSuffix (click)="hidePassword = !hidePassword" type="button">
              <mat-icon>{{hidePassword ? 'visibility_off' : 'visibility'}}</mat-icon>
            </button>
            <mat-error *ngIf="loginForm.get('password')?.hasError('required')">Password is required</mat-error>
          </mat-form-field>

          <button mat-raised-button color="primary" class="full-width submit-btn" [disabled]="loginForm.invalid || loading">
            <mat-spinner diameter="20" *ngIf="loading"></mat-spinner>
            <span *ngIf="!loading">Sign In</span>
          </button>
        </form>

        <div class="demo-section">
          <p class="demo-title">Quick Demo Login:</p>
          <div class="demo-buttons">
            <button mat-stroked-button (click)="fillDemo('admin@company.com', 'Admin@123')">Super Admin</button>
            <button mat-stroked-button (click)="fillDemo('hr@company.com', 'Hr@123')">HR</button>
            <button mat-stroked-button (click)="fillDemo('manager@company.com', 'Manager@123')">Manager</button>
            <button mat-stroked-button (click)="fillDemo('john.smith@company.com', 'Emp@123')">Employee</button>
          </div>
        </div>

        <div class="card-footer">
          <p>Don't have an account? <a routerLink="/register">Register here</a></p>
        </div>
      </mat-card>
    </div>
  `,
  styles: [`
    .login-container {
      display: flex; align-items: center; justify-content: center; min-height: 100vh; padding: 20px;
      background:
        radial-gradient(900px 500px at 15% 10%, rgba(20, 184, 166, 0.28), transparent 55%),
        radial-gradient(800px 480px at 90% 90%, rgba(3, 105, 161, 0.22), transparent 50%),
        linear-gradient(160deg, #0b1220 0%, #0f172a 45%, #134e4a 100%);
    }
    .login-card {
      width: 100%; max-width: 440px; border-radius: 20px !important; padding: 36px 28px 28px !important;
      border: 1px solid rgba(255,255,255,0.65) !important;
      box-shadow: 0 20px 50px rgba(0,0,0,0.28) !important; background: rgba(255,255,255,0.97) !important;
      animation: rise 0.4s ease;
    }
    @keyframes rise { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: none; } }
    .header { text-align: center; margin-bottom: 28px; }
    .logo-circle {
      width: 64px; height: 64px; border-radius: 16px; background: linear-gradient(145deg, #ccfbf1, #99f6e4);
      color: #0f766e; display: flex; align-items: center; justify-content: center; margin: 0 auto 14px;
    }
    .logo-circle mat-icon { font-size: 34px; width: 34px; height: 34px; }
    .header h2 { font-size: 1.55rem; font-weight: 800; color: #0f172a; margin: 0 0 6px; letter-spacing: -0.03em; }
    .header p { font-size: 0.875rem; color: #64748b; margin: 0; }
    .full-width { width: 100%; margin-bottom: 8px; }
    .submit-btn {
      height: 48px; font-size: 1rem; font-weight: 700; border-radius: 12px; margin-top: 8px;
      background: #0f766e !important;
    }
    .demo-section { margin-top: 24px; padding-top: 16px; border-top: 1px solid #e2e8f0; }
    .demo-title { font-size: 0.78rem; color: #64748b; font-weight: 600; margin-bottom: 10px; letter-spacing: 0.02em; }
    .demo-buttons { display: flex; gap: 8px; flex-wrap: wrap; }
    .demo-buttons button {
      flex: 1; min-width: 80px; font-size: 0.75rem; font-weight: 650;
      border-color: #99f6e4 !important; color: #0f766e !important; border-radius: 10px !important;
    }
    .card-footer { text-align: center; margin-top: 20px; font-size: 0.875rem; color: #64748b; }
    .card-footer a { color: #0f766e; text-decoration: none; font-weight: 700; }
  `]
})
export class Login {
  private fb = inject(FormBuilder);
  private authService = inject(AuthService);
  private permissionService = inject(PermissionService);
  private router = inject(Router);
  private snackBar = inject(MatSnackBar);
  private platformId = inject(PLATFORM_ID);

  hidePassword = true;
  loading = false;

  loginForm: FormGroup = this.fb.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required]]
  });

  fillDemo(email: string, pw: string): void {
    this.loginForm.patchValue({ email, password: pw });
  }

  onSubmit(): void {
    if (this.loginForm.invalid) return;
    this.loading = true;
    this.authService.login(this.loginForm.value).pipe(
      switchMap((res) => this.permissionService.refresh().pipe(switchMap(() => of(res))))
    ).subscribe({
      next: (res) => {
        this.loading = false;
        this.snackBar.open(`Welcome back, ${res.user.name}!`, 'OK', { duration: 3000 });
        this.router.navigate(['/dashboard']);
      },
      error: (err) => {
        this.loading = false;
        const msg = err.error?.message || 'Login failed. Check your credentials.';
        this.snackBar.open(msg, 'Close', { duration: 4000, panelClass: ['error-snackbar'] });
      }
    });
  }
}
