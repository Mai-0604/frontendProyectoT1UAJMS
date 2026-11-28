// Filtro [Activos / Bajas / Todos] de las pantallas de gestión
export type FiltroEstado = 1 | 0 | -1;

// Una página de resultados (PaginaDTO del backend) para el paginador << 1 2 3 >>
export interface Pagina<T> {
  contenido: T[];
  pagina: number;        // página actual (empieza en 0)
  totalPaginas: number;
  totalElementos: number;
}
