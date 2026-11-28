export interface ResultadoBusqueda {
  codt: number;
  titulo: string;
  autores: string | null;
  editorial: string;
  fecha: string | null;   // fecha de publicación DD/MM/AAAA
  area: string;
  tipo: string | null;
  docum: string | null;   // documento digital (null = solo impreso, no se puede visualizar)
}

// Parámetros de búsqueda (todos opcionales; 0 = sin filtro)
export interface FiltrosBusqueda {
  titulo: string;
  autor: string;
  coda: number;
  code: number;
  codtipo: number;
}
