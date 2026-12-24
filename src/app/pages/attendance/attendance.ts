import { Component, OnDestroy, inject, ChangeDetectorRef, afterNextRender } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatCardModule } from '@angular/material/card';
import { MatTableModule } from '@angular/material/table';
import { MatIconModule } from '@angular/material/icon';
import { MatChipsModule } from '@angular/material/chips';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { finalize } from 'rxjs/operators';
import { AttendanceService } from '../../services/attendance.service';
import { AuthService } from '../../service/auth';
import { MOCK_ATTENDANCE } from '../../mock-data';
import {
  computeElapsedSeconds,
  computeServerOffsetMs,
  formatDurationHMS,
  formatIstTime,
  getIstDateString
} from '../../utils/attendance-time';

@Component({
  selector: 'app-attendance',
  standalone: true,
  imports: [
    CommonModule, FormsModule, MatCardModule, MatTableModule,
    MatIconModule, MatChipsModule, MatProgressSpinnerModule, MatSnackBarModule,
    MatPaginatorModule
  ],
  template: `
    <div class="page-container att-page">
      <div class="section-header">
        <div>
          <h2>{{ isEmployeeView ? 'My Attendance' : 'Attendance Log' }}</h2>
          <p class="subtitle">
            {{ isEmployeeView
              ? 'Your check-ins, check-outs and working hours'
              : 'Monitor daily check-ins, check-outs, work modes, and working hours' }}
          </p>
          <p class="period-chip" *ngIf="fromDate && toDate">
            <mat-icon>date_range</mat-icon>
            Showing: {{ fromDate | date:'mediumDate' }} – {{ toDate | date:'mediumDate' }}
          </p>
        </div>
        <div class="actions" *ngIf="authService.canMarkOwnAttendance()">
          <select class="field" [(ngModel)]="selectedWorkMode" *ngIf="!todayAtt?.check_in" aria-label="Work mode">
            <option value="Office">Office</option>
            <option value="Work From Home">WFH</option>
            <option value="Hybrid">Hybrid</option>
          </select>
          <span class="live-timer-pill" *ngIf="todayAtt?.check_in && !todayAtt?.check_out">
            <span class="live-dot"></span>
            Working: <strong>{{ liveWorkingDuration }}</strong>
          </span>
          <span class="completed-pill" *ngIf="todayAtt?.check_in && todayAtt?.check_out">
            <mat-icon>check_circle</mat-icon>
            Completed: <strong>{{ liveWorkingDuration }}</strong>
          </span>
          <button type="button" class="btn btn-primary" *ngIf="!todayAtt?.check_in" (click)="doCheckIn()" [disabled]="isSubmitting">
            <mat-icon>login</mat-icon> Check In
          </button>
          <button type="button" class="btn btn-ghost" *ngIf="!todayAtt?.check_out" (click)="doCheckOut()" [disabled]="!todayAtt?.check_in || isSubmitting">
            <mat-icon>logout</mat-icon> Check Out
          </button>
        </div>
      </div>

      <mat-card class="filter-card">
        <div class="filter-row" [class.employee-filters]="isEmployeeView">
          @if (canSearchEmployees) {
            <label class="field-wrap grow">
              <span class="field-label">Search</span>
              <input class="field" type="search" [(ngModel)]="searchTerm" placeholder="Name or code" (keyup.enter)="applyFilters()">
            </label>
          }

          @if (isEmployeeView) {
            <label class="field-wrap">
              <span class="field-label">Month</span>
              <select class="field" [(ngModel)]="selectedMonthKey" (ngModelChange)="onMonthChange()">
                <option *ngFor="let m of monthOptions" [value]="m.key">{{ m.label }}</option>
              </select>
            </label>
          }

          <label class="field-wrap">
            <span class="field-label">From</span>
            <input class="field" type="date" [(ngModel)]="fromDate" [max]="toDate || maxDate">
          </label>

          <label class="field-wrap">
            <span class="field-label">To</span>
            <input class="field" type="date" [(ngModel)]="toDate" [min]="fromDate" [max]="maxDate">
          </label>

          <label class="field-wrap">
            <span class="field-label">Status</span>
            <select class="field" [(ngModel)]="selectedStatus">
              <option value="">All</option>
              <option value="present">Present</option>
              <option value="absent">Absent</option>
              <option value="on_leave">On Leave</option>
            </select>
          </label>

          <label class="field-wrap">
            <span class="field-label">Work Mode</span>
            <select class="field" [(ngModel)]="selectedWorkModeFilter">
              <option value="">All</option>
              <option value="Office">Office</option>
              <option value="Work From Home">WFH</option>
              <option value="Hybrid">Hybrid</option>
            </select>
          </label>

          <div class="filter-actions">
            <button type="button" class="btn btn-primary" (click)="applyFilters()">
              <mat-icon>filter_list</mat-icon> Apply
            </button>
            <button type="button" class="btn btn-ghost" (click)="resetFilters()">
              <mat-icon>refresh</mat-icon> Reset
            </button>
          </div>
        </div>
      </mat-card>

      <mat-card class="table-card">
        <div class="inline-loader" *ngIf="isAttendanceLoading">
          <mat-spinner diameter="32"></mat-spinner>
          <span>Loading attendance logs...</span>
        </div>

        <div class="table-responsive">
          <table mat-table [dataSource]="attendanceRecords" class="full-width-table">
            <ng-container matColumnDef="date">
              <th mat-header-cell *matHeaderCellDef>Date</th>
              <td mat-cell *matCellDef="let a"><strong>{{a.date | date:'mediumDate'}}</strong></td>
            </ng-container>

            <ng-container matColumnDef="employee">
              <th mat-header-cell *matHeaderCellDef>Employee</th>
              <td mat-cell *matCellDef="let a">
                <div class="emp-cell">
                  <span class="emp-name">{{a.employee_name || 'Self'}}</span>
                  <span class="emp-sub">{{a.employee_code || 'N/A'}} • {{a.department_name || '—'}}</span>
                </div>
              </td>
            </ng-container>

            <ng-container matColumnDef="work_mode">
              <th mat-header-cell *matHeaderCellDef>Work Mode</th>
              <td mat-cell *matCellDef="let a">
                <span class="work-mode-badge" [ngClass]="getWorkModeClass(a.work_mode)">
                  {{a.work_mode || 'Office'}}
                </span>
              </td>
            </ng-container>

            <ng-container matColumnDef="check_in">
              <th mat-header-cell *matHeaderCellDef>Check In</th>
              <td mat-cell *matCellDef="let a">{{formatCheckTime(a.check_in_at, a.check_in)}}</td>
            </ng-container>

            <ng-container matColumnDef="check_out">
              <th mat-header-cell *matHeaderCellDef>Check Out</th>
              <td mat-cell *matCellDef="let a">{{formatCheckTime(a.check_out_at, a.check_out)}}</td>
            </ng-container>

            <ng-container matColumnDef="hours">
              <th mat-header-cell *matHeaderCellDef>Working Hours</th>
              <td mat-cell *matCellDef="let a">
                <span class="hours-val">{{getRowWorkingDuration(a)}}</span>
              </td>
            </ng-container>

            <ng-container matColumnDef="status">
              <th mat-header-cell *matHeaderCellDef>Status</th>
              <td mat-cell *matCellDef="let a">
                <mat-chip [class]="'chip-' + normalizeStatus(a.status)">{{getStatusLabel(a.status)}}</mat-chip>
              </td>
            </ng-container>

            <tr mat-header-row *matHeaderRowDef="displayedColumns"></tr>
            <tr mat-row *matRowDef="let row; columns: displayedColumns;"></tr>
          </table>

          <div class="no-records-msg" *ngIf="!isAttendanceLoading && attendanceRecords.length === 0">
            <mat-icon>info</mat-icon>
            <p>No attendance records for this period.</p>
          </div>

          <mat-paginator
            [length]="totalRecords"
            [pageSize]="pageSize"
            [pageSizeOptions]="[10, 25, 50]"
            (page)="onPageChange($event)">
          </mat-paginator>
        </div>
      </mat-card>
    </div>
  `,
  styles: [`
    .subtitle { color: #64748b; font-size: 0.85rem; margin: 4px 0 0; }
    .period-chip {
      display: inline-flex; align-items: center; gap: 6px; margin-top: 10px;
      padding: 5px 10px; border-radius: 8px; background: #f0fdfa; color: #0f766e;
      font-size: 0.75rem; font-weight: 650;
    }
    .period-chip mat-icon { font-size: 15px; width: 15px; height: 15px; }
    .inline-loader { display: flex; align-items: center; gap: 12px; padding: 16px; color: #555; background: #fafafa; }

    .actions { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; }
    .actions .field { width: 130px; }
    .live-timer-pill, .completed-pill {
      display: inline-flex; align-items: center; gap: 6px;
      height: 36px; padding: 0 12px; border-radius: 10px;
      font-size: 0.85rem; font-variant-numeric: tabular-nums;
      white-space: nowrap;
    }
    .live-timer-pill { background: #f0fdfa; color: #0f766e; border: 1px solid #99f6e4; }
    .completed-pill { background: #f0fdf4; color: #166534; border: 1px solid #bbf7d0; }
    .completed-pill mat-icon { font-size: 16px; width: 16px; height: 16px; }
    .live-dot {
      width: 8px; height: 8px; border-radius: 50%; background: #0d9488;
      animation: pulse-dot 1.5s infinite;
    }
    @keyframes pulse-dot {
      0%, 100% { opacity: 1; }
      50% { opacity: 0.35; }
    }

    .field-wrap {
      display: flex;
      flex-direction: column;
      gap: 4px;
      flex: 1 1 120px;
      max-width: 180px;
      min-width: 120px;
    }
    .field-wrap.grow { flex: 1.4 1 180px; max-width: 240px; }
    .filter-row.employee-filters .field-wrap { max-width: 160px; }
    .field-label {
      font-size: 0.7rem;
      font-weight: 650;
      color: #64748b;
      letter-spacing: 0.02em;
      line-height: 1;
    }
    .field {
      box-sizing: border-box;
      width: 100%;
      height: 36px;
      margin: 0;
      padding: 0 10px;
      border: 1px solid #d0d7e2;
      border-radius: 10px;
      background: #fff;
      color: #0f172a;
      font-family: inherit;
      font-size: 0.85rem;
      font-weight: 500;
      outline: none;
      appearance: none;
      -webkit-appearance: none;
    }
    select.field {
      background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%2364748b' stroke-width='2.5'%3E%3Cpath d='M6 9l6 6 6-6'/%3E%3C/svg%3E");
      background-repeat: no-repeat;
      background-position: right 10px center;
      padding-right: 28px;
      cursor: pointer;
    }
    .field:hover { border-color: #94a3b8; }
    .field:focus {
      border-color: #0f766e;
      box-shadow: 0 0 0 3px rgba(15, 118, 110, 0.12);
    }
    input[type="date"].field { padding-right: 8px; }

    .btn {
      box-sizing: border-box;
      height: 36px;
      min-width: 92px;
      padding: 0 12px;
      border-radius: 10px;
      border: 1px solid transparent;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 6px;
      font-family: inherit;
      font-size: 0.85rem;
      font-weight: 650;
      cursor: pointer;
      white-space: nowrap;
      line-height: 1;
    }
    .btn mat-icon { font-size: 16px; width: 16px; height: 16px; }
    .btn:disabled { opacity: 0.45; cursor: not-allowed; }
    .btn-primary { background: #0f766e; color: #fff; }
    .btn-primary:hover:not(:disabled) { background: #0d9488; }
    .btn-ghost { background: #fff; color: #334155; border-color: #d0d7e2; }
    .btn-ghost:hover:not(:disabled) { background: #f8fafc; }

    .filter-card { border-radius: 14px !important; margin-bottom: 20px; padding: 14px !important; }
    .filter-row {
      display: flex;
      flex-wrap: wrap;
      gap: 10px 12px;
      align-items: flex-end;
    }
    .filter-actions {
      display: flex;
      gap: 8px;
      align-items: center;
      flex: 0 0 auto;
    }

    .table-card { border-radius: 14px !important; overflow: hidden; }
    .full-width-table { width: 100%; }
    .emp-cell { display: flex; flex-direction: column; }
    .emp-name { font-weight: 600; color: #333; }
    .emp-sub { font-size: 0.75rem; color: #777; }
    .hours-val { font-weight: 600; color: #0f766e; }

    .work-mode-badge { display: inline-block; padding: 4px 10px; border-radius: 8px; font-size: 0.75rem; font-weight: 600; }
    .wm-office { background-color: #f0fdfa; color: #0f766e; }
    .wm-wfh { background-color: #e8f5e9; color: #2e7d32; }
    .wm-hybrid { background-color: #fff3e0; color: #e65100; }

    .no-records-msg { text-align: center; padding: 32px; color: #777; }
    .no-records-msg mat-icon { font-size: 36px; height: 36px; width: 36px; margin-bottom: 8px; color: #aaa; }

    @media (max-width: 700px) {
      .field-wrap, .filter-row.employee-filters .field-wrap, .field-wrap.grow {
        max-width: none; flex: 1 1 100%;
      }
      .filter-actions { width: 100%; }
      .filter-actions .btn { flex: 1; }
    }
  `]
})
export class Attendance implements OnDestroy {
  authService = inject(AuthService);
  private attService = inject(AttendanceService);
  private snackBar = inject(MatSnackBar);
  private cdr = inject(ChangeDetectorRef);

