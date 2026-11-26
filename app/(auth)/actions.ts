"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { dentroDoLimite, ipDoCliente } from "@/lib/limite";
import { createClient } from "@/lib/supabase/server";

type Pagina = "login" | "cadastro" | "esqueci-senha" | "entrar-codigo";

function voltar(pagina: Pagina, chave: "erro" | "aviso", msg: string): never {
  redirect(`/${pagina}?${chave}=${encodeURIComponent(msg)}`);
}

async function callback(next: string) {
  const origem = (await headers()).get("origin") ?? process.env.NEXT_PUBLIC_SITE_URL ?? "";
  return `${origem}/auth/callback?next=${next}`;
}

const email = (fd: FormData) => String(fd.get("email") ?? "").trim();

// mensagens do Supabase Auth vêm em inglês e técnicas
const MENSAGENS: [RegExp, string][] = [
  [/invalid login credentials/i, "E-mail ou senha inválidos."],
  [/signups not allowed/i, "Não encontramos conta com este e-mail. Crie sua conta primeiro."],
  [/already (been )?registered/i, "Este e-mail já tem conta. Entre ou peça um link de acesso."],
  [/email not confirmed/i, "Confirme seu e-mail pelo link que enviamos antes de entrar."],
  [/rate limit|too many|security purposes/i, "Muitas tentativas seguidas. Aguarde um minuto e tente de novo."],
  [/password/i, "Escolha uma senha mais forte: pelo menos 8 caracteres, com letras e números."],
  [/email.*invalid|invalid.*email/i, "E-mail inválido."],
];
function traduzir(msg: string) {
  const conhecida = MENSAGENS.find(([re]) => re.test(msg))?.[1];
  if (!conhecida) console.error("auth:", msg);
  return conhecida ?? "Não foi possível concluir agora. Tente de novo em instantes.";
}

// o limite do Supabase Auth vê o IP do servidor Next, não o do cliente: este é o limite por pessoa
async function limitar(pagina: Pagina, fd: FormData, supabase: Awaited<ReturnType<typeof createClient>>) {
  const chaves = [`auth-ip:${await ipDoCliente()}`];
  if (email(fd)) chaves.push(`auth-email:${email(fd).toLowerCase()}`);
  if (!(await dentroDoLimite(supabase, ...chaves))) voltar(pagina, "erro", "Muitas tentativas seguidas. Aguarde 15 minutos e tente de novo.");
}

export async function entrar(fd: FormData) {
  const supabase = await createClient();
  await limitar("login", fd, supabase);
  const { error } = await supabase.auth.signInWithPassword({ email: email(fd), password: String(fd.get("senha") ?? "") });
  if (error) voltar("login", "erro", traduzir(error.message));
  redirect("/dashboard");
}

export async function cadastrar(fd: FormData) {
  const senha = String(fd.get("senha") ?? "");
  if (senha.length < 8) voltar("cadastro", "erro", "A senha precisa ter pelo menos 8 caracteres.");
  const supabase = await createClient();
  await limitar("cadastro", fd, supabase);
  const { data, error } = await supabase.auth.signUp({
    email: email(fd),
    password: senha,
    options: { emailRedirectTo: await callback("/primeiro-acesso") },
  });
  if (error) voltar("cadastro", "erro", traduzir(error.message));
  if (data.session) redirect("/primeiro-acesso"); // confirmação de e-mail desligada no projeto
  voltar("login", "aviso", "Enviamos um e-mail de confirmação. Abra o link para continuar.");
}

// Fluxos por código (sem senha e esqueci a senha): etapa 1 manda o código e volta com ?email=, que mostra o campo do código.
// "codigo" só existe no form da etapa 2, então é um reenvio (React proíbe name em botão com formAction).
function irParaCodigo(pagina: Pagina, fd: FormData): never {
  const aviso = fd.has("codigo") ? `&aviso=${encodeURIComponent("Enviamos um novo código.")}` : "";
  redirect(`/${pagina}?email=${encodeURIComponent(email(fd))}${aviso}`);
}
function codigoInvalido(pagina: Pagina, fd: FormData): never {
  redirect(`/${pagina}?email=${encodeURIComponent(email(fd))}&erro=${encodeURIComponent("Código inválido ou expirado. Confira ou peça outro.")}`);
}
const token = (fd: FormData) => String(fd.get("codigo") ?? "").replace(/\D/g, "");

export async function enviarCodigoAcesso(fd: FormData) {
  if (!email(fd)) voltar("entrar-codigo", "erro", "Informe o e-mail.");
  const supabase = await createClient();
  await limitar("entrar-codigo", fd, supabase);
  // sem criar conta: para quem não tem conta o Supabase mandaria o e-mail de confirmação (com link), não o código
  const { error } = await supabase.auth.signInWithOtp({ email: email(fd), options: { shouldCreateUser: false } });
  // e-mail sem conta segue igual ao com conta: a tela não revela quem é cliente
  if (error && !/signups not allowed/i.test(error.message)) voltar("entrar-codigo", "erro", traduzir(error.message));
  irParaCodigo("entrar-codigo", fd);
}

export async function entrarComCodigo(fd: FormData) {
  const supabase = await createClient();
  await limitar("entrar-codigo", fd, supabase);
  const { error } = await supabase.auth.verifyOtp({ email: email(fd), token: token(fd), type: "email" });
  if (error) codigoInvalido("entrar-codigo", fd);
  redirect("/dashboard");
}

export async function recuperarSenha(fd: FormData) {
  if (!email(fd)) voltar("esqueci-senha", "erro", "Informe o e-mail.");
  const supabase = await createClient();
  await limitar("esqueci-senha", fd, supabase);
  const { error } = await supabase.auth.resetPasswordForEmail(email(fd));
  if (error) voltar("esqueci-senha", "erro", traduzir(error.message));
  irParaCodigo("esqueci-senha", fd);
}

// o código válido abre uma sessão; aí a pessoa define a senha em /nova-senha
export async function confirmarCodigo(fd: FormData) {
  const supabase = await createClient();
  await limitar("esqueci-senha", fd, supabase);
  const { error } = await supabase.auth.verifyOtp({ email: email(fd), token: token(fd), type: "recovery" });
  if (error) codigoInvalido("esqueci-senha", fd);
  redirect("/nova-senha");
}

export async function definirSenha(fd: FormData) {
  const senha = String(fd.get("senha") ?? "");
  const erro = (msg: string): never => redirect(`/nova-senha?erro=${encodeURIComponent(msg)}`);
  if (senha.length < 8) erro("A senha precisa ter pelo menos 8 caracteres.");
  if (senha !== String(fd.get("confirmar") ?? "")) erro("As senhas não são iguais. Digite a mesma senha nos dois campos.");
  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password: senha });
  if (error) erro(traduzir(error.message));
  redirect("/dashboard");
}
