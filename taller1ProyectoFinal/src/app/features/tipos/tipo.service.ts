import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { FiltroEstado, Pagina } from '../../core/models/pagina.model';
import { Tipo } from './tipo.model';

@Injectable({
  providedIn: 'root',
})
export class TipoService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = environment.enlace_backend;
  private readonly urlApi = `${this.baseUrl}/tipos`;

  listar(filtro: string, estado: FiltroEstado, pagina: number): Observable<Pagina<Tipo>> {
    const params = new HttpParams().set('filtro', filtro).set('estado', estado).set('pagina', pagina);
    return this.http.get<Pagina<Tipo>>(this.urlApi, { params });
  }

  crear(nombre: string, sw: number): Observable<Tipo> {
    return this.http.post<Tipo>(this.urlApi, { nombre, sw });
  }

  actualizar(codtipo: number, nombre: string, sw: number): Observable<Tipo> {
    return this.http.put<Tipo>(`${this.urlApi}/${codtipo}`, { nombre, sw });
  }

  // Eliminación lógica (ESTADO = 0)
  eliminar(codtipo: number): Observable<Tipo> {
    return this.http.delete<Tipo>(`${this.urlApi}/${codtipo}`);
  }

  // Habilitar (ESTADO = 1)
  habilitar(codtipo: number): Observable<Tipo> {
    return this.http.put<Tipo>(`${this.urlApi}/${codtipo}/habilitar`, {});
  }
}
