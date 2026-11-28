export function huellaFormulario(valor: unknown): string {
  return JSON.stringify(normalizar(valor));
}

function normalizar(valor: unknown): unknown {
  if (typeof valor === 'string') {
    const texto = valor.trim();
    return texto === '' ? null : texto;
  }
  if (Array.isArray(valor)) {
    return valor.map(normalizar).filter((item) => item !== null);
  }
  if (valor && typeof valor === 'object') {
    const resultado: Record<string, unknown> = {};
    for (const [clave, item] of Object.entries(valor)) {
      resultado[clave] = normalizar(item);
    }
    return resultado;
  }
  return valor ?? null;
}
