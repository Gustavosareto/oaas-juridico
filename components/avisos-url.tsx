"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect } from "react";
import { toast } from "sonner";

/** Mostra como toast o `?ok=` / `?erro=` que as server actions mandam no redirect e limpa a URL (F5 não repete o aviso). */
export function AvisosUrl() {
  const params = useSearchParams();
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    const ok = params.get("ok");
    const erro = params.get("erro");
    if (!ok && !erro) return;
    // id = mensagem: o StrictMode roda o efeito duas vezes e o sonner junta toasts de mesmo id
    if (ok) toast.success(ok, { id: ok });
    if (erro) toast.error(erro, { id: erro });
    const resto = new URLSearchParams(params);
    resto.delete("ok");
    resto.delete("erro");
    router.replace(`${pathname}${resto.size ? `?${resto}` : ""}${window.location.hash}`, { scroll: false });
  }, [params, pathname, router]);

  return null;
}
