// Fecha de hoy en formato AAAA-MM-DD (el que usan <input type="date"> y el backend)
export function hoyISO(): string {
  const hoy = new Date();
  const mes = String(hoy.getMonth() + 1).padStart(2, '0');
  const dia = String(hoy.getDate()).padStart(2, '0');
  return `${hoy.getFullYear()}-${mes}-${dia}`;
}

// AAAA-MM-DD -> DD/MM/AAAA para mostrar en las tablas
export function fechaCorta(fecha: string | null | undefined): string {
  if (!fecha) {
    return '';
  }
  const [anio, mes, dia] = fecha.split('-');
  return `${dia}/${mes}/${anio}`;
}
