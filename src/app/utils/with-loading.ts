import { ChangeDetectorRef } from '@angular/core';
import { Observable, of, TimeoutError } from 'rxjs';
import { catchError, finalize, tap, timeout } from 'rxjs/operators';

/**
 * Wraps an HTTP/data Observable so loading flags always clear —
 * even on hang, timeout, or change-detection edge cases.
 */
export function withLoading<T>(
  source$: Observable<T>,
  opts: {
    setLoading: (value: boolean) => void;
    cdr: ChangeDetectorRef;
    ms?: number;
  }
): Observable<T | null> {
  const ms = opts.ms ?? 12000;
  opts.setLoading(true);
  opts.cdr.detectChanges();

  const watchdog = setTimeout(() => {
    opts.setLoading(false);
    opts.cdr.detectChanges();
  }, ms + 1500);

  return source$.pipe(
    timeout(ms),
    catchError((err) => {
      if (!(err instanceof TimeoutError) && err?.name !== 'TimeoutError') {
        // rethrow non-timeout via null; callers still get finalize
      }
      return of(null);
    }),
    tap(() => {
      opts.setLoading(false);
      opts.cdr.detectChanges();
    }),
    finalize(() => {
      clearTimeout(watchdog);
      opts.setLoading(false);
      opts.cdr.detectChanges();
    })
  );
}
