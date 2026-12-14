import { Routes } from '@angular/router';
import { pageRoutes } from './pages/generated/page-routes';

const accountPage = (title: string, description: string, path: string) => ({
  seo: { title, description, path, image: '/assets/seo/home.jpg', imageAlt: 'Старе місто Кам’янця-Подільського', noindex: true },
});

export const routes: Routes = [
  ...pageRoutes,
  {
    path: 'sign-in',
    data: accountPage('Вхід', 'Увійдіть, щоб заповнити профіль працівника або бізнесу.', '/sign-in/'),
    loadComponent: () => import('./pages/sign-in/sign-in.component').then(m => m.SignIn),
  },
  {
    path: 'profile',
    data: accountPage('Ваш профіль', 'Профіль працівника або бізнесу в IT Kamianets.', '/profile/'),
    loadComponent: () => import('./pages/profile/profile.component').then(m => m.Profile),
  },
  { path: '404', loadComponent: () => import('./pages/not-found/not-found.component').then(m => m.NotFound) },
  { path: '**', redirectTo: '404' },
];
