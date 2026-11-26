"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Scale } from "lucide-react";
import { AIChatCard } from "@/components/ui/ai-chat-card";
import { Bubble, BubbleContent } from "@/components/ui/bubble";
import { Message, MessageContent, MessageFooter } from "@/components/ui/message";
import { MessageScroller, MessageScrollerButton, MessageScrollerContent, MessageScrollerItem, MessageScrollerProvider, MessageScrollerViewport } from "@/components/ui/message-scroller";
import { Icone } from "../ui";
import { perguntar, type Resposta } from "./actions";

type Turno = { id: number; pergunta: string; r?: Resposta };

const EXEMPLOS = [
  "Qual artigo trata de escapamento irregular em moto?",
  "Qual o prazo para contestar uma ação no processo civil?",
  "O que a CLT diz sobre horas extras?",
  "Quais são os direitos do consumidor em caso de produto com defeito?",
];

export function FormLeis({ nome }: { nome: string }) {
  const [turnos, setTurnos] = useState<Turno[]>([]);
  const [enviando, iniciar] = useTransition();

  const enviar = (texto: string) => {
    const p = texto.trim();
    if (p.length < 5) {
      toast.error("Escreva a pergunta com pelo menos 5 caracteres.");
      return false;
    }
    const id = Date.now();
    const historico = turnos.flatMap((t) => (t.r?.resposta ? [{ pergunta: t.pergunta, resposta: t.r.resposta }] : []));
    setTurnos((t) => [...t, { id, pergunta: p }]);
    iniciar(async () => {
      let r: Resposta | undefined;
      try {
        r = await perguntar(p, historico);
        if (!r) return; // sessão expirou: a action redirecionou para o login
        if (r.erro) toast.error(r.erro);
      } catch {
        r = { erro: "Não foi possível enviar a pergunta (conexão ou tempo esgotado). Tente de novo." };
        toast.error(r.erro);
      }
      setTurnos((t) => t.map((x) => (x.id === id ? { ...x, r } : x)));
    });
  };

  return (
    <div className="flex h-[calc(100dvh-14rem)] min-h-[30rem] min-w-0 flex-col gap-2">
      <AIChatCard
        className="mx-auto min-h-0 w-full max-w-3xl flex-1"
        title="Nova conversa"
        subtitle="Constituição e principais códigos federais"
        greeting={nome ? `Olá, ${nome}! Como posso ajudar?` : "Como posso ajudar?"}
        prompt="Pergunte em linguagem comum. A resposta cita os artigos da lei."
        prompts={EXEMPLOS}
        placeholder="Pergunte sobre uma lei…"
        icon={<Scale className="h-5 w-5 text-foreground" />}
        onSend={enviar}
        onReset={() => setTurnos([])}
        disabled={enviando}
        maxLength={500}
        describedBy="dica-pergunta"
      >
        {!!turnos.length && (
          <MessageScrollerProvider autoScroll>
            <MessageScroller>
              <MessageScrollerViewport aria-label="Conversa">
                <MessageScrollerContent className="px-5 py-4">
                  {turnos.map((t) => (
                    <MessageScrollerItem key={t.id} messageId={String(t.id)} scrollAnchor className="flex flex-col gap-4">
                      <Message align="end">
                        <MessageContent>
                          <Bubble align="end"><BubbleContent className="whitespace-pre-line">{t.pergunta}</BubbleContent></Bubble>
                        </MessageContent>
                      </Message>
                      <Message>
                        <MessageContent>
                          {!t.r ? (
                            <Bubble variant="muted"><BubbleContent className="flex items-center gap-2 text-suave">
                              <span aria-hidden="true" className="size-3.5 animate-spin rounded-full border-2 border-current border-r-transparent [animation-duration:600ms] motion-reduce:animate-none" />
                              Consultando a base de leis…
                            </BubbleContent></Bubble>
                          ) : t.r.erro ? (
                            <Bubble variant="destructive"><BubbleContent>{t.r.erro}</BubbleContent></Bubble>
                          ) : (
                            <>
                              <Bubble variant="muted" className="max-w-full sm:max-w-[90%]"><BubbleContent className="whitespace-pre-line">{t.r.resposta}</BubbleContent></Bubble>
                              {!!t.r.artigos?.length && <Artigos artigos={t.r.artigos} />}
                              <MessageFooter className="font-normal">Gerada por IA a partir dos artigos acima. Confira sempre o texto oficial antes de citar.</MessageFooter>
                            </>
                          )}
                        </MessageContent>
                      </Message>
                    </MessageScrollerItem>
                  ))}
                </MessageScrollerContent>
              </MessageScrollerViewport>
              <MessageScrollerButton />
            </MessageScroller>
          </MessageScrollerProvider>
        )}
      </AIChatCard>
      <p id="dica-pergunta" className="text-center text-xs text-suave">Não inclua nomes ou dados de clientes: a pergunta vai para uma IA externa.</p>
    </div>
  );
}

function Artigos({ artigos }: { artigos: NonNullable<Resposta["artigos"]> }) {
  return (
    <section aria-label="Artigos consultados" className="card w-full overflow-hidden">
      <h2 className="subtitulo border-b border-borda px-4 py-3">Artigos consultados</h2>
      <ul>
        {artigos.map((a) => (
          <li key={`${a.lei}-${a.artigo}`} className="border-b border-neutral-100 last:border-b-0">
            <details className="group px-4 py-2.5">
              <summary className="flex cursor-pointer list-none items-center gap-2 text-sm">
                <Icone d="M9 6l6 6-6 6" tamanho={14} className="text-suave transition-transform group-open:rotate-90 motion-reduce:transition-none" />
                <span className="pill pill-neutro">{a.lei}</span>
                <span className="font-medium">{a.artigo}</span>
                <span className="truncate text-xs text-suave">{a.titulo}</span>
              </summary>
              <p className="mt-2 whitespace-pre-line text-[13px] leading-relaxed text-neutral-700">{a.texto}</p>
              {a.fonte && <a href={a.fonte} target="_blank" rel="noreferrer" className="mt-2 inline-flex text-xs font-medium text-acento hover:underline">Ver texto oficial ↗</a>}
            </details>
          </li>
        ))}
      </ul>
    </section>
  );
}
