import { ChangeDetectorRef } from '@angular/core';
import { Observable, of } from 'rxjs';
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

  const paint = (loading: boolean) => {
    // Defer past the current render turn. Zoneless Angular otherwise
    // keeps the spinner after a 200 response until the next navigation.
    setTimeout(() => {
      opts.setLoading(loading);
      try {
        opts.cdr.detectChanges();
      } catch {
        /* view already destroyed */
      }
    });
  };

  const watchdog = setTimeout(() => paint(false), ms + 1500);

  return source$.pipe(
    timeout(ms),
    catchError(() => of(null)),
    tap(() => paint(false)),
    finalize(() => {
      clearTimeout(watchdog);
      paint(false);
    })
  );
}
