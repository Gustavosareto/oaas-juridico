import Link from "next/link";

export default function NaoEncontrado() {
  return (
    <div className="flex min-h-[60dvh] items-center justify-center px-4 py-10">
      <div className="card flex w-full max-w-md flex-col items-start gap-5 p-6 sm:p-8">
        <span className="font-mono text-sm text-suave">404</span>
        <div className="flex flex-col gap-1.5">
          <h1 className="text-xl font-semibold tracking-tight">Página não encontrada</h1>
          <p className="text-sm leading-relaxed text-suave">O processo ou a página que você procurou não existe ou foi removido.</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link href="/processos" className="btn btn-pri">Ver processos</Link>
          <Link href="/dashboard" className="btn btn-sec">Ir para o painel</Link>
        </div>
      </div>
    </div>
  );
}
