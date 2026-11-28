export interface PersonasModel {
  codper: number;
  nombre: string;
  ap: string;
  am: string;
  genero: string;
  estado: number;
  tipoper: string;
  foto?: string;
}

export interface UsuariosModel {
  login: string;
  estado: number;
  codper?: PersonasModel;
}

export interface AuthRequest {
  login: string;
  passwd: string;
}

export interface LoginResponse {
  fecha: string;          // fecha del login (yyyy-MM-dd)
  cedula: string | null;  // CI de la tabla DATOS
  user: string;           // nombre y apellidos
  token: string;          // JWT
  username: string;       // login
}

// Respuesta de GET /usuarios/mi-perfil (PerfilDTO del backend)
export interface PerfilDto {
  login: string;
  nombre: string;
  ap: string | null;
  am: string | null;
  foto: string | null;
}

export interface RoleDto {
  codr: number;
  nombre: string;
}

export interface ProcesoDto {
  codp: number;
  nombre: string;
  enlace: string;
}

export interface MenuDto {
  codm: number;
  nombre: string;
  procesos: ProcesoDto[];
}
