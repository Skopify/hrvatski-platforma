"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { bewaarVertaling, verwijderLiedje } from "@/app/actions/muziek";
import { MAX_VERTALING, soortRegel } from "@/lib/muziek-regels";
import type { Liedje } from "@/lib/muziek";
import { LiedjeFormulier } from "./LiedjeFormulier";

/*
  Links de songtekst per regel, rechts jouw vertaling. Op een telefoon staat
  het invulveld onder zijn regel.

  Er is geen bewaarknop: elke regel wordt even na het typen bewaard, en meteen
  als je het veld verlaat. Enter gaat naar de volgende regel. Lukt bewaren niet,
  dan zegt de balk dat en blijft je tekst in het veld staan.
*/
const WACHT_MS = 700;

export function VertaalBlad({ liedje }: { liedje: Liedje }) {
  const [aanpassen, setAanpassen] = useState(false);

  if (aanpassen) {
    return (
      <LiedjeFormulier
        id={liedje.id}
        begin={{ titel: liedje.titel, artiest: liedje.artiest, link: liedje.link, lyrics: liedje.regels.join("\n") }}
        knop="Wijzigingen bewaren"
        onKlaar={() => setAanpassen(false)}
        onAnnuleer={() => setAanpassen(false)}
      />
    );
  }
  // De sleutel is de songtekst: na het aanpassen begint het blad opnieuw met de verhuisde vertalingen.
  return <Blad key={liedje.regels.join("\n")} liedje={liedje} onAanpassen={() => setAanpassen(true)} />;
}

type Stand = "rust" | "bezig" | "bewaard" | "mislukt";

