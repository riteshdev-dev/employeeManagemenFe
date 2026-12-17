import { RenderMode, ServerRoute } from '@angular/ssr';

/**
 * Client-render the app. Prerender/SSR runs guards without localStorage,
 * so a refresh was serving the logged-out login page.
 */
export const serverRoutes: ServerRoute[] = [
  {
    path: '**',
    renderMode: RenderMode.Client
  }
];
