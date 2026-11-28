import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { FiltroEstado, Pagina } from '../../core/models/pagina.model';
import { Editorial } from './editorial.model';

@Injectable({
  providedIn: 'root',
})
export class EditorialService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = environment.enlace_backend;
  private readonly urlApi = `${this.baseUrl}/editoriales`;

  listar(filtro: string, estado: FiltroEstado, pagina: number): Observable<Pagina<Editorial>> {
    const params = new HttpParams().set('filtro', filtro).set('estado', estado).set('pagina', pagina);
    return this.http.get<Pagina<Editorial>>(this.urlApi, { params });
  }

  crear(nombre: string): Observable<Editorial> {
    return this.http.post<Editorial>(this.urlApi, { nombre });
  }

  actualizar(code: number, nombre: string): Observable<Editorial> {
    return this.http.put<Editorial>(`${this.urlApi}/${code}`, { nombre });
  }

  // Eliminación lógica (ESTADO = 0)
  eliminar(code: number): Observable<Editorial> {
    return this.http.delete<Editorial>(`${this.urlApi}/${code}`);
  }

  // Habilitar (ESTADO = 1)
  habilitar(code: number): Observable<Editorial> {
    return this.http.put<Editorial>(`${this.urlApi}/${code}/habilitar`, {});
  }
}
