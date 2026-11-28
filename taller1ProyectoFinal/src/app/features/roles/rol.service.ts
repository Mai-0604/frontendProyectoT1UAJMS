import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { FiltroEstado, Pagina } from '../../core/models/pagina.model';
import { Rol } from './rol.model';

@Injectable({
  providedIn: 'root',
})
export class RolService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = environment.enlace_backend;
  private readonly urlApi = `${this.baseUrl}/roles`;

  listar(filtro: string, estado: FiltroEstado, pagina: number): Observable<Pagina<Rol>> {
    const params = new HttpParams().set('filtro', filtro).set('estado', estado).set('pagina', pagina);
    return this.http.get<Pagina<Rol>>(this.urlApi, { params });
  }

  crear(nombre: string): Observable<Rol> {
    return this.http.post<Rol>(this.urlApi, { nombre });
  }

  actualizar(codr: number, nombre: string): Observable<Rol> {
    return this.http.put<Rol>(`${this.urlApi}/${codr}`, { nombre });
  }

  eliminar(codr: number): Observable<Rol> {
    return this.http.delete<Rol>(`${this.urlApi}/${codr}`);
  }

  habilitar(codr: number): Observable<Rol> {
    return this.http.put<Rol>(`${this.urlApi}/${codr}/habilitar`, {});
  }
}
