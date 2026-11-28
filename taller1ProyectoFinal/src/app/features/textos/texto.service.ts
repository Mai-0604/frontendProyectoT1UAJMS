import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Pagina } from '../../core/models/pagina.model';
import { FiltrosTexto, OpcionesTexto, TextoDetalle, TextoFila, TextoRequest } from './texto.model';

@Injectable({
  providedIn: 'root',
})
export class TextoService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = environment.enlace_backend;
  private readonly urlApi = `${this.baseUrl}/textos`;

  listar(filtros: FiltrosTexto, pagina: number): Observable<Pagina<TextoFila>> {
    const params = new HttpParams()
      .set('filtro', filtros.filtro)
      .set('code', filtros.code)
      .set('coda', filtros.coda)
      .set('codtipo', filtros.codtipo)
      .set('estado', filtros.estado)
      .set('pagina', pagina);
    return this.http.get<Pagina<TextoFila>>(this.urlApi, { params });
  }

  opciones(): Observable<OpcionesTexto> {
    return this.http.get<OpcionesTexto>(`${this.urlApi}/opciones`);
  }

  obtener(codt: number): Observable<TextoDetalle> {
    return this.http.get<TextoDetalle>(`${this.urlApi}/${codt}`);
  }

  crear(datos: TextoRequest, documento: File | null): Observable<TextoDetalle> {
    return this.http.post<TextoDetalle>(this.urlApi, this.armarFormulario(datos, documento));
  }

  actualizar(codt: number, datos: TextoRequest, documento: File | null): Observable<TextoDetalle> {
    return this.http.put<TextoDetalle>(`${this.urlApi}/${codt}`, this.armarFormulario(datos, documento));
  }

  eliminar(codt: number): Observable<TextoDetalle> {
    return this.http.delete<TextoDetalle>(`${this.urlApi}/${codt}`);
  }

  habilitar(codt: number): Observable<TextoDetalle> {
    return this.http.put<TextoDetalle>(`${this.urlApi}/${codt}/habilitar`, {});
  }

  // El documento digital se abre desde el backend: GET /documentos/{nombre}
  urlDocumento(nombre: string): string {
    return `${this.baseUrl}/documentos/${nombre}`;
  }

  private armarFormulario(datos: TextoRequest, documento: File | null): FormData {
    const formulario = new FormData();
    formulario.append('datos', new Blob([JSON.stringify(datos)], { type: 'application/json' }));
    if (documento) {
      formulario.append('documento', documento);
    }
    return formulario;
  }
}
