// Ejemplar (tabla EJEMPLARES)
export interface Ejemplar {
  codinv: number;        // Nro. de inventario
  disponible: number;    // 1 = libre, 0 = ocupado (prestado)
  estado: number;        // 1 = activo, 0 = dado de baja
  codt: number;
  perResp: string;       // login de quien lo registró
  perAnula: string | null;
}
