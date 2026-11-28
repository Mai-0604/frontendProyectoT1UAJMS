import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Pagina } from '../../core/models/pagina.model';
import { Asignable, FiltroAsignacion, UsuarioFila } from './asignacion.model';

@Injectable({
  providedIn: 'root',
})
export class AsignacionService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = environment.enlace_backend;
  private readonly urlApi = `${this.baseUrl}/asignaciones`;


  menus(filtro: string, pagina: number): Observable<Pagina<Asignable>> {
    return this.http.get<Pagina<Asignable>>(`${this.urlApi}/menus`, { params: this.lista(filtro, pagina) });
  }

  procesosDeMenu(codm: number, filtro: string, asignacion: FiltroAsignacion, pagina: number): Observable<Pagina<Asignable>> {
    return this.http.get<Pagina<Asignable>>(`${this.urlApi}/menus/${codm}/procesos`,
      { params: this.lista(filtro, pagina).set('asignacion', asignacion) });
  }

  asignarProceso(codm: number, codp: number): Observable<void> {
    return this.http.put<void>(`${this.urlApi}/menus/${codm}/procesos/${codp}`, {});
  }

  quitarProceso(codm: number, codp: number): Observable<void> {
    return this.http.delete<void>(`${this.urlApi}/menus/${codm}/procesos/${codp}`);
  }


  roles(filtro: string, pagina: number): Observable<Pagina<Asignable>> {
    return this.http.get<Pagina<Asignable>>(`${this.urlApi}/roles`, { params: this.lista(filtro, pagina) });
  }

  menusDeRol(codr: number, filtro: string, asignacion: FiltroAsignacion, pagina: number): Observable<Pagina<Asignable>> {
    return this.http.get<Pagina<Asignable>>(`${this.urlApi}/roles/${codr}/menus`,
      { params: this.lista(filtro, pagina).set('asignacion', asignacion) });
  }

  asignarMenu(codr: number, codm: number): Observable<void> {
    return this.http.put<void>(`${this.urlApi}/roles/${codr}/menus/${codm}`, {});
  }

  quitarMenu(codr: number, codm: number): Observable<void> {
    return this.http.delete<void>(`${this.urlApi}/roles/${codr}/menus/${codm}`);
  }


  usuarios(filtro: string, pagina: number): Observable<Pagina<UsuarioFila>> {
    return this.http.get<Pagina<UsuarioFila>>(`${this.urlApi}/usuarios`, { params: this.lista(filtro, pagina) });
  }

  rolesDeUsuario(login: string, filtro: string, asignacion: FiltroAsignacion, pagina: number): Observable<Pagina<Asignable>> {
    return this.http.get<Pagina<Asignable>>(`${this.urlApi}/usuarios/${encodeURIComponent(login)}/roles`,
      { params: this.lista(filtro, pagina).set('asignacion', asignacion) });
  }

  asignarRol(login: string, codr: number): Observable<void> {
    return this.http.put<void>(`${this.urlApi}/usuarios/${encodeURIComponent(login)}/roles/${codr}`, {});
  }

  quitarRol(login: string, codr: number): Observable<void> {
    return this.http.delete<void>(`${this.urlApi}/usuarios/${encodeURIComponent(login)}/roles/${codr}`);
  }

  private lista(filtro: string, pagina: number): HttpParams {
    return new HttpParams().set('filtro', filtro).set('pagina', pagina);
  }
}
