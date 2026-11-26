import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { ICONES, Icone, PillAlerta, iniciais } from "./(app)/ui";
import { ComoFunciona } from "./como-funciona";

export const metadata: Metadata = {
  title: "Andamento · Seus processos no WhatsApp",
  description: "Checamos seus processos todos os dias no DataJud (CNJ) e avisamos no WhatsApp quando algo muda, com um resumo em linguagem simples.",
};

const atraso = (ms: number) => ({ "--atraso": `${ms}ms` }) as React.CSSProperties;

function Marca() {
  return (
    <span className="flex items-center gap-2 font-semibold tracking-tight">
      <span aria-hidden="true" className="grid size-7 place-items-center rounded-md bg-preto text-[11px] text-white">A</span>
      Andamento
    </span>
  );
}

const NOVIDADES = [
  ["1002345-39.2025.8.26.0100", "TJSP", "Sentença publicada", "06:12"],
  ["0010482-65.2025.5.02.0061", "TRT2", "Audiência designada", "06:14"],
  ["5004127-64.2024.4.03.6100", "TRF3", "Conclusos para decisão", "06:21"],
];

const DUVIDAS = [
  ["De onde vêm as informações?", "Do DataJud, a base pública mantida pelo CNJ com os dados enviados pelos próprios tribunais. Não dependemos de robôs lendo diários oficiais."],
  ["A IA lê o conteúdo das decisões?", "Não. O DataJud informa o tipo de movimentação, não o texto do ato. O resumo explica o que aquela movimentação significa e o que costuma vir depois; o teor você confere no tribunal."],
  ["Com que frequência os processos são checados?", "Uma vez por dia, em rodadas das 6h ao meio-dia. As novidades aparecem no painel e chegam no WhatsApp assim que encontradas."],
  ["Quem pode usar?", "Advogados e escritórios inscritos na OAB. No cadastro você informa o escritório, a sua OAB e o WhatsApp que vai receber os alertas."],
  ["Preciso instalar alguma coisa?", "Não. O painel funciona no navegador e os alertas chegam no WhatsApp que você já usa."],
  ["Outros escritórios veem os meus processos?", "Não. Cada escritório acessa apenas os próprios processos, equipe e alertas."],
];

