/*
  De regels van een songtekst. Los van de database, zodat de browser en de
  server precies dezelfde grenzen en dezelfde indeling gebruiken.
*/
export const MAX_TITEL = 150;
export const MAX_LINK = 500;
export const MAX_LYRICS = 20_000;
export const MAX_REGELS = 400;
export const MAX_VERTALING = 500;

export type RegelSoort = "regel" | "kop" | "wit";

/** Eén regel per regel: spaties aan de randen weg, tussen coupletten hooguit één witregel. */
export function splitsRegels(lyrics: string): string[] {
  const uit: string[] = [];
  for (const ruw of lyrics.split(/\r\n|\r|\n/)) {
    const regel = ruw.trim();
    if (!regel && (!uit.length || !uit[uit.length - 1])) continue;
    uit.push(regel);
  }
  if (uit.length && !uit[uit.length - 1]) uit.pop();
  return uit;
}

/** Een kopje als «[Refrein]» en een witregel hoef je niet te vertalen. */
export function soortRegel(regel: string): RegelSoort {
  if (!regel) return "wit";
  return /^\[[^\]]*\]$/.test(regel) ? "kop" : "regel";
}
