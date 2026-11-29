import { desc, eq } from "drizzle-orm";

import { db, sqlite } from "./db";
import { liedje } from "./db/schema";
import { MAX_LINK, MAX_LYRICS, MAX_REGELS, MAX_TITEL, MAX_VERTALING, soortRegel, splitsRegels } from "./muziek-regels";

/*
  Nummers die je zelf toevoegt, met je eigen vertaling per regel.

  De songtekst is van jou: het platform toont hem alleen terug aan wie hem
  plakte, kijkt hem niet na en haalt er geen kennis uit. De vertaling wordt
  (nog) niet gecontroleerd.

  Te lange invoer wordt geweigerd in plaats van afgekapt: een half bewaarde
  songtekst merk je pas als je hem nodig hebt.
*/

export interface LiedjeInvoer {
  titel: string;
  artiest: string;
  link: string;
  lyrics: string;
}

export interface Liedje {
  id: number;
  titel: string;
  artiest: string;
  link: string;
  regels: string[];
  vertaling: string[];
  vertaald: number;
  teVertalen: number;
  bijgewerkt: number;
}

export type Uitkomst = { ok: true; id: number } | { ok: false; melding: string };

/** Alleen gewone webadressen; zonder «https://» zetten we dat ervoor. Null = geen geldig adres. */
function leesLink(ruw: string): string | null {
  const t = ruw.trim();
  if (!t) return "";
  if (t.length > MAX_LINK || /\s/.test(t)) return null;
  // «javascript:…» heeft een voorvoegsel zonder //; dat vullen we nooit aan.
  if (!t.includes("://") && /^[a-z][a-z0-9+.-]*:/i.test(t)) return null;
  try {
    const url = new URL(t.includes("://") ? t : `https://${t}`);
    return (url.protocol === "https:" || url.protocol === "http:") && url.hostname.includes(".") ? url.href : null;
  } catch {
    return null;
  }
}

function keur(invoer: LiedjeInvoer) {
  const veld = (v: unknown) => (typeof v === "string" ? v : "");
  const titel = veld(invoer.titel).trim();
  const artiest = veld(invoer.artiest).trim();
  const lyrics = veld(invoer.lyrics);
  const fout = (melding: string) => ({ fout: melding });
  if (!titel) return fout("Geef het nummer een titel.");
  if (titel.length > MAX_TITEL || artiest.length > MAX_TITEL) return fout(`Titel en artiest mogen elk hooguit ${MAX_TITEL} tekens zijn.`);
  if (lyrics.length > MAX_LYRICS) return fout("De songtekst is te lang.");
  const regels = splitsRegels(lyrics);
  if (!regels.some((r) => soortRegel(r) === "regel")) return fout("Plak eerst de songtekst.");
  if (regels.length > MAX_REGELS) return fout(`De songtekst heeft meer dan ${MAX_REGELS} regels.`);
  const link = leesLink(veld(invoer.link));
  if (link === null) return fout("Dat is geen geldige link. Plak een webadres, of laat het veld leeg.");
  return { titel, artiest, link, regels };
}

function lijstUit(json: string, lengte: number): string[] {
  let v: unknown = [];
  try {
    v = JSON.parse(json);
  } catch {}
  return Array.from({ length: lengte }, (_, i) => (Array.isArray(v) && typeof v[i] === "string" ? v[i] : ""));
}

function uitRij(rij: typeof liedje.$inferSelect): Liedje {
  const regels = splitsRegels(rij.lyrics);
  const vertaling = lijstUit(rij.vertaling, regels.length);
  const nodig = regels.flatMap((r, i) => (soortRegel(r) === "regel" ? [i] : []));
  return {
    id: rij.id,
    titel: rij.titel,
    artiest: rij.artiest,
    link: rij.link,
    regels,
    vertaling,
    vertaald: nodig.filter((i) => vertaling[i].trim()).length,
    teVertalen: nodig.length,
    bijgewerkt: rij.bijgewerkt,
  };
}

