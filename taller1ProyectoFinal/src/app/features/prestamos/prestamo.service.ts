import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Opcion } from '../../core/models/opcion.model';
import { FiltroEstado, Pagina } from '../../core/models/pagina.model';
import { FiltrosFecha, PrestamoDetalle, PrestamoFila, PrestamoRequest } from './prestamo.model';

@Injectable({
  providedIn: 'root',
})
export class PrestamoService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = environment.enlace_backend;
  private readonly urlApi = `${this.baseUrl}/prestamos`;

  listar(filtros: FiltrosFecha, estado: FiltroEstado, pagina: number): Observable<Pagina<PrestamoFila>> {
    let params = new HttpParams().set('estudiante', filtros.estudiante).set('estado', estado).set('pagina', pagina);
    if (filtros.desde) {
      params = params.set('desde', filtros.desde);
    }
    if (filtros.hasta) {
      params = params.set('hasta', filtros.hasta);
    }
    return this.http.get<Pagina<PrestamoFila>>(this.urlApi, { params });
  }

  obtener(codp: number): Observable<PrestamoDetalle> {
    return this.http.get<PrestamoDetalle>(`${this.urlApi}/${codp}`);
  }

  estudiantes(): Observable<Opcion[]> {
    return this.http.get<Opcion[]>(`${this.urlApi}/estudiantes`);
  }

  ejemplaresLibres(): Observable<Opcion[]> {
    return this.http.get<Opcion[]>(`${this.urlApi}/ejemplares-libres`);
  }

  crear(datos: PrestamoRequest): Observable<PrestamoDetalle> {
    return this.http.post<PrestamoDetalle>(this.urlApi, datos);
  }

  eliminar(codp: number): Observable<PrestamoDetalle> {
    return this.http.delete<PrestamoDetalle>(`${this.urlApi}/${codp}`);
  }
}
