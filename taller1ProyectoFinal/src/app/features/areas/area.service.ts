import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { FiltroEstado, Pagina } from '../../core/models/pagina.model';
import { Area } from './area.model';

@Injectable({
  providedIn: 'root',
})
export class AreaService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = environment.enlace_backend;
  private readonly urlApi = `${this.baseUrl}/areas`;

  listar(filtro: string, estado: FiltroEstado, pagina: number): Observable<Pagina<Area>> {
    const params = new HttpParams().set('filtro', filtro).set('estado', estado).set('pagina', pagina);
    return this.http.get<Pagina<Area>>(this.urlApi, { params });
  }

  crear(nombre: string): Observable<Area> {
    return this.http.post<Area>(this.urlApi, { nombre });
  }

  actualizar(coda: number, nombre: string): Observable<Area> {
    return this.http.put<Area>(`${this.urlApi}/${coda}`, { nombre });
  }

  // Eliminación lógica (ESTADO = 0)
  eliminar(coda: number): Observable<Area> {
    return this.http.delete<Area>(`${this.urlApi}/${coda}`);
  }

  // Habilitar (ESTADO = 1)
  habilitar(coda: number): Observable<Area> {
    return this.http.put<Area>(`${this.urlApi}/${coda}/habilitar`, {});
  }
}
