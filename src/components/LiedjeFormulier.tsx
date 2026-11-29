"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { maakLiedje, wijzigLiedje } from "@/app/actions/muziek";
import { MAX_LINK, MAX_LYRICS, MAX_TITEL } from "@/lib/muziek-regels";
import type { LiedjeInvoer } from "@/lib/muziek";

const LEEG: LiedjeInvoer = { titel: "", artiest: "", link: "", lyrics: "" };

/** Een nummer toevoegen, of (met `id`) titel en songtekst aanpassen. */
export function LiedjeFormulier({
  id,
  begin = LEEG,
  knop,
  onKlaar,
  onAnnuleer,
}: {
  id?: number;
  begin?: LiedjeInvoer;
  knop: string;
  /** Na het aanpassen van een bestaand nummer. */
  onKlaar?: () => void;
  onAnnuleer?: () => void;
}) {
  const router = useRouter();
  const [v, setV] = useState(begin);
  const [fout, setFout] = useState("");
  const [bezig, start] = useTransition();
  const zet = (k: keyof LiedjeInvoer) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setV((oud) => ({ ...oud, [k]: e.target.value }));

  function verstuur(e: React.FormEvent) {
    e.preventDefault();
    setFout("");
    start(async () => {
      try {
        const r = id ? await wijzigLiedje(id, v) : await maakLiedje(v);
        if (!r.ok) return setFout(r.melding);
        if (id) {
          router.refresh();
          onKlaar?.();
        } else router.push(`/muziek/${r.id}`);
      } catch {
        setFout("Bewaren lukte niet. Wat je typte staat er nog; probeer het opnieuw.");
      }
    });
  }

  const label = "hand mb-1.5 block text-[15px] font-bold text-ink-secondary";
  const veld = "input h-12 w-full px-4 text-[16px]";

  return (
    <form onSubmit={verstuur} className="card space-y-4 px-5 py-5 sm:px-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <label>
          <span className={label}>Titel</span>
          <input className={veld} value={v.titel} onChange={zet("titel")} maxLength={MAX_TITEL} required autoComplete="off" />
        </label>
        <label>
          <span className={label}>Artiest (mag leeg)</span>
          <input className={veld} value={v.artiest} onChange={zet("artiest")} maxLength={MAX_TITEL} autoComplete="off" />
        </label>
      </div>
      <label className="block">
        <span className={label}>Link om te luisteren, bijvoorbeeld YouTube of Spotify (mag leeg)</span>
        <input className={veld} value={v.link} onChange={zet("link")} maxLength={MAX_LINK} inputMode="url" autoComplete="off" autoCapitalize="none" />
      </label>
      <label className="block">
        <span className={label}>Songtekst</span>
        <textarea
          lang="hr"
          className="input hr-text min-h-[240px] w-full resize-y px-4 py-3 text-[16px] leading-relaxed"
          value={v.lyrics}
          onChange={zet("lyrics")}
          maxLength={MAX_LYRICS}
          required
          spellCheck={false}
          placeholder="Plak hier de songtekst, elke zin op een eigen regel."
        />
      </label>
      {id ? (
        <p className="text-[13.5px] leading-relaxed text-ink-muted">
          Je vertaling blijft bij de regels die je laat staan. Haal je een regel weg, dan verdwijnt zijn vertaling ook.
        </p>
      ) : null}
      {fout ? (
        <p role="alert" className="rounded-[16px] border-2 border-outline bg-pop-pink px-4 py-2 text-[14.5px] font-bold text-on-pop">
          {fout}
        </p>
      ) : null}
      <div className="flex flex-wrap gap-3">
        <button type="submit" disabled={bezig} className="btn btn-primary h-[52px] px-7 text-[16px] disabled:opacity-60">
          {bezig ? "Even bewaren…" : knop}
        </button>
        {onAnnuleer ? (
          <button type="button" onClick={onAnnuleer} className="btn btn-ghost h-[52px] px-5 text-[15px]">
            Annuleren
          </button>
        ) : null}
      </div>
    </form>
  );
}
