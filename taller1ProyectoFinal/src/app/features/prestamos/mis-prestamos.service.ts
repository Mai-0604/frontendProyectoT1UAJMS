import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Libro, PrestamoDetalle, PrestamoFila } from './prestamo.model';

// Mis Préstamos: préstamos del usuario conectado (el backend toma el login del token)
@Injectable({
  providedIn: 'root',
})
export class MisPrestamosService {
  private readonly http = inject(HttpClient);
  private readonly urlApi = `${environment.enlace_backend}/usuarios/mis-prestamos`;

  listar(): Observable<PrestamoFila[]> {
    return this.http.get<PrestamoFila[]>(this.urlApi);
  }

  obtener(codp: number): Observable<PrestamoDetalle> {
    return this.http.get<PrestamoDetalle>(`${this.urlApi}/${codp}`);
  }

  libro(codinv: number): Observable<Libro> {
    return this.http.get<Libro>(`${this.urlApi}/libros/${codinv}`);
  }
}
