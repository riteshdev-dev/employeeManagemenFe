import { Directive, Input, TemplateRef, ViewContainerRef, inject, OnDestroy } from '@angular/core';
import { PermissionService } from '../services/permission.service';
import { Subscription } from 'rxjs';

@Directive({
  selector: '[appHasPermission]',
  standalone: true,
})
export class HasPermissionDirective implements OnDestroy {
  private templateRef = inject(TemplateRef<unknown>);
  private viewContainer = inject(ViewContainerRef);
  private permissionService = inject(PermissionService);
  private sub?: Subscription;
  private lastKey = '';

  @Input() set appHasPermission(key: string) {
    this.lastKey = key || '';
    this.render();
    this.sub?.unsubscribe();
    this.sub = this.permissionService.loaded$.subscribe(() => this.render());
  }

  private render(): void {
    const key = this.lastKey;
    const allowed = key ? this.permissionService.canKey(key) : false;
    this.viewContainer.clear();
    if (allowed) {
      this.viewContainer.createEmbeddedView(this.templateRef);
    }
  }

  ngOnDestroy(): void {
    this.sub?.unsubscribe();
  }
}