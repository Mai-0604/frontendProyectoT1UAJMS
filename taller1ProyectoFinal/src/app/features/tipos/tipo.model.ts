// Tipo de material (tabla TIPOS)
export interface Tipo {
  codtipo: number;
  nombre: string;
  estado: number; // 1 = activo, 0 = dado de baja
  sw: number;     // 1 = "Con Documento" (requiere subir documento digital), 0 = por defecto
}