function Blad({ liedje, onAanpassen }: { liedje: Liedje; onAanpassen: () => void }) {
  const router = useRouter();
  const [vertaling, setVertaling] = useState(liedje.vertaling);
  const [stand, setStand] = useState<Stand>("rust");
  const [zeker, setZeker] = useState(false);
  const nu = useRef(liedje.vertaling);
  const bewaard = useRef([...liedje.vertaling]);
  const timers = useRef(new Map<number, ReturnType<typeof setTimeout>>());
  const mislukt = useRef(new Set<number>());
  const lopend = useRef(0);
  const velden = useRef(new Map<number, HTMLInputElement>());

  async function bewaar(i: number) {
    clearTimeout(timers.current.get(i));
    timers.current.delete(i);
    const waarde = nu.current[i];
    if (waarde === bewaard.current[i] && !mislukt.current.has(i)) return;
    // Meteen vastleggen, zodat «even later» en «veld verlaten» niet allebei versturen.
    const vorige = bewaard.current[i];
    bewaard.current[i] = waarde;
    lopend.current++;
    setStand("bezig");
    let ok = false;
    try {
      ok = await bewaarVertaling(liedje.id, i, liedje.regels[i], waarde);
    } catch {}
    lopend.current--;
    if (ok) mislukt.current.delete(i);
    else {
      mislukt.current.add(i);
      bewaard.current[i] = vorige;
    }
    if (mislukt.current.size) setStand("mislukt");
    else if (!lopend.current) setStand("bewaard");
  }

  function typ(i: number, waarde: string) {
    nu.current = nu.current.map((v, j) => (j === i ? waarde : v));
    setVertaling(nu.current);
    clearTimeout(timers.current.get(i));
    timers.current.set(i, setTimeout(() => void bewaar(i), WACHT_MS));
  }

  // Wat nog wacht gaat alsnog weg als je de pagina verlaat; is iets niet bewaard, dan waarschuwt de browser.
  const bewaarRef = useRef(bewaar);
  bewaarRef.current = bewaar;
  useEffect(() => {
    const wachtend = timers.current;
    const waarschuw = (e: BeforeUnloadEvent) => {
      if (wachtend.size || lopend.current || mislukt.current.size) e.preventDefault();
    };
    window.addEventListener("beforeunload", waarschuw);
    return () => {
      window.removeEventListener("beforeunload", waarschuw);
      for (const i of [...wachtend.keys()]) void bewaarRef.current(i);
    };
  }, []);

  const nodig = liedje.regels.flatMap((r, i) => (soortRegel(r) === "regel" ? [i] : []));
  const af = nodig.filter((i) => vertaling[i].trim()).length;

  function volgende(i: number) {
    const j = nodig[nodig.indexOf(i) + 1];
    if (j === undefined) velden.current.get(i)?.blur();
    else velden.current.get(j)?.focus();
  }

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-center gap-3">
        {liedje.link ? (
          <a href={liedje.link} target="_blank" rel="noopener noreferrer" className="btn btn-primary h-11 px-5 text-[14.5px]">
            Luisteren ↗
          </a>
        ) : null}
        <button type="button" onClick={onAanpassen} className="btn btn-ghost h-11 px-5 text-[14.5px]">
          Songtekst aanpassen
        </button>
        <p className="pill bg-pop-yellow px-3 py-1 text-[14px] text-on-pop">
          {af} van {nodig.length} regels vertaald
        </p>
        <p role="status" aria-live="polite" className="hand text-[14.5px] font-bold text-ink-secondary">
          {stand === "bezig" ? "bewaren…" : stand === "bewaard" ? "✓ bewaard" : null}
        </p>
      </div>

      {stand === "mislukt" ? (
        <div role="alert" className="mb-5 flex flex-wrap items-center gap-3 rounded-[18px] border-2 border-outline bg-pop-pink px-4 py-3 text-on-pop">
          <p className="min-w-0 flex-1 text-[14.5px] font-bold">
            Niet alles is bewaard. Je tekst staat nog in de velden. Blijft dit zo, kopieer hem dan en herlaad de pagina.
          </p>
          <button type="button" onClick={() => mislukt.current.forEach((i) => void bewaar(i))} className="btn btn-ghost h-11 px-4 text-[14px]">
            Opnieuw proberen
          </button>
        </div>
      ) : null}

      <div className="card px-4 py-4 sm:px-6">
        <div aria-hidden className="hand mb-3 hidden grid-cols-2 gap-6 border-b-2 border-dashed border-line-strong pb-2 text-[15px] font-bold text-ink-secondary md:grid">
          <span>Songtekst</span>
          <span>Jouw vertaling</span>
        </div>
        <ol>
          {liedje.regels.map((regel, i) => {
            const soort = soortRegel(regel);
            if (soort === "wit") return <li key={i} aria-hidden className="h-5" />;
            if (soort === "kop") {
              return (
                <li key={i} className="hand py-2 text-[15px] font-bold text-ink-muted">
                  {regel}
                </li>
              );
            }
            return (
              <li key={i} className="grid grid-cols-1 items-center gap-1.5 py-2 md:grid-cols-2 md:gap-6">
                <span id={`regel-${i}`} lang="hr" className="hr-text min-w-0 break-words text-[17px] font-semibold leading-snug text-ink">
                  {regel}
                </span>
                <input
                  ref={(el) => {
                    if (el) velden.current.set(i, el);
                    else velden.current.delete(i);
                  }}
                  lang="nl"
                  aria-label="Jouw vertaling van deze regel"
                  aria-describedby={`regel-${i}`}
                  className="input h-11 w-full min-w-0 px-4 text-[16px]"
                  value={vertaling[i]}
                  maxLength={MAX_VERTALING}
                  autoComplete="off"
                  enterKeyHint="next"
                  onChange={(e) => typ(i, e.target.value)}
                  onBlur={() => void bewaar(i)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.nativeEvent.isComposing) {
                      e.preventDefault();
                      volgende(i);
                    }
                  }}
                />
              </li>
            );
          })}
        </ol>
      </div>

      <p className="mt-4 text-[13.5px] leading-relaxed text-ink-muted">
        Je vertaling wordt nog niet nagekeken. De songtekst ook niet: in liedjes komen spreektaal, dialect en soms Servische vormen voor.
      </p>

      <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t-2 border-dashed border-line-strong pt-5">
        <Link href="/muziek" className="tap-link text-[14.5px] font-bold underline decoration-2 underline-offset-4">
          ← Alle nummers
        </Link>
        {zeker ? (
          <span className="flex flex-wrap items-center gap-2">
            <span className="text-[14px] font-bold">Ook je vertaling gaat weg.</span>
            <button
              type="button"
              className="btn h-11 bg-pop-coral px-4 text-[14px] text-on-pop"
              onClick={async () => {
                for (const t of timers.current.values()) clearTimeout(t);
                timers.current.clear();
                mislukt.current.clear();
                await verwijderLiedje(liedje.id);
                router.push("/muziek");
              }}
            >
              Ja, verwijder
            </button>
            <button type="button" onClick={() => setZeker(false)} className="btn btn-ghost h-11 px-4 text-[14px]">
              Nee
            </button>
          </span>
        ) : (
          <button type="button" onClick={() => setZeker(true)} className="btn btn-ghost h-11 px-4 text-[14px]">
            Nummer verwijderen
          </button>
        )}
      </div>
    </div>
  );
}
