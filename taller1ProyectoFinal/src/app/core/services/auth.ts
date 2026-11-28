import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, map } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AuthRequest, LoginResponse, MenuDto, PerfilDto, RoleDto } from '../models/auth.models';

@Injectable({
  providedIn: 'root',
})
export class Auth {
  private baseUrl = environment.enlace_backend;
  private urlApi = `${this.baseUrl}/usuarios`;
  private urlRoles = `${this.baseUrl}/roles`;
  private tokenKey = "jwt_token";
  private userKey = "jwt_user";

  constructor (private http : HttpClient) {}

  login(credenciales : AuthRequest) : Observable<LoginResponse> {
    return this.http.post<LoginResponse>(`${this.urlApi}/login`, credenciales).pipe(map((response) => {
      localStorage.setItem(this.tokenKey, response.token);
      localStorage.setItem(this.userKey, JSON.stringify(response));
      return response;
    }));
  }

  getToken(): string | null {
    return localStorage.getItem(this.tokenKey);
  }

  // Datos del usuario conectado guardados en el login (fecha, cedula, user, username)
  getUsuario(): LoginResponse | null {
    const raw = localStorage.getItem(this.userKey);
    if (!raw) return null;
    try {
      return JSON.parse(raw) as LoginResponse;
    } catch {
      return null;
    }
  }

  isLoggedIn(): boolean {
    return !!this.getToken();
  }

  getPerfil(): Observable<PerfilDto> {
    return this.http.get<PerfilDto>(`${this.urlApi}/mi-perfil`);
  }

  subirMiFoto(archivo: File): Observable<PerfilDto> {
    const datos = new FormData();
    datos.append('foto', archivo);
    return this.http.post<PerfilDto>(`${this.urlApi}/mi-foto`, datos);
  }

  getMisRoles(): Observable<RoleDto[]> {
    return this.http.get<RoleDto[]>(`${this.urlApi}/mis-roles`);
  }

  getMenusDeMiRol(codr: number): Observable<MenuDto[]> {
    return this.http.get<MenuDto[]>(`${this.urlApi}/mis-roles/${codr}/menus`);
  }

  getMenusDeRol(codr: number): Observable<MenuDto[]> {
    return this.http.get<MenuDto[]>(`${this.urlRoles}/${codr}/menus`);
  }

  logout(): void {
    localStorage.removeItem(this.tokenKey);
    localStorage.removeItem(this.userKey);
  }
}
