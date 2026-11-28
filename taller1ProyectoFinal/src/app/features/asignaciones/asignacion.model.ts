export interface Asignable {
  codigo: number;
  nombre: string;
  asignado: boolean;
}

export interface UsuarioFila {
  login: string;
  nombre: string;
}

// Filtro de la lista derecha: T = Todos, S = SI asignados, N = NO asignados
export type FiltroAsignacion = 'T' | 'S' | 'N';
