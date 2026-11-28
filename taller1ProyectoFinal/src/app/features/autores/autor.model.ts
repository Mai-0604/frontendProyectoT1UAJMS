// Autor (tabla AUTORES)
export interface Autor {
  coda: number;
  nombre: string;
  ap: string | null;
  am: string | null;
  genero: string | null; // F / M (opcional)
  estado: number;        // 1 = activo, 0 = dado de baja
}

export interface AutorRequest {
  nombre: string;
  ap: string | null;
  am: string | null;
  genero: string | null;
}

// "Pérez López Juan" (columna Apellidos y Nombres)
export function apellidosYNombresAutor(a: Pick<Autor, 'nombre' | 'ap' | 'am'>): string {
  return [a.ap, a.am, a.nombre].filter(parte => !!parte && parte.trim() !== '').join(' ');
}
