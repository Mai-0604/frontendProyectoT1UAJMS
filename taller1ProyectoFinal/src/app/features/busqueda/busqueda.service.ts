import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Pagina } from '../../core/models/pagina.model';
import { OpcionesTexto } from '../textos/texto.model';
import { FiltrosBusqueda, ResultadoBusqueda } from './busqueda.model';

@Injectable({
  providedIn: 'root',
})
export class BusquedaService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = environment.enlace_backend;
  private readonly urlApi = `${this.baseUrl}/busqueda`;

  // Combos: Áreas, Editoriales y Tipos
  opciones(): Observable<OpcionesTexto> {
    return this.http.get<OpcionesTexto>(`${this.urlApi}/opciones`);
  }

  buscar(filtros: FiltrosBusqueda, pagina: number): Observable<Pagina<ResultadoBusqueda>> {
    const params = new HttpParams()
      .set('titulo', filtros.titulo)
      .set('autor', filtros.autor)
      .set('coda', filtros.coda)
      .set('code', filtros.code)
      .set('codtipo', filtros.codtipo)
      .set('pagina', pagina);
    return this.http.get<Pagina<ResultadoBusqueda>>(this.urlApi, { params });
  }

  obtener(codt: number): Observable<ResultadoBusqueda> {
    return this.http.get<ResultadoBusqueda>(`${this.urlApi}/${codt}`);
  }

  // El PDF se muestra desde el backend: GET /documentos/{nombre}
  urlDocumento(nombre: string): string {
    return `${this.baseUrl}/documentos/${nombre}`;
  }
}
