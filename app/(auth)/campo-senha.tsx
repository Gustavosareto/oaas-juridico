"use client";

import { useState } from "react";

const OLHO = "M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z";
const OLHO_FECHADO = "M3 3l18 18M10.6 5.1A10.8 10.8 0 0 1 12 5c6.5 0 10 7 10 7a17.6 17.6 0 0 1-3.2 4.2M6.6 6.6A17.4 17.4 0 0 0 2 12s3.5 7 10 7a10.4 10.4 0 0 0 5.4-1.6M9.9 9.9a3 3 0 0 0 4.2 4.2";

export function CampoSenha(props: React.ComponentProps<"input">) {
  const [ver, setVer] = useState(false);
  return (
    <div className="relative">
      <input {...props} type={ver ? "text" : "password"} className="input min-h-12 pr-12 sm:min-h-10" />
      <button type="button" onClick={() => setVer((v) => !v)} aria-label={ver ? "Ocultar senha" : "Mostrar senha"} aria-pressed={ver}
        className="absolute inset-y-0 right-0 grid w-11 place-items-center rounded-r-lg text-suave transition-colors duration-150 hover:text-tinta">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={ver ? OLHO_FECHADO : OLHO} /></svg>
      </button>
    </div>
  );
}
