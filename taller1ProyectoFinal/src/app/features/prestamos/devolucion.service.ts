import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { FiltroEstado, Pagina } from '../../core/models/pagina.model';
import { DevolucionDetalle, DevolucionFila, FiltrosFecha, PrestamoFila } from './prestamo.model';

@Injectable({
  providedIn: 'root',
})
export class DevolucionService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = environment.enlace_backend;
  private readonly urlApi = `${this.baseUrl}/devoluciones`;

  prestamos(filtros: FiltrosFecha, nro: string, situacion: 'P' | 'D', pagina: number): Observable<Pagina<PrestamoFila>> {
    const params = this.conFechas(filtros, new HttpParams()
      .set('estudiante', filtros.estudiante)
      .set('nro', nro)
      .set('situacion', situacion)
      .set('pagina', pagina));
    return this.http.get<Pagina<PrestamoFila>>(`${this.urlApi}/prestamos`, { params });
  }

  registrar(codp: number, ejemplares: number[]): Observable<DevolucionDetalle> {
    return this.http.post<DevolucionDetalle>(this.urlApi, { codp, ejemplares });
  }

  listar(filtros: FiltrosFecha, estado: FiltroEstado, pagina: number): Observable<Pagina<DevolucionFila>> {
    const params = this.conFechas(filtros, new HttpParams()
      .set('estudiante', filtros.estudiante)
      .set('estado', estado)
      .set('pagina', pagina));
    return this.http.get<Pagina<DevolucionFila>>(this.urlApi, { params });
  }

  obtener(codd: number): Observable<DevolucionDetalle> {
    return this.http.get<DevolucionDetalle>(`${this.urlApi}/${codd}`);
  }

  anular(codd: number): Observable<DevolucionDetalle> {
    return this.http.delete<DevolucionDetalle>(`${this.urlApi}/${codd}`);
  }

  private conFechas(filtros: FiltrosFecha, params: HttpParams): HttpParams {
    if (filtros.desde) {
      params = params.set('desde', filtros.desde);
    }
    if (filtros.hasta) {
      params = params.set('hasta', filtros.hasta);
    }
    return params;
  }
}
