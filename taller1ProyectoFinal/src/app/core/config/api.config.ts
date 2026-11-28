import { environment } from '../../../environments/environment';

// Foto que se muestra cuando la persona no tiene foto
export const FOTO_POR_DEFECTO = 'img/usuario.svg';

// Las fotos se guardan como archivos en el backend; en la BD solo está el nombre
export function urlFoto(nombre: string | null | undefined): string {
  return nombre ? `${environment.enlace_backend}/fotos/${nombre}` : FOTO_POR_DEFECTO;
}
