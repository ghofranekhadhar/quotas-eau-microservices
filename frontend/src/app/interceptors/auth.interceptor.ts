import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { AuthService } from '../services/auth.service';
import { from, switchMap } from 'rxjs';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const authService = inject(AuthService);

  // Ajouter le token uniquement pour les appels vers la Gateway (localhost:9093)
  if (req.url.includes('localhost:9093') || req.url.includes('/reservoir/') || req.url.includes('/distribution/')) {
    if (authService.isAuthenticated()) {
      return from(authService.updateToken()).pipe(
        switchMap(token => {
          if (token) {
            const cloned = req.clone({
              setHeaders: {
                Authorization: `Bearer ${token}`
              }
            });
            return next(cloned);
          }
          return next(req);
        })
      );
    }
  }

  return next(req);
};
