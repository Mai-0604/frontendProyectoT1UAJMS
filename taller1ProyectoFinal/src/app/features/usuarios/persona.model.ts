export interface Persona {
  codper: number;
  ci: number | null;          // cédula (tabla DATOS)
  nombre: string;
  ap: string | null;
  am: string | null;
  genero: string;             // F / M
  tipoper: string;            // A = administrativo, P = público
  estado: number;             // 1 = activo, 0 = dado de baja
  foto: string | null;        // nombre del archivo guardado en el backend
  login: string | null;       // usuario, si tiene datos de acceso
  tieneAcceso: boolean;       // columna K
  telefonos: string[];
}

export interface PersonaRequest {
  ci: number | null;
  nombre: string;
  ap: string | null;
  am: string | null;
  genero: string;
  tipoper: string;
  telefonos: string[];
}

export interface AccesoRequest {
  login?: string;
  passwd: string;
  repetirPasswd: string;
}

export type EstadoFiltro = 1 | 0 | -1;   // Activos | Bajas | Todos
export type TipoFiltro = 'T' | 'A' | 'P'; // Todos | Administrativos | Público

// "Pérez López Ana" (columna Apellidos y Nombres)
export function apellidosYNombres(p: Pick<Persona, 'nombre' | 'ap' | 'am'>): string {
  return [p.ap, p.am, p.nombre].filter(parte => !!parte && parte.trim() !== '').join(' ');
}

export function nombreCompleto(p: Pick<Persona, 'nombre' | 'ap' | 'am'>): string {
  return [p.nombre, p.ap, p.am].filter(parte => !!parte && parte.trim() !== '').join(' ');
}