  attendanceRecords: any[] = [];
  todayAtt: any = null;
  liveWorkingDuration = '00:00:00';
  private serverOffsetMs = 0;
  private timerHandle: ReturnType<typeof setInterval> | null = null;
  isAttendanceLoading = false;
  isSubmitting = false;

  searchTerm = '';
  fromDate = '';
  toDate = '';
  maxDate = '';
  selectedStatus = '';
  selectedWorkModeFilter = '';
  selectedWorkMode: 'Office' | 'Work From Home' | 'Hybrid' = 'Office';
  selectedMonthKey = '';
  monthOptions: { key: string; label: string; from: string; to: string }[] = [];

  pageIndex = 0;
  pageSize = 10;
  totalRecords = 0;

  displayedColumns: string[] = [];

  get isEmployeeView(): boolean {
    return this.authService.isEmployee();
  }

  get canSearchEmployees(): boolean {
    if (this.isEmployeeView) return false;
    return this.authService.isAdminOrHR() || this.authService.isManager();
  }

  constructor() {
    this.initDateDefaults();

    afterNextRender(() => {
      this.displayedColumns = this.isEmployeeView
        ? ['date', 'work_mode', 'check_in', 'check_out', 'hours', 'status']
        : ['date', 'employee', 'work_mode', 'check_in', 'check_out', 'hours', 'status'];
      this.loadTodayAttendance();
      this.loadAttendance();
      this.cdr.detectChanges();
    });
  }

