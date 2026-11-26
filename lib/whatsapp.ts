import { enviarWhatsApp, type ZApi } from "@/supabase/functions/_shared/whatsapp";

export { formatarTelefone, mensagemAlerta, normalizarTelefone } from "@/supabase/functions/_shared/whatsapp";

export function enviar(telefone: string, mensagem: string) {
  const cfg: ZApi = {
    instancia: process.env.ZAPI_INSTANCIA ?? "",
    token: process.env.ZAPI_TOKEN ?? "",
    clientToken: process.env.ZAPI_CLIENT_TOKEN ?? "",
  };
  if (!cfg.instancia || !cfg.token) throw new Error("Z-API não configurada");
  return enviarWhatsApp(cfg, telefone, mensagem);
}
