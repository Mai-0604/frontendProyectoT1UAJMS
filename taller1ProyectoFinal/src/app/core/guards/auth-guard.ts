import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { catchError, forkJoin, map, of, switchMap } from 'rxjs';
import { Auth } from '../services/auth';

export const authGuard: CanActivateFn = (_route, state) => {
  const authService = inject(Auth);
  const router = inject(Router);
  const inicio = router.createUrlTree(['/inicio']);

  if (!authService.isLoggedIn()) {
    return inicio;
  }

  const ruta = state.url.split(/[?#]/)[0];

  return authService.getMisRoles().pipe(
    switchMap((roles) => roles.length === 0
      ? of([])
      : forkJoin(roles.map((rol) => authService.getMenusDeMiRol(rol.codr)))),
    map((menusPorRol) => {
      const permitida = menusPorRol.flat()
        .flatMap((menu) => menu.procesos)
        .some((proceso) => proceso.enlace === ruta);
      return permitida ? true : inicio;
    }),
    catchError(() => of(inicio))
  );
};
