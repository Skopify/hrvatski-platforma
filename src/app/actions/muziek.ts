"use server";
import { revalidatePath } from "next/cache";

import * as muziek from "@/lib/muziek";

/* De invoer wordt in src/lib/muziek.ts gekeurd; zonder ingelogde gebruiker geeft de database een fout. */

export async function maakLiedje(invoer: muziek.LiedjeInvoer): Promise<muziek.Uitkomst> {
  const r = muziek.maakLiedje(invoer);
  if (r.ok) revalidatePath("/muziek");
  return r;
}

export async function wijzigLiedje(id: number, invoer: muziek.LiedjeInvoer): Promise<muziek.Uitkomst> {
  const r = muziek.wijzigLiedje(Number(id), invoer);
  if (r.ok) revalidatePath("/muziek", "layout");
  return r;
}

export async function bewaarVertaling(id: number, index: number, regel: string, vertaling: string): Promise<boolean> {
  const ok = muziek.bewaarRegel(Number(id), index, regel, vertaling);
  // Ook de router-cache verversen: anders toont «terug» straks lege velden die al gevuld waren.
  if (ok) revalidatePath("/muziek", "layout");
  return ok;
}

export async function verwijderLiedje(id: number): Promise<void> {
  muziek.verwijderLiedje(Number(id));
  revalidatePath("/muziek", "layout");
}
