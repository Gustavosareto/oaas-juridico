export default function Carregando() {
  return (
    <div role="status" aria-label="Carregando" className="flex animate-pulse flex-col gap-6 motion-reduce:animate-none">
      <div className="flex flex-col gap-2 border-b border-borda pb-5">
        <div className="h-7 w-56 max-w-full rounded-md bg-neutral-200" />
        <div className="h-4 w-80 max-w-full rounded-md bg-neutral-100" />
      </div>
      <div className="h-[116px] rounded-xl border border-borda bg-neutral-50" />
      <div className="h-80 rounded-xl border border-borda bg-neutral-50" />
    </div>
  );
}
