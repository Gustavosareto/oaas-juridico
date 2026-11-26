"use client";

import { useRef, useState } from "react";
import { ICONES, Icone } from "./(app)/ui";

const PASSOS = [
  {
    aba: "Cadastre",
    titulo: "Cole os números ou importe uma planilha",
    texto: "Até 200 processos por envio. Conferimos o dígito verificador de cada número CNJ e identificamos o tribunal pelo próprio número. Você revisa tudo antes de salvar.",
    itens: ["Validação do número CNJ", "Tribunal identificado sozinho", "Histórico importado sem disparar alertas"],
  },
  {
    aba: "Checamos",
    titulo: "Todo dia, direto na fonte oficial",
    texto: "Consultamos o DataJud, a base pública do CNJ, em rodadas das 6h ao meio-dia. Se o tribunal estiver instável, tentamos de novo na rodada seguinte.",
    itens: ["Fonte oficial do CNJ", "Checagem diária automática", "Nenhuma movimentação repetida"],
  },
  {
    aba: "Avisamos",
    titulo: "A novidade chega explicada no WhatsApp",
    texto: "A IA explica cada movimentação em linguagem simples e o alerta vai para o WhatsApp do advogado responsável pelo processo. Se o envio falhar, tentamos de novo.",
    itens: ["Resumo em linguagem simples", "Alerta para o responsável", "Até 3 tentativas de envio"],
  },
];

