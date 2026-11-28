import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { FiltroEstado, Pagina } from '../../core/models/pagina.model';
import { Autor, AutorRequest } from './autor.model';

@Injectable({
  providedIn: 'root',
})
export class AutorService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = environment.enlace_backend;
  private readonly urlApi = `${this.baseUrl}/autores`;

  listar(filtro: string, estado: FiltroEstado, pagina: number): Observable<Pagina<Autor>> {
    const params = new HttpParams().set('filtro', filtro).set('estado', estado).set('pagina', pagina);
    return this.http.get<Pagina<Autor>>(this.urlApi, { params });
  }

  obtener(coda: number): Observable<Autor> {
    return this.http.get<Autor>(`${this.urlApi}/${coda}`);
  }

  crear(datos: AutorRequest): Observable<Autor> {
    return this.http.post<Autor>(this.urlApi, datos);
  }

  actualizar(coda: number, datos: AutorRequest): Observable<Autor> {
    return this.http.put<Autor>(`${this.urlApi}/${coda}`, datos);
  }

  eliminar(coda: number): Observable<Autor> {
    return this.http.delete<Autor>(`${this.urlApi}/${coda}`);
  }

  habilitar(coda: number): Observable<Autor> {
    return this.http.put<Autor>(`${this.urlApi}/${coda}/habilitar`, {});
  }
}
