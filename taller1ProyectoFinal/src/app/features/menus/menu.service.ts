import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { FiltroEstado, Pagina } from '../../core/models/pagina.model';
import { Menu } from './menu.model';

@Injectable({
  providedIn: 'root',
})
export class MenuService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = environment.enlace_backend;
  private readonly urlApi = `${this.baseUrl}/menus`;

  listar(filtro: string, estado: FiltroEstado, pagina: number): Observable<Pagina<Menu>> {
    const params = new HttpParams().set('filtro', filtro).set('estado', estado).set('pagina', pagina);
    return this.http.get<Pagina<Menu>>(this.urlApi, { params });
  }

  crear(nombre: string): Observable<Menu> {
    return this.http.post<Menu>(this.urlApi, { nombre });
  }

  actualizar(codm: number, nombre: string): Observable<Menu> {
    return this.http.put<Menu>(`${this.urlApi}/${codm}`, { nombre });
  }

  eliminar(codm: number): Observable<Menu> {
    return this.http.delete<Menu>(`${this.urlApi}/${codm}`);
  }

  habilitar(codm: number): Observable<Menu> {
    return this.http.put<Menu>(`${this.urlApi}/${codm}/habilitar`, {});
  }
}
