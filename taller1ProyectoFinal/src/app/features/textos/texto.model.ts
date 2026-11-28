import { FiltroEstado } from '../../core/models/pagina.model';
import { Opcion } from '../../core/models/opcion.model';

export interface TextoFila {
  codt: number;
  titulo: string;
  area: string;
  editorial: string;
  tipo: string | null;
  estado: number; // 1 = activo, 0 = dado de baja
}

// Tipo del texto (Radio Button): si sw = 1 se debe subir el documento digital
export interface TipoOpcion {
  codtipo: number;
  nombre: string;
  sw: number;
}

export interface OpcionesTexto {
  areas: Opcion[];
  editoriales: Opcion[];
  tipos: TipoOpcion[];
  autores: Opcion[];
}

export interface TextoDetalle {
  codt: number;
  titulo: string;
  resumen: string | null;
  isbn: string | null;
  edicion: number | null;
  fechapub: string | null; // AAAA-MM-DD
  coda: number;
  area: string;
  code: number;
  editorial: string;
  codtipo: number | null;
  tipo: string | null;
  sw: number;
  docum: string | null; // nombre del documento digital guardado en el backend
  estado: number;
  autores: Opcion[];
}

export interface TextoRequest {
  titulo: string;
  resumen: string | null;
  isbn: string | null;
  edicion: number | null;
  fechapub: string | null;
  coda: number;
  code: number;
  codtipo: number;
  autores: number[];
}

export interface FiltrosTexto {
  filtro: string;
  code: number;
  coda: number;
  codtipo: number;
  estado: FiltroEstado;
}
