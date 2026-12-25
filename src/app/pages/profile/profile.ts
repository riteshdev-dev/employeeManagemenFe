import { Component, OnDestroy, inject, ChangeDetectorRef, afterNextRender } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatChipsModule } from '@angular/material/chips';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { finalize } from 'rxjs/operators';
import { ProfileService } from '../../services/profile.service';
import { AuthService } from '../../service/auth';

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [
    CommonModule, ReactiveFormsModule, MatCardModule, MatButtonModule,
    MatIconModule, MatFormFieldModule, MatInputModule, MatChipsModule,
    MatProgressSpinnerModule, MatSnackBarModule
  ],
  template: `
    <div class="page-container profile-page">
      <div class="section-header">
        <div>
          <h2>My Profile</h2>
          <p class="subtitle">Manage your personal details, profile photo, and view your complete account information</p>
        </div>
      </div>

      <div class="inline-loader" *ngIf="isProfileLoading">
        <mat-spinner diameter="28"></mat-spinner>
        <span>Loading profile details...</span>
      </div>

      <!-- Modern Profile Hero Card -->
      <mat-card class="hero-card">
        <div class="hero-banner"></div>
        <div class="hero-body">
          <div class="avatar-upload-wrap">
            <div class="avatar-frame">
              <img *ngIf="photoUrl" [src]="photoUrl" alt="Profile photo" class="avatar-img" (error)="photoLoadFailed = true">
              <span *ngIf="!photoUrl">{{ userInitials }}</span>
            </div>
            <label class="avatar-edit-btn" [class.disabled]="isUploadingPhoto" title="Upload profile photo">
              <input type="file" accept="image/jpeg,image/png,image/webp" hidden (change)="onPhotoSelected($event)" [disabled]="isUploadingPhoto">
              <mat-spinner diameter="16" *ngIf="isUploadingPhoto"></mat-spinner>
              <mat-icon *ngIf="!isUploadingPhoto">photo_camera</mat-icon>
            </label>
          </div>

          <div class="hero-info">
            <h3>{{ displayName }}</h3>
            <p class="hero-email">{{ userProfile?.user?.email || authService.currentUser?.email || '—' }}</p>
            <div class="hero-pills">
              <span class="role-pill">{{ formatRole(userProfile?.user?.role || authService.currentUser?.role) }}</span>
              <span class="meta-pill" *ngIf="emp?.employee_code">
                <mat-icon>badge</mat-icon> {{ emp.employee_code }}
              </span>
              <span class="status-pill" [class.inactive]="!isAccountActive">
                <span class="status-dot"></span> {{ isAccountActive ? 'Active' : 'Inactive' }}
              </span>
            </div>
          </div>

          <div class="hero-quick-meta">
            <div class="qm-item" *ngIf="emp?.department_name">
              <span class="qm-label">Department</span>
              <span class="qm-val">{{ emp.department_name }}</span>
            </div>
            <div class="qm-item" *ngIf="emp?.designation_name">
              <span class="qm-label">Designation</span>
              <span class="qm-val">{{ emp.designation_name }}</span>
            </div>
            <div class="qm-item" *ngIf="emp?.manager_name">
              <span class="qm-label">Manager</span>
              <span class="qm-val">{{ emp.manager_name }}</span>
            </div>
          </div>
        </div>
      </mat-card>

      <!-- Main 2-Column Content -->
      <div class="profile-grid">
        <!-- Left: Editable Contact & Personal Info -->
        <mat-card class="info-card">
          <div class="card-head">
            <div class="card-icon"><mat-icon>edit_note</mat-icon></div>
            <div>
              <h3>Personal & Contact Details</h3>
              <p>Keep your contact information up to date</p>
            </div>
          </div>

          <form [formGroup]="profileForm" (ngSubmit)="updateProfile()" class="profile-form">
            <mat-form-field appearance="outline" class="full-width">
              <mat-label>Full Name</mat-label>
              <input matInput formControlName="name" placeholder="Enter full name">
              <mat-icon matPrefix class="field-icon">person</mat-icon>
            </mat-form-field>

            <div class="form-row-2">
              <mat-form-field appearance="outline">
                <mat-label>Phone Number</mat-label>
                <input matInput formControlName="phone" placeholder="Enter phone number">
                <mat-icon matPrefix class="field-icon">call</mat-icon>
              </mat-form-field>

              <mat-form-field appearance="outline">
                <mat-label>Emergency Contact</mat-label>
                <input matInput formControlName="emergency_contact" placeholder="Emergency phone">
                <mat-icon matPrefix class="field-icon">contact_phone</mat-icon>
              </mat-form-field>
            </div>

            <mat-form-field appearance="outline" class="full-width">
              <mat-label>Address</mat-label>
              <input matInput formControlName="address" placeholder="Street address">
              <mat-icon matPrefix class="field-icon">home</mat-icon>
            </mat-form-field>

            <div class="form-row-2">
              <mat-form-field appearance="outline">
                <mat-label>City</mat-label>
                <input matInput formControlName="city" placeholder="City">
              </mat-form-field>

              <mat-form-field appearance="outline">
                <mat-label>State</mat-label>
                <input matInput formControlName="state" placeholder="State">
              </mat-form-field>
            </div>

            <div class="form-actions">
              <button mat-raised-button color="primary" type="submit" [disabled]="profileForm.invalid || isSubmittingProfile">
                <mat-spinner diameter="18" *ngIf="isSubmittingProfile"></mat-spinner>
                <mat-icon *ngIf="!isSubmittingProfile">save</mat-icon>
                <span *ngIf="!isSubmittingProfile">Save Profile</span>
              </button>
            </div>
          </form>
        </mat-card>

        <!-- Right: Complete Account & Employment Overview -->
        <mat-card class="info-card">
          <div class="card-head">
            <div class="card-icon"><mat-icon>assignment_ind</mat-icon></div>
            <div>
              <h3>Account & Employment Info</h3>
              <p>Organization records linked to your account</p>
            </div>
          </div>

          <div class="detail-grid">
            <div class="detail-tile">
              <span class="dt-label">Full Name</span>
              <span class="dt-val">{{ displayName }}</span>
            </div>
            <div class="detail-tile">
              <span class="dt-label">Email Address</span>
              <span class="dt-val">{{ userProfile?.user?.email || authService.currentUser?.email || 'N/A' }}</span>
            </div>
            <div class="detail-tile">
              <span class="dt-label">Role</span>
              <span class="dt-val">{{ formatRole(userProfile?.user?.role || authService.currentUser?.role) }}</span>
            </div>
            <div class="detail-tile">
              <span class="dt-label">Account Created</span>
              <span class="dt-val">{{ userProfile?.user?.created_at ? (userProfile.user.created_at | date:'mediumDate') : 'N/A' }}</span>
            </div>

            <ng-container *ngIf="emp">
              <div class="detail-tile">
                <span class="dt-label">Employee Code</span>
                <span class="dt-val">{{ emp.employee_code || 'N/A' }}</span>
              </div>
              <div class="detail-tile">
                <span class="dt-label">Department</span>
                <span class="dt-val">{{ emp.department_name || 'N/A' }}</span>
              </div>
              <div class="detail-tile">
                <span class="dt-label">Designation</span>
                <span class="dt-val">{{ emp.designation_name || 'N/A' }}</span>
              </div>
              <div class="detail-tile">
                <span class="dt-label">Reporting Manager</span>
                <span class="dt-val">{{ emp.manager_name || 'N/A' }}</span>
              </div>
              <div class="detail-tile">
                <span class="dt-label">Joining Date</span>
                <span class="dt-val">{{ emp.joining_date ? (emp.joining_date | date:'mediumDate') : 'N/A' }}</span>
              </div>
              <div class="detail-tile">
                <span class="dt-label">Employment Type</span>
                <span class="dt-val">{{ formatEmploymentType(emp.employment_type) }}</span>
              </div>
              <div class="detail-tile">
                <span class="dt-label">Date of Birth</span>
                <span class="dt-val">{{ emp.dob ? (emp.dob | date:'mediumDate') : 'N/A' }}</span>
              </div>
              <div class="detail-tile">
                <span class="dt-label">Gender</span>
                <span class="dt-val">{{ emp.gender || 'N/A' }}</span>
              </div>
              <div class="detail-tile" *ngIf="emp.salary">
                <span class="dt-label">Monthly Salary</span>
                <span class="dt-val">₹{{ emp.salary | number }}</span>
              </div>
              <div class="detail-tile">
                <span class="dt-label">Employee Status</span>
                <span class="dt-val">{{ (emp.status || 'active') | titlecase }}</span>
              </div>
            </ng-container>
          </div>
        </mat-card>
      </div>

      <!-- Bank Details (if available) -->
      <mat-card class="info-card bank-card" *ngIf="emp && (emp.bank_name || emp.bank_account || emp.ifsc_code)">
        <div class="card-head">
          <div class="card-icon"><mat-icon>account_balance</mat-icon></div>
          <div>
            <h3>Bank Details</h3>
            <p>Payroll account details on file</p>
          </div>
        </div>
        <div class="detail-grid bank-grid">
          <div class="detail-tile">
            <span class="dt-label">Bank Name</span>
            <span class="dt-val">{{ emp.bank_name || 'N/A' }}</span>
          </div>
          <div class="detail-tile">
            <span class="dt-label">Account Number</span>
            <span class="dt-val">{{ emp.bank_account || 'N/A' }}</span>
          </div>
          <div class="detail-tile">
            <span class="dt-label">IFSC Code</span>
            <span class="dt-val">{{ emp.ifsc_code || 'N/A' }}</span>
          </div>
        </div>
      </mat-card>
    </div>
  `,
  styles: [`
    .subtitle { color: #64748b; font-size: 0.875rem; margin: 4px 0 0; }
    .inline-loader {
      display: flex; align-items: center; gap: 12px; padding: 12px 16px;
      color: #475569; background: #ffffff; border: 1px solid #e2e8f0;
      margin-bottom: 16px; border-radius: 12px; font-size: 0.88rem;
    }

    .hero-card {
      border-radius: 18px !important; overflow: hidden; margin-bottom: 20px; padding: 0 !important;
    }
    .hero-banner {
      height: 86px;
      background: linear-gradient(120deg, #0f766e 0%, #0d9488 55%, #14b8a6 100%);
    }
    .hero-body {
      display: flex; align-items: center; gap: 20px; flex-wrap: wrap;
      padding: 0 24px 22px; margin-top: -38px;
    }

    .avatar-upload-wrap { position: relative; flex-shrink: 0; }
    .avatar-frame {
      width: 92px; height: 92px; border-radius: 22px;
      background: linear-gradient(135deg, #0f766e, #0d9488);
      color: #ffffff; font-weight: 800; font-size: 1.9rem;
      display: flex; align-items: center; justify-content: center;
      border: 4px solid #ffffff; overflow: hidden;
      box-shadow: 0 10px 24px rgba(15, 118, 110, 0.22);
    }
    .avatar-img { width: 100%; height: 100%; object-fit: cover; display: block; }
    .avatar-edit-btn {
      position: absolute; right: -4px; bottom: -4px;
      width: 32px; height: 32px; border-radius: 50%;
      background: #0f172a; color: #ffffff; border: 2px solid #ffffff;
      display: flex; align-items: center; justify-content: center;
      cursor: pointer; transition: background 0.15s ease, transform 0.15s ease;
    }
    .avatar-edit-btn:hover:not(.disabled) { background: #0f766e; transform: scale(1.06); }
    .avatar-edit-btn.disabled { opacity: 0.7; cursor: wait; }
    .avatar-edit-btn mat-icon { font-size: 16px; width: 16px; height: 16px; }

    .hero-info { flex: 1; min-width: 220px; padding-top: 38px; }
    .hero-info h3 { margin: 0; font-size: 1.45rem; font-weight: 800; color: #0f172a; }
    .hero-email { margin: 2px 0 10px; color: #64748b; font-size: 0.9rem; }
    .hero-pills { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
    .role-pill {
      padding: 4px 12px; border-radius: 999px;
      background: #f0fdfa; color: #0f766e; font-size: 0.76rem; font-weight: 700;
      letter-spacing: 0.03em; border: 1px solid #99f6e4;
    }
    .meta-pill {
      display: inline-flex; align-items: center; gap: 4px;
      padding: 4px 10px; border-radius: 999px;
      background: #f1f5f9; color: #334155; font-size: 0.76rem; font-weight: 600;
    }
    .meta-pill mat-icon { font-size: 14px; width: 14px; height: 14px; }
    .status-pill {
      display: inline-flex; align-items: center; gap: 6px;
      padding: 4px 10px; border-radius: 999px;
      background: #ecfdf5; color: #166534; font-size: 0.76rem; font-weight: 700;
    }
    .status-pill.inactive { background: #fef2f2; color: #991b1b; }
    .status-dot { width: 7px; height: 7px; border-radius: 50%; background: #16a34a; }
    .status-pill.inactive .status-dot { background: #dc2626; }

    .hero-quick-meta {
      display: flex; gap: 20px; flex-wrap: wrap; padding-top: 38px;
    }
    .qm-item { display: flex; flex-direction: column; gap: 2px; }
    .qm-label { font-size: 0.7rem; text-transform: uppercase; letter-spacing: 0.05em; color: #64748b; font-weight: 600; }
    .qm-val { font-size: 0.9rem; font-weight: 700; color: #0f172a; }

    .profile-grid { display: grid; grid-template-columns: 1.1fr 1fr; gap: 20px; align-items: start; }
    @media (max-width: 960px) {
      .profile-grid { grid-template-columns: 1fr; }
      .hero-info, .hero-quick-meta { padding-top: 8px; }
    }

    .info-card { border-radius: 16px !important; padding: 22px !important; }
    .bank-card { margin-top: 20px; }
    .card-head {
      display: flex; align-items: center; gap: 12px;
      padding-bottom: 14px; margin-bottom: 18px; border-bottom: 1px solid #e2e8f0;
    }
    .card-icon {
      width: 40px; height: 40px; border-radius: 11px;
      background: #f0fdfa; color: #0f766e;
      display: flex; align-items: center; justify-content: center; flex-shrink: 0;
    }
    .card-head h3 { margin: 0; font-size: 1.05rem; font-weight: 700; color: #0f172a; }
    .card-head p { margin: 2px 0 0; font-size: 0.8rem; color: #64748b; }

    .profile-form { display: flex; flex-direction: column; gap: 4px; }
    .form-row-2 { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
    @media (max-width: 600px) { .form-row-2 { grid-template-columns: 1fr; gap: 0; } }
    .full-width { width: 100%; }
    .field-icon { color: #64748b; margin-right: 6px; font-size: 18px; width: 18px; height: 18px; }
    .form-actions { display: flex; justify-content: flex-end; margin-top: 6px; }
    .form-actions button { display: inline-flex; align-items: center; gap: 6px; }

    .detail-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
    .bank-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); }
    @media (max-width: 600px) {
      .detail-grid, .bank-grid { grid-template-columns: 1fr; }
    }
    .detail-tile {
      display: flex; flex-direction: column; gap: 3px;
      background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px;
      padding: 11px 14px;
    }
    .dt-label {
      font-size: 0.7rem; font-weight: 600; color: #64748b;
      text-transform: uppercase; letter-spacing: 0.04em;
    }
    .dt-val { font-size: 0.9rem; font-weight: 600; color: #0f172a; word-break: break-word; }
  `]
})
export class Profile implements OnDestroy {
  authService = inject(AuthService);
  private profileService = inject(ProfileService);
  private fb = inject(FormBuilder);
  private snackBar = inject(MatSnackBar);
  private cdr = inject(ChangeDetectorRef);

