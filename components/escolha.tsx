"use client";

import { useRef } from "react";
import { cn } from "@/lib/utils";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

type Opcao = { value: string; label: string };

// Select do shadcn com a aparência do .input; envia `name` no form via input hidden do Base UI.
export function Escolha({ name, opcoes, defaultValue, required, className, enviarAoMudar }: {
  name: string;
  opcoes: Opcao[];
  defaultValue?: string;
  required?: boolean;
  className?: string;
  /** envia o form ao escolher (o Base UI não dispara o "change" nativo no form) */
  enviarAoMudar?: boolean;
}) {
  const gatilho = useRef<HTMLButtonElement>(null);
  // setTimeout: espera o input hidden receber o valor novo antes de enviar
  const enviar = () => setTimeout(() => gatilho.current?.closest("form")?.requestSubmit());
  return (
    <Select name={name} items={opcoes} defaultValue={defaultValue} required={required} onValueChange={enviarAoMudar ? enviar : undefined}>
      <SelectTrigger ref={gatilho} className={cn("input w-full border-neutral-300 bg-white text-left focus-visible:border-acento focus-visible:ring-4 focus-visible:ring-acento/15", className)}>
        <SelectValue placeholder={opcoes.find((o) => o.value === "")?.label} />
      </SelectTrigger>
      <SelectContent>
        {opcoes.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
      </SelectContent>
    </Select>
  );
}
