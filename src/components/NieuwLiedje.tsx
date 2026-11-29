"use client";

import { useState } from "react";

import { LiedjeFormulier } from "./LiedjeFormulier";

/** Het formulier voor een nieuw nummer: meteen open als je er nog geen hebt, anders achter een knop. */
export function NieuwLiedje({ meteenOpen }: { meteenOpen: boolean }) {
  const [open, setOpen] = useState(meteenOpen);
  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className="btn btn-primary h-[52px] px-7 text-[16px]">
        Nummer toevoegen
      </button>
    );
  }
  return <LiedjeFormulier knop="Vertaal" onAnnuleer={meteenOpen ? undefined : () => setOpen(false)} />;
}
