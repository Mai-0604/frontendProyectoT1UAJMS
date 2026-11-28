export interface PrestamoFila {
  codp: number;
  fecha: string;
  estudiante: string;
  ci: number;
  fini: string;
  ffin: string;
  tipopres: number;   // 1 = Domicilio, 2 = Sala
  estado: number;     // 1 = activo, 0 = anulado
  pendientes: number; // ejemplares que todavía no se devolvieron
}

export interface DetalleEjemplar {
  codinv: number;
  titulo: string;
  estado: number; // 1 = prestado, 0 = devuelto
}

// Préstamo completo: detalle y comprobante (V)
export interface PrestamoDetalle {
  codp: number;
  fecha: string;
  fini: string;
  ffin: string;
  tipopres: number;
  estado: number;
  ci: number;
  estudiante: string;
  login: string; // bibliotecario que lo registró
  ejemplares: DetalleEjemplar[];
}

export interface PrestamoRequest {
  fecha: string;
  fini: string;
  ffin: string;
  tipopres: number;
  ci: number;
  ejemplares: number[];
}

export interface DevolucionFila {
  codd: number;
  fecha: string;
  estudiante: string;
  codp: number;
  estado: number; // 1 = activa, 0 = anulada
}

export interface DevolucionDetalle {
  codd: number;
  fecha: string;
  codp: number;
  estado: number;
  login: string;
  ejemplares: DetalleEjemplar[];
}

export interface FiltrosFecha {
  desde: string;
  hasta: string;
  estudiante: string;
}

// Mis Préstamos: datos básicos del libro de un ejemplar prestado
export interface Libro {
  codinv: number;
  codt: number;
  titulo: string;
  autores: string | null;
  editorial: string;
  fecha: string | null; // DD/MM/AAAA
  area: string;
  tipo: string | null;
  isbn: string | null;
  edicion: number | null;
}

export function textoTipoPrestamo(tipopres: number): string {
  return tipopres === 2 ? 'Sala' : 'Domicilio';
}