  userProfile: any = null;
  isProfileLoading = false;
  isSubmittingProfile = false;
  isUploadingPhoto = false;
  photoLoadFailed = false;
  private photoObjectUrl: string | null = null;

  profileForm: FormGroup = this.fb.group({
    name: [this.authService.currentUser?.name || '', Validators.required],
    phone: [''],
    emergency_contact: [''],
    address: [''],
    city: [''],
    state: ['']
  });

  get emp(): any {
    return this.userProfile?.employee || null;
  }

  get displayName(): string {
    return this.userProfile?.user?.name || this.authService.currentUser?.name || 'User';
  }

  get isAccountActive(): boolean {
    if (this.userProfile?.user?.is_active !== undefined) {
      return Number(this.userProfile.user.is_active) === 1;
    }
    return true;
  }

  get userInitials(): string {
    return this.displayName
      .split(' ')
      .filter(Boolean)
      .map((n: string) => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  }

  get photoUrl(): string | null {
    if (this.photoLoadFailed) return null;
    return this.photoObjectUrl;
  }

  constructor() {
    afterNextRender(() => {
      this.loadProfile();
    });
  }

  ngOnDestroy(): void {
    this.revokePhotoUrl();
  }

  private revokePhotoUrl(): void {
    if (this.photoObjectUrl) {
      URL.revokeObjectURL(this.photoObjectUrl);
      this.photoObjectUrl = null;
    }
  }

  private fetchAuthenticatedPhoto(): void {
    this.profileService.getMyPhoto().subscribe({
      next: (blob: Blob) => {
        this.revokePhotoUrl();
        this.photoObjectUrl = URL.createObjectURL(blob);
        this.photoLoadFailed = false;
        this.cdr.detectChanges();
      },
      error: () => {
        this.revokePhotoUrl();
        this.photoLoadFailed = true;
        this.cdr.detectChanges();
      }
    });
  }

  loadProfile(): void {
    this.isProfileLoading = true;
    this.cdr.detectChanges();
    this.profileService.getMe().pipe(
      finalize(() => {
        this.isProfileLoading = false;
        this.cdr.detectChanges();
      })
    ).subscribe({
      next: (res: any) => {
        if (res?.data) {
          this.userProfile = res.data;
          this.photoLoadFailed = false;
          this.profileForm.patchValue({
            name: res.data.user?.name || this.authService.currentUser?.name || '',
            phone: res.data.employee?.phone || '',
            emergency_contact: res.data.employee?.emergency_contact || '',
            address: res.data.employee?.address || '',
            city: res.data.employee?.city || '',
            state: res.data.employee?.state || ''
          });
          // Only fetch protected photo blob when user actually has a photo stored in DB
          if (res.data.user?.profile_photo || res.data.employee?.profile_photo) {
            this.fetchAuthenticatedPhoto();
          } else {
            this.revokePhotoUrl();
          }
        }
        this.cdr.detectChanges();
      },
      error: () => {
        this.cdr.detectChanges();
      }
    });
  }

  onPhotoSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;

    const allowed = ['image/jpeg', 'image/png', 'image/webp', 'image/jpg'];
    if (!allowed.includes(file.type)) {
      this.snackBar.open('Only JPEG, PNG, or WEBP images are allowed.', 'Close');
      input.value = '';
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      this.snackBar.open('Image size must be 5 MB or less.', 'Close');
      input.value = '';
      return;
    }

    this.isUploadingPhoto = true;
    this.cdr.detectChanges();
    this.profileService.uploadPhoto(file).pipe(
      finalize(() => {
        this.isUploadingPhoto = false;
        input.value = '';
        this.cdr.detectChanges();
      })
    ).subscribe({
      next: (res: any) => {
        const path = res?.data?.profile_photo;
        if (path && this.userProfile?.user) {
          this.userProfile.user.profile_photo = path;
          if (this.userProfile.employee) this.userProfile.employee.profile_photo = path;
        }
        // Preview the newly uploaded photo via authenticated endpoint (no token in URL)
        this.fetchAuthenticatedPhoto();
        this.snackBar.open(res?.message || 'Profile photo updated successfully!', 'Close');
        this.cdr.detectChanges();
      },
      error: () => {
        this.cdr.detectChanges();
      }
    });
  }

  updateProfile(): void {
    if (this.profileForm.invalid) return;
    this.isSubmittingProfile = true;
    this.cdr.detectChanges();

    this.profileService.updateProfile(this.profileForm.value).pipe(
      finalize(() => {
        this.isSubmittingProfile = false;
        this.cdr.detectChanges();
      })
    ).subscribe({
      next: (res: any) => {
        this.snackBar.open(res?.message || 'Profile updated successfully!', 'Close');
        this.loadProfile();
      },
      error: () => {
        this.cdr.detectChanges();
      }
    });
  }

  formatRole(role?: string): string {
    if (!role) return 'User';
    return role.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
  }

  formatEmploymentType(type?: string): string {
    if (!type) return 'N/A';
    return type.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
  }
}