export function lijstLiedjes(): Liedje[] {
  return db.select().from(liedje).orderBy(desc(liedje.bijgewerkt), desc(liedje.id)).all().map(uitRij);
}

export function vindLiedje(id: number): Liedje | undefined {
  if (!Number.isSafeInteger(id) || id < 1) return undefined;
  const rij = db.select().from(liedje).where(eq(liedje.id, id)).get();
  return rij ? uitRij(rij) : undefined;
}

export function maakLiedje(invoer: LiedjeInvoer): Uitkomst {
  const k = keur(invoer);
  if ("fout" in k) return { ok: false, melding: k.fout };
  const nu = Date.now();
  const rij = db
    .insert(liedje)
    .values({ titel: k.titel, artiest: k.artiest, link: k.link, lyrics: k.regels.join("\n"), vertaling: "[]", gemaakt: nu, bijgewerkt: nu })
    .returning({ id: liedje.id })
    .get();
  return { ok: true, id: rij.id };
}

/**
 * Vertalingen verhuizen mee met hun regel, in drie rondes:
 *   1. een regel die op zijn plek bleef, houdt zijn vertaling;
 *   2. de rest zoekt op gelijke tekst (regels erbij of eraf; een herhaald refrein houdt zijn volgorde);
 *   3. wat dan op dezelfde plek overblijft, bij een gelijk aantal regels, is een verbeterde tikfout.
 */
function verhuis(oud: Liedje, regels: string[]): string[] {
  const uit = regels.map(() => "");
  const gedaan = new Set<number>();
  const gebruikt = new Set<number>();
  const neem = (nieuw: number, van: number) => {
    uit[nieuw] = oud.vertaling[van];
    gedaan.add(nieuw);
    gebruikt.add(van);
  };
  const open = (i: number) => !gedaan.has(i) && soortRegel(regels[i]) === "regel";

  regels.forEach((r, i) => open(i) && oud.regels[i] === r && neem(i, i));
  regels.forEach((r, i) => {
    if (!open(i)) return;
    const van = oud.regels.findIndex((o, j) => o === r && !gebruikt.has(j));
    if (van >= 0) neem(i, van);
  });
  if (regels.length === oud.regels.length) {
    regels.forEach((r, i) => open(i) && !gebruikt.has(i) && !oud.regels.includes(r) && neem(i, i));
  }
  return uit;
}

export function wijzigLiedje(id: number, invoer: LiedjeInvoer): Uitkomst {
  const k = keur(invoer);
  if ("fout" in k) return { ok: false, melding: k.fout };
  return sqlite.transaction((): Uitkomst => {
    const oud = vindLiedje(id);
    if (!oud) return { ok: false, melding: "Dit nummer bestaat niet meer." };
    db.update(liedje)
      .set({
        titel: k.titel,
        artiest: k.artiest,
        link: k.link,
        lyrics: k.regels.join("\n"),
        vertaling: JSON.stringify(verhuis(oud, k.regels)),
        bijgewerkt: Date.now(),
      })
      .where(eq(liedje.id, id))
      .run();
    return { ok: true, id };
  })();
}

/**
 * Bewaart de vertaling van één regel. `regel` is de tekst die de leerder zag: staat daar nu iets
 * anders (aangepast in een ander tabblad of op de telefoon), dan schrijven we niets. Per regel
 * opslaan betekent ook dat twee apparaten elkaars andere regels niet overschrijven.
 */
export function bewaarRegel(id: number, index: number, regel: string, vertaling: string): boolean {
  if (typeof vertaling !== "string" || vertaling.length > MAX_VERTALING) return false;
  return sqlite.transaction(() => {
    const l = vindLiedje(id);
    if (!l || !Number.isInteger(index) || l.regels[index] !== regel || soortRegel(regel) !== "regel") return false;
    l.vertaling[index] = vertaling;
    db.update(liedje).set({ vertaling: JSON.stringify(l.vertaling), bijgewerkt: Date.now() }).where(eq(liedje.id, id)).run();
    return true;
  })();
}

export function verwijderLiedje(id: number): void {
  db.delete(liedje).where(eq(liedje.id, id)).run();
}