  ngOnDestroy(): void {
    this.stopTimer();
  }

  private applyTodayAttendance(record: any): void {
    this.todayAtt = record || null;
    this.serverOffsetMs = computeServerOffsetMs(record);
    if (record?.work_mode) {
      this.selectedWorkMode = record.work_mode;
    }
    this.updateLiveDuration();
    if (record?.check_in && !record?.check_out) {
      this.startTimer();
    } else {
      this.stopTimer();
    }
  }

  private startTimer(): void {
    this.stopTimer();
    this.timerHandle = setInterval(() => {
      this.updateLiveDuration();
      this.cdr.detectChanges();
    }, 1000);
  }

  private stopTimer(): void {
    if (this.timerHandle) {
      clearInterval(this.timerHandle);
      this.timerHandle = null;
    }
  }

  private updateLiveDuration(): void {
    if (!this.todayAtt?.check_in) {
      this.liveWorkingDuration = '00:00:00';
      return;
    }
    const seconds = computeElapsedSeconds(this.todayAtt, this.serverOffsetMs);
    this.liveWorkingDuration = formatDurationHMS(seconds);
  }

  formatCheckTime(iso?: string | null, fallback?: string | null): string {
    return formatIstTime(iso, fallback);
  }

  getRowWorkingDuration(row: any): string {
    if (!row?.check_in) return '-';
    if (!row.check_out && this.todayAtt && row.id === this.todayAtt.id) {
      return this.liveWorkingDuration;
    }
    return row.formatted_working_hours || formatDurationHMS(computeElapsedSeconds(row, this.serverOffsetMs));
  }

