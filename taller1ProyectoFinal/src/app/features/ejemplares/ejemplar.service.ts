import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { FiltroEstado, Pagina } from '../../core/models/pagina.model';
import { Ejemplar } from './ejemplar.model';

@Injectable({
  providedIn: 'root',
})
export class EjemplarService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = environment.enlace_backend;
  private readonly urlApi = `${this.baseUrl}/ejemplares`;

  listar(codt: number, estado: FiltroEstado, pagina: number): Observable<Pagina<Ejemplar>> {
    const params = new HttpParams().set('codt', codt).set('estado', estado).set('pagina', pagina);
    return this.http.get<Pagina<Ejemplar>>(this.urlApi, { params });
  }

  crear(codt: number, codinv: number): Observable<Ejemplar> {
    return this.http.post<Ejemplar>(this.urlApi, { codt, codinv });
  }

  modificar(codinv: number, codinvNuevo: number): Observable<Ejemplar> {
    return this.http.put<Ejemplar>(`${this.urlApi}/${codinv}`, { codinvNuevo });
  }

  eliminar(codinv: number): Observable<Ejemplar> {
    return this.http.delete<Ejemplar>(`${this.urlApi}/${codinv}`);
  }

  habilitar(codinv: number): Observable<Ejemplar> {
    return this.http.put<Ejemplar>(`${this.urlApi}/${codinv}/habilitar`, {});
  }
}
