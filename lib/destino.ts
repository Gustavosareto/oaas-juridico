/** Caminho interno para redirecionar depois do login; qualquer coisa que saia da origem (//x, /\x, https://x) vira /dashboard. */
export function destinoSeguro(next: string | null, origin: string): URL {
  try {
    const url = new URL(next ?? "/dashboard", origin);
    if (url.origin === origin) return url;
  } catch {}
  return new URL("/dashboard", origin);
}