  private initDateDefaults(): void {
    const todayIst = getIstDateString();
    this.maxDate = todayIst;
    this.monthOptions = this.buildMonthOptions(todayIst);
    this.selectedMonthKey = this.monthOptions[0]?.key || '';
    const current = this.monthOptions[0];
    if (current) {
      this.fromDate = current.from;
      this.toDate = current.to;
    }
  }

  private buildMonthOptions(todayIst: string) {
    const [baseYear, baseMonth] = todayIst.split('-').map(Number);
    const options: { key: string; label: string; from: string; to: string }[] = [];
    for (let i = 0; i < 6; i++) {
      const d = new Date(Date.UTC(baseYear, baseMonth - 1 - i, 1));
      const year = d.getUTCFullYear();
      const month = d.getUTCMonth();
      const from = `${year}-${String(month + 1).padStart(2, '0')}-01`;
      const lastDayNum = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
      const lastDay = `${year}-${String(month + 1).padStart(2, '0')}-${String(lastDayNum).padStart(2, '0')}`;
      const to = i === 0 ? todayIst : lastDay;
      const label = d.toLocaleString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' });
      options.push({ key: `${year}-${String(month + 1).padStart(2, '0')}`, label, from, to });
    }
    return options;
  }

  onMonthChange(): void {
    const selected = this.monthOptions.find(m => m.key === this.selectedMonthKey);
    if (!selected) return;
    this.fromDate = selected.from;
    this.toDate = selected.to;
    this.pageIndex = 0;
    this.loadAttendance();
  }

  applyFilters(): void {
    this.pageIndex = 0;
    this.loadAttendance();
  }

