// Validación de la foto en el front (el backend vuelve a validar lo mismo)
const TIPOS_PERMITIDOS = ['image/jpeg', 'image/png'];
const TAMANIO_MAXIMO = 2 * 1024 * 1024; // 2 MB

// Devuelve el mensaje de error, o null si la foto es válida
export function validarFoto(archivo: File): string | null {
  if (!TIPOS_PERMITIDOS.includes(archivo.type)) {
    return 'La foto debe ser JPG o PNG.';
  }
  if (archivo.size > TAMANIO_MAXIMO) {
    return 'La foto no debe superar los 2 MB.';
  }
  return null;
}
