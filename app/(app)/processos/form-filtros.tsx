"use client";

import Form from "next/form";

/** Checkbox aplica na hora (os selects usam <Escolha enviarAoMudar>); a busca por texto segue no Enter/Filtrar. */
export function FormFiltros(props: Omit<React.ComponentProps<typeof Form>, "action">) {
  return (
    <Form {...props} action="/processos"
      onChange={(e) => { if ((e.target as HTMLElement).matches("select, [type=checkbox]")) e.currentTarget.requestSubmit(); }} />
  );
}