export default async function Inicio() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (data?.claims) redirect("/dashboard");

  return (
    <div className="min-h-dvh bg-fundo">
      <header className="sticky top-0 z-20 border-b border-borda/70 bg-fundo/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <Link href="/" className="rounded-md"><Marca /></Link>
          <nav aria-label="Seções" className="hidden items-center gap-1 text-sm text-suave md:flex">
            {[["#como-funciona", "Como funciona"], ["#recursos", "Recursos"], ["#duvidas", "Dúvidas"]].map(([h, r]) => (
              <a key={h} href={h} className="rounded-md px-3 py-2 transition-colors duration-150 hover:text-tinta">{r}</a>
            ))}
          </nav>
          <div className="flex items-center gap-1.5">
            <Link href="/login" className="btn btn-fantasma">Entrar</Link>
            <Link href="/cadastro" className="btn btn-pri">Criar conta</Link>
          </div>
        </div>
      </header>

      <main>
        {/* Hero */}
        <section className="mx-auto grid max-w-6xl items-center gap-14 px-4 pb-20 pt-14 sm:px-6 sm:pt-20 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:gap-16 lg:pb-28">
          <div className="flex flex-col items-start gap-6">
            <span className="pill pill-acento entrar">Fonte oficial: DataJud · CNJ</span>
            <h1 className="entrar text-[clamp(34px,4.6vw,54px)] font-semibold leading-[1.05] tracking-[-0.03em] text-balance" style={atraso(60)}>
              Cada movimentação dos seus processos, explicada no seu WhatsApp.
            </h1>
            <p className="entrar max-w-[52ch] text-[17px] leading-relaxed text-suave" style={atraso(110)}>
              O Andamento checa seus processos todos os dias na base oficial do CNJ e avisa quando algo muda, com um resumo em linguagem simples. Sem abrir site de tribunal, sem planilha de acompanhamento.
            </p>
            <div className="entrar flex flex-wrap items-center gap-2.5" style={atraso(150)}>
              <Link href="/cadastro" className="btn btn-pri min-h-11 px-5 sm:min-h-11">
                Criar conta <Icone d={ICONES.seta} tamanho={15} />
              </Link>
              <a href="#como-funciona" className="btn btn-sec min-h-11 px-5 sm:min-h-11">Ver como funciona</a>
            </div>
            <p className="entrar text-xs text-suave" style={atraso(180)}>Exclusivo para advogados e escritórios inscritos na OAB.</p>
          </div>

          {/* prévia do produto: o painel e o alerta que chega */}
          <div aria-hidden="true" className="relative flex flex-col">
            <div className="card entrar overflow-hidden shadow-[0_24px_60px_-28px_rgb(0_0_0/0.25)]" style={atraso(200)}>
              <div className="flex items-center justify-between border-b border-borda px-5 py-3.5">
                <span className="subtitulo">Novidades nos processos</span>
                <span className="text-xs text-suave">hoje</span>
              </div>
              {/* pb-8: espaço livre para o balão do WhatsApp sobrepor sem cobrir texto */}
              <ul className="pb-8">
                {NOVIDADES.map(([n, t, m, h]) => (
                  <li key={n} className="flex items-start gap-3 border-b border-neutral-100 px-5 py-3.5 last:border-0">
                    <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-acento" />
                    <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                      <span className="text-sm font-medium">{m}</span>
                      <span className="truncate font-mono text-[12px] text-suave">{n} · {t}</span>
                    </div>
                    <span className="font-mono text-[12px] text-suave">{h}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="entrar relative -mt-6 ml-4 rounded-2xl border border-borda bg-white p-4 shadow-[0_20px_44px_-18px_rgb(0_0_0/0.28)] sm:ml-16 sm:mr-6 lg:-ml-8 lg:mr-14" style={atraso(520)}>
              <div className="flex items-center gap-2 text-xs text-suave">
                <span className="grid size-6 place-items-center rounded-full bg-green-500 text-white"><Icone d={ICONES.whatsapp} tamanho={13} /></span>
                <span className="font-medium text-tinta">Andamento</span> · agora
              </div>
              <div className="mt-3 rounded-xl rounded-tl-sm bg-green-50 px-3.5 py-3 text-sm leading-relaxed">
                <span className="font-semibold">Sentença publicada</span> · <span className="font-mono text-[12px]">1002345-39.2025.8.26.0100</span>
                <p className="mt-1 text-neutral-700">O juiz decidiu o processo nesta instância. Confira o teor no tribunal e fique atento ao prazo de recurso.</p>
              </div>
            </div>
            <div className="entrar mt-3 flex items-center gap-3 self-start rounded-xl border border-borda bg-white px-4 py-3 text-[13px] shadow-[0_8px_24px_-12px_rgb(0_0_0/0.12)] sm:ml-16 lg:ml-0" style={atraso(640)}>
              <span className="relative flex size-2"><span className="absolute inset-0 animate-ping rounded-full bg-green-500/60 [animation-duration:2s] motion-reduce:hidden" /><span className="relative size-2 rounded-full bg-green-500" /></span>
              Checagem diária concluída · 128 processos · 3 novidades
            </div>
          </div>
        </section>

        {/* Como funciona */}
        <section id="como-funciona" className="scroll-mt-16 border-y border-borda bg-white py-20 sm:py-24">
          <div className="mx-auto flex max-w-5xl flex-col gap-10 px-4 sm:px-6">
            <div className="revelar mx-auto flex max-w-2xl flex-col gap-3 text-center">
              <h2 className="text-[clamp(26px,3.4vw,36px)] font-semibold tracking-tight text-balance">Três passos, e o resto é com a gente</h2>
              <p className="text-[15px] leading-relaxed text-suave">Você cadastra uma vez. Daí em diante, o Andamento vigia cada processo e só chama sua atenção quando algo muda.</p>
            </div>
            <div className="revelar"><ComoFunciona /></div>
          </div>
        </section>

        {/* Recursos */}
        <section id="recursos" className="mx-auto flex max-w-6xl scroll-mt-16 flex-col gap-10 px-4 py-20 sm:px-6 sm:py-24">
          <div className="revelar flex max-w-xl flex-col gap-3">
            <h2 className="text-[clamp(26px,3.4vw,36px)] font-semibold tracking-tight text-balance">Tudo o que o escritório precisa para não perder nada</h2>
            <p className="text-[15px] leading-relaxed text-suave">Um painel para a equipe inteira, com histórico de cada aviso e consulta de leis com fonte.</p>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            <article className="card revelar flex flex-col gap-5 p-6">
              <div className="flex flex-col gap-1.5">
                <h3 className="subtitulo text-base">Painel de novidades</h3>
                <p className="text-sm leading-relaxed text-suave">Todas as movimentações novas num lugar só, com o resumo da IA ao lado de cada uma.</p>
              </div>
              <div aria-hidden="true" className="mt-auto grid grid-cols-3 gap-2">
                {[["128", "processos"], ["3", "novidades hoje"], ["14", "na semana"]].map(([v, r]) => (
                  <div key={r} className="rounded-lg bg-fundo px-3 py-3 ring-1 ring-inset ring-borda">
                    <span className="block text-xl font-semibold tabular-nums tracking-tight">{v}</span>
                    <span className="text-xs text-suave">{r}</span>
                  </div>
                ))}
              </div>
            </article>

            <article className="card revelar flex flex-col gap-5 p-6">
              <div className="flex flex-col gap-1.5">
                <h3 className="subtitulo text-base">Histórico de alertas</h3>
                <p className="text-sm leading-relaxed text-suave">Veja o que foi enviado, para quem e quando. Se um envio falhar, você reenvia com um clique.</p>
              </div>
              <ul aria-hidden="true" className="mt-auto flex flex-col divide-y divide-borda rounded-lg ring-1 ring-borda">
                {([["Sentença publicada", "enviado", 1], ["Audiência designada", "enviado", 1], ["Conclusos para decisão", "pendente", 1]] as const).map(([m, s, t]) => (
                  <li key={m} className="flex items-center justify-between gap-3 px-3 py-2.5 text-[13px]">
                    <span className="truncate">{m}</span><PillAlerta status={s} tentativas={t} />
                  </li>
                ))}
              </ul>
            </article>

            <article className="card revelar flex flex-col gap-5 p-6">
              <div className="flex flex-col gap-1.5">
                <h3 className="subtitulo text-base">Consulta de leis</h3>
                <p className="text-sm leading-relaxed text-suave">Pergunte em linguagem comum. A resposta cita só artigos da Constituição e dos principais códigos federais.</p>
              </div>
              <div aria-hidden="true" className="mt-auto flex flex-col gap-2 text-[13px]">
                <span className="self-end rounded-xl rounded-br-sm bg-preto px-3.5 py-2.5 text-white">O réu pode se defender antes da decisão?</span>
                <span className="self-start rounded-xl rounded-bl-sm bg-fundo px-3.5 py-2.5 ring-1 ring-inset ring-borda">
                  Sim. É garantido o contraditório e a ampla defesa. <span className="pill pill-acento ml-1">CF/88, art. 5º, LV</span>
                </span>
              </div>
            </article>

            <article className="card revelar flex flex-col gap-5 p-6">
              <div className="flex flex-col gap-1.5">
                <h3 className="subtitulo text-base">Equipe do escritório</h3>
                <p className="text-sm leading-relaxed text-suave">Convide os advogados. Cada um recebe no próprio WhatsApp os alertas dos processos em que é responsável.</p>
              </div>
              <ul aria-hidden="true" className="mt-auto flex flex-col gap-2">
                {[["Ana Ribeiro", "Admin", "42"], ["Bruno Lima", "Advogado", "51"], ["Carla Souza", "Advogada", "35"]].map(([n, p, q]) => (
                  <li key={n} className="flex items-center gap-3 text-[13px]">
                    <span className="grid size-7 place-items-center rounded-full bg-neutral-100 text-[11px] font-semibold text-neutral-600 ring-1 ring-borda">{iniciais(n)}</span>
                    <span className="font-medium">{n}</span>
                    <span className="pill pill-neutro">{p}</span>
                    <span className="ml-auto tabular-nums text-suave">{q} processos</span>
                  </li>
                ))}
              </ul>
            </article>
          </div>
        </section>

        {/* Dúvidas */}
        <section id="duvidas" className="scroll-mt-16 border-t border-borda bg-white py-20 sm:py-24">
          <div className="mx-auto grid max-w-5xl gap-10 px-4 sm:px-6 md:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
            <div className="revelar flex flex-col gap-3">
              <h2 className="text-[clamp(26px,3.4vw,36px)] font-semibold tracking-tight">Dúvidas</h2>
              <p className="text-[15px] leading-relaxed text-suave">O que os advogados costumam perguntar antes de começar.</p>
            </div>
            <div className="revelar flex flex-col divide-y divide-borda border-y border-borda">
              {DUVIDAS.map(([p, r]) => (
                <details key={p} name="duvidas" className="faq group">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-4 text-[15px] font-medium [&::-webkit-details-marker]:hidden">
                    {p}
                    <Icone d={ICONES.abaixo} tamanho={16} className="shrink-0 text-suave transition-transform duration-200 ease-(--ease-out) group-open:rotate-180" />
                  </summary>
                  <p className="pb-5 pr-8 text-sm leading-relaxed text-suave">{r}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* Chamada final */}
        <section className="bg-preto text-white">
          <div className="revelar mx-auto flex max-w-3xl flex-col items-center gap-6 px-4 py-20 text-center sm:px-6 sm:py-24">
            <h2 className="text-[clamp(28px,4vw,42px)] font-semibold leading-tight tracking-tight text-balance">Comece pelo processo que mais te preocupa.</h2>
            <p className="max-w-[46ch] text-[15px] leading-relaxed text-neutral-400">Cadastre os números em poucos minutos. A primeira checagem já acontece amanhã cedo.</p>
            <Link href="/cadastro" className="btn min-h-11 bg-white px-5 text-tinta hover:bg-neutral-200 sm:min-h-11">
              Criar conta <Icone d={ICONES.seta} tamanho={15} />
            </Link>
          </div>
        </section>
      </main>

      <footer className="border-t border-white/10 bg-preto text-neutral-400">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-8 text-xs sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <span className="text-white"><Marca /></span>
          <span>Dados públicos do DataJud, mantido pelo Conselho Nacional de Justiça.</span>
          <div className="flex gap-4">
            <Link href="/login" className="transition-colors duration-150 hover:text-white">Entrar</Link>
            <Link href="/cadastro" className="transition-colors duration-150 hover:text-white">Criar conta</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