export function ComoFunciona() {
  const [ativo, setAtivo] = useState(0);
  const abas = useRef<(HTMLButtonElement | null)[]>([]);

  function teclado(e: React.KeyboardEvent) {
    const passo = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (!passo) return;
    const i = (ativo + passo + PASSOS.length) % PASSOS.length;
    setAtivo(i);
    abas.current[i]?.focus();
  }

  // recorte da cópia escura: mostra só a célula ativa (3 colunas iguais, 4px de respiro)
  const recorte = `inset(4px calc(4px + ${2 - ativo} * (100% - 8px) / 3) 4px calc(4px + ${ativo} * (100% - 8px) / 3) round 7px)`;

  return (
    <div className="flex flex-col gap-6">
      <div className="relative mx-auto w-full max-w-md">
        <div role="tablist" aria-label="Como funciona" onKeyDown={teclado} className="grid grid-cols-3 rounded-[11px] bg-neutral-200/60 p-1">
          {PASSOS.map((p, i) => (
            <button key={p.aba} ref={(el) => { abas.current[i] = el; }} role="tab" id={`aba-${i}`} aria-controls={`passo-${i}`}
              aria-selected={ativo === i} tabIndex={ativo === i ? 0 : -1} onClick={() => setAtivo(i)}
              className="flex min-h-10 cursor-pointer items-center justify-center gap-2 rounded-[7px] text-sm font-medium text-suave transition-colors duration-150 hover:text-tinta">
              <span className="tabular-nums text-xs opacity-60">{i + 1}</span>{p.aba}
            </button>
          ))}
        </div>
        {/* cópia "ativa" por cima: a cor troca de uma vez, sem duas transições de cor desencontradas */}
        <div aria-hidden="true" style={{ clipPath: recorte }}
          className="pointer-events-none absolute inset-0 grid grid-cols-3 rounded-[11px] bg-preto p-1 transition-[clip-path] duration-300 ease-(--ease-in-out) motion-reduce:transition-none">
          {PASSOS.map((p, i) => (
            <span key={p.aba} className="flex items-center justify-center gap-2 text-sm font-medium text-white">
              <span className="tabular-nums text-xs opacity-60">{i + 1}</span>{p.aba}
            </span>
          ))}
        </div>
      </div>

      {/* grid-cols-1 = minmax(0,1fr): sem isso os números em nowrap esticam a coluna além da tela no celular */}
      <div className="card grid grid-cols-1 overflow-hidden">
        {PASSOS.map((p, i) => (
          <div key={p.aba} id={`passo-${i}`} role="tabpanel" aria-labelledby={`aba-${i}`} inert={ativo !== i} data-ativo={ativo === i}
            className="group col-start-1 row-start-1 grid grid-cols-1 gap-8 p-6 transition-[opacity,filter,transform] duration-300 ease-(--ease-out) data-[ativo=false]:pointer-events-none data-[ativo=false]:translate-y-1 data-[ativo=false]:opacity-0 data-[ativo=false]:blur-[2px] motion-reduce:data-[ativo=false]:translate-y-0 motion-reduce:data-[ativo=false]:blur-none sm:p-8 md:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] md:items-center md:gap-12">
            <div className="flex flex-col gap-4">
              <h3 className="text-xl font-semibold tracking-tight text-balance">{p.titulo}</h3>
              <p className="text-[15px] leading-relaxed text-suave">{p.texto}</p>
              <ul className="flex flex-col gap-2 pt-1">
                {p.itens.map((t) => (
                  <li key={t} className="flex items-center gap-2.5 text-sm">
                    <span className="grid size-5 place-items-center rounded-full bg-acento/10 text-acento"><Icone d={ICONES.ok} tamanho={12} /></span>{t}
                  </li>
                ))}
              </ul>
            </div>
            <div aria-hidden="true" className="rounded-xl bg-fundo p-4 ring-1 ring-inset ring-borda sm:p-5">
              {i === 0 && <Cadastro />}
              {i === 1 && <Checagem />}
              {i === 2 && <Aviso />}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

const NUMEROS = [
  ["1002345-39.2025.8.26.0100", "TJSP"],
  ["0010482-65.2025.5.02.0061", "TRT2"],
  ["5004127-64.2024.4.03.6100", "TRF3"],
];

function Cadastro() {
  return (
    <div className="flex flex-col gap-2">
      <span className="text-xs font-medium text-suave">3 válidos · 1 para revisar</span>
      {NUMEROS.map(([n, t]) => (
        <div key={n} className="flex items-center gap-3 rounded-lg bg-white px-3 py-2.5 text-[13px] shadow-[0_1px_2px_rgb(0_0_0/0.05)] ring-1 ring-borda">
          <Icone d={ICONES.ok} tamanho={14} className="shrink-0 text-green-600" />
          <span className="min-w-0 flex-1 truncate font-mono text-[12px]">{n}</span>
          <span className="pill pill-neutro">{t}</span>
        </div>
      ))}
      <div className="flex items-center gap-3 rounded-lg bg-white px-3 py-2.5 text-[13px] ring-1 ring-red-200">
        <span className="grid size-3.5 shrink-0 place-items-center rounded-full bg-red-600 text-[9px] font-bold text-white">!</span>
        <span className="min-w-0 flex-1 truncate font-mono text-[12px] text-neutral-500">0010482-66.2025.5.02.0061</span>
        <span className="pill pill-falhou">Dígito não confere</span>
      </div>
    </div>
  );
}

const RODADAS = [
  ["06:00", "TJSP", "84 processos"],
  ["06:10", "TRT2", "31 processos"],
  ["06:20", "TRF3", "13 processos"],
];

function Checagem() {
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between text-xs">
        <span className="font-medium">DataJud · CNJ</span>
        <span className="text-suave">128 de 128</span>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-neutral-200">
        {/* barra que enche quando o passo abre: mostra a checagem acontecendo */}
        <div className="h-full origin-left scale-x-[0.08] rounded-full bg-acento transition-transform duration-[1400ms] ease-(--ease-out) group-data-[ativo=true]:scale-x-100 motion-reduce:transition-none" />
      </div>
      <ul className="flex flex-col divide-y divide-borda rounded-lg bg-white text-[13px] ring-1 ring-borda">
        {RODADAS.map(([h, t, q]) => (
          <li key={h} className="flex items-center gap-3 px-3 py-2.5">
            <span className="font-mono text-[12px] text-suave">{h}</span>
            <span className="font-medium">{t}</span>
            <span className="flex-1 text-suave">{q}</span>
            <Icone d={ICONES.ok} tamanho={14} className="text-green-600" />
          </li>
        ))}
      </ul>
      <span className="pill pill-acento self-start">3 movimentações novas</span>
    </div>
  );
}

function Aviso() {
  return (
    <div className="rounded-2xl bg-white p-4 shadow-[0_12px_32px_-16px_rgb(0_0_0/0.2)] ring-1 ring-borda">
      <div className="flex items-center gap-2 text-xs text-suave">
        <span className="grid size-6 place-items-center rounded-full bg-green-500 text-white"><Icone d={ICONES.whatsapp} tamanho={13} /></span>
        <span className="font-medium text-tinta">Andamento</span> · 06:12
      </div>
      <div className="mt-3 rounded-xl rounded-tl-sm bg-green-50 px-3.5 py-3 text-sm leading-relaxed">
        <span className="font-semibold">Nova movimentação</span>
        <span className="block font-mono text-[12px] text-neutral-600">1002345-39.2025.8.26.0100 · TJSP</span>
        <p className="mt-2 text-neutral-700">
          <span className="font-medium text-tinta">Sentença publicada.</span> O juiz decidiu o processo nesta instância. Confira o teor no tribunal e fique atento ao prazo de recurso.
        </p>
      </div>
    </div>
  );
}
