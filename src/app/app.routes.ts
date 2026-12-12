import { Routes } from '@angular/router';
import { pageRoutes } from './pages/generated/page-routes';

export const routes: Routes = [
  ...pageRoutes,
  { path: '404', loadComponent: () => import('./pages/not-found/not-found.component').then(m => m.NotFound) },
  { path: '**', redirectTo: '404' },
];
