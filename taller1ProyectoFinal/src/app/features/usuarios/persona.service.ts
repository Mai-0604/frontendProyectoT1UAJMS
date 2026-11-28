import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Pagina } from '../../core/models/pagina.model';
import { AccesoRequest, EstadoFiltro, Persona, PersonaRequest, TipoFiltro } from './persona.model';

@Injectable({
  providedIn: 'root',
})
export class PersonaService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = environment.enlace_backend;
  private readonly urlApi = `${this.baseUrl}/personas`;

  listar(filtro: string, estado: EstadoFiltro, tipo: TipoFiltro, pagina: number): Observable<Pagina<Persona>> {
    const params = new HttpParams()
      .set('filtro', filtro)
      .set('estado', estado)
      .set('tipo', tipo)
      .set('pagina', pagina);
    return this.http.get<Pagina<Persona>>(this.urlApi, { params });
  }

  obtener(codper: number): Observable<Persona> {
    return this.http.get<Persona>(`${this.urlApi}/${codper}`);
  }

  crear(datos: PersonaRequest): Observable<Persona> {
    return this.http.post<Persona>(this.urlApi, datos);
  }

  actualizar(codper: number, datos: PersonaRequest): Observable<Persona> {
    return this.http.put<Persona>(`${this.urlApi}/${codper}`, datos);
  }

  eliminar(codper: number): Observable<Persona> {
    return this.http.delete<Persona>(`${this.urlApi}/${codper}`);
  }

  habilitar(codper: number): Observable<Persona> {
    return this.http.put<Persona>(`${this.urlApi}/${codper}/habilitar`, {});
  }

  // Envía el ARCHIVO de la foto al backend (se guarda en una carpeta, no en la BD)
  subirFoto(codper: number, archivo: File): Observable<Persona> {
    const datos = new FormData();
    datos.append('foto', archivo);
    return this.http.post<Persona>(`${this.urlApi}/${codper}/foto`, datos);
  }

  asignarAcceso(codper: number, datos: AccesoRequest): Observable<unknown> {
    return this.http.post(`${this.urlApi}/${codper}/acceso`, datos);
  }

  modificarAcceso(codper: number, datos: AccesoRequest): Observable<unknown> {
    return this.http.put(`${this.urlApi}/${codper}/acceso`, datos);
  }
}
