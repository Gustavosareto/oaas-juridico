import { headers } from "next/headers";
import type { createClient } from "@/lib/supabase/server";

/** Conta uma tentativa em cada chave ("prefixo:valor"); false se alguma passou do limite. Regras em public.consumir_limite. */
export async function dentroDoLimite(supabase: Awaited<ReturnType<typeof createClient>>, ...chaves: string[]) {
  for (const chave of chaves) {
    const { data, error } = await supabase.rpc("consumir_limite", { p_chave: chave.slice(0, 200) });
    if (error) throw new Error(`Falha no rate limit: ${error.message}`); // falha fechada: sem limite, não segue
    if (!data) return false;
  }
  return true;
}

/** IP do cliente: na Vercel o primeiro x-forwarded-for é definido pela própria plataforma. */
export async function ipDoCliente() {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "desconhecido";
}