  loadTodayAttendance(): void {
    this.attService.getToday().subscribe({
      next: (res: any) => {
        this.applyTodayAttendance(res?.data || null);
        this.cdr.detectChanges();
      },
      error: () => {
        this.cdr.detectChanges();
      }
    });
  }

  loadAttendance(): void {
    this.isAttendanceLoading = true;
    this.cdr.detectChanges();
    const filters: any = {
      page: this.pageIndex + 1,
      limit: this.pageSize
    };

    // Employees can only see their own data (backend also enforces this)
    if (this.canSearchEmployees && this.searchTerm) {
      filters.search = this.searchTerm;
    }
    if (this.fromDate) filters.from_date = this.fromDate;
    if (this.toDate) filters.to_date = this.toDate;
    if (this.selectedStatus) filters.status = this.selectedStatus;
    if (this.selectedWorkModeFilter) filters.work_mode = this.selectedWorkModeFilter;

    this.attService.getAll(filters).pipe(
      finalize(() => {
        this.isAttendanceLoading = false;
        this.cdr.detectChanges();
      })
    ).subscribe({
      next: (res: any) => {
        if (res && res.data) {
          this.attendanceRecords = res.data || [];
          this.totalRecords = res.pagination?.total || res.data?.length || 0;
        } else if (Array.isArray(res)) {
          this.attendanceRecords = res;
          this.totalRecords = res.length;
        }
        this.cdr.detectChanges();
      },
      error: () => {
        // Never fall back to mock multi-employee data for employees
        if (this.canSearchEmployees && this.attendanceRecords.length === 0) {
          this.attendanceRecords = MOCK_ATTENDANCE;
          this.totalRecords = MOCK_ATTENDANCE.length;
        } else if (this.isEmployeeView) {
          this.attendanceRecords = [];
          this.totalRecords = 0;
        }
        this.cdr.detectChanges();
      }
    });
  }

  resetFilters(): void {
    this.searchTerm = '';
    this.selectedStatus = '';
    this.selectedWorkModeFilter = '';
    this.pageIndex = 0;
    this.selectedMonthKey = this.monthOptions[0]?.key || '';
    const current = this.monthOptions[0];
    if (current) {
      this.fromDate = current.from;
      this.toDate = current.to;
    }
    this.loadAttendance();
  }

  onPageChange(event: PageEvent): void {
    this.pageIndex = event.pageIndex;
    this.pageSize = event.pageSize;
    this.loadAttendance();
  }

  getWorkModeClass(mode: string): string {
    switch (mode) {
      case 'Work From Home': return 'wm-wfh';
      case 'Hybrid': return 'wm-hybrid';
      default: return 'wm-office';
    }
  }

  normalizeStatus(status?: string): string {
    const s = (status || '').toLowerCase();
    if (s === 'late') return 'present';
    if (s === 'leave' || s === 'on_leave') return 'leave';
    return s || 'absent';
  }

  getStatusLabel(status?: string): string {
    const s = (status || '').toLowerCase();
    if (s === 'late' || s === 'present') return 'PRESENT';
    if (s === 'leave' || s === 'on_leave') return 'ON LEAVE';
    return 'ABSENT';
  }

  doCheckIn(): void {
    if (this.isSubmitting || this.todayAtt?.check_in) return;
    this.isSubmitting = true;
    this.cdr.detectChanges();
    this.attService.checkIn(this.selectedWorkMode).pipe(
      finalize(() => {
        this.isSubmitting = false;
        this.cdr.detectChanges();
      })
    ).subscribe({
      next: (res: any) => {
        if (res?.data) {
          this.applyTodayAttendance(res.data);
        } else {
          this.loadTodayAttendance();
        }
        this.snackBar.open(res?.message || 'Checked in successfully!', 'Close', { duration: 3500 });
        this.loadAttendance();
      },
      error: () => {
        this.loadTodayAttendance();
        this.cdr.detectChanges();
      }
    });
  }

  doCheckOut(): void {
    if (this.isSubmitting || !this.todayAtt?.check_in || this.todayAtt?.check_out) return;
    this.isSubmitting = true;
    this.cdr.detectChanges();
    this.attService.checkOut().pipe(
      finalize(() => {
        this.isSubmitting = false;
        this.cdr.detectChanges();
      })
    ).subscribe({
      next: (res: any) => {
        if (res?.data) {
          this.applyTodayAttendance(res.data);
        } else {
          this.loadTodayAttendance();
        }
        this.snackBar.open(res?.message || 'Checked out successfully!', 'Close', { duration: 3500 });
        this.loadAttendance();
      },
      error: () => {
        this.loadTodayAttendance();
        this.cdr.detectChanges();
      }
    });
  }
}
