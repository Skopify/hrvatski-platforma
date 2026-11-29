import Link from "next/link";

import { Doodle } from "@/components/doodles";
import { NieuwLiedje } from "@/components/NieuwLiedje";
import { Page, PageHeader, SectionHead } from "@/components/ui";
import { lijstLiedjes } from "@/lib/muziek";

export const dynamic = "force-dynamic";

export default function MuziekPage() {
  const liedjes = lijstLiedjes();

  return (
    <Page>
      <PageHeader
        title="Muziek"
        intro="Kroatisch leren met nummers die je zelf kiest. Voeg een nummer toe, plak de songtekst en vertaal hem regel voor regel."
      />

      <div className="mb-10">
        <NieuwLiedje meteenOpen={liedjes.length === 0} />
      </div>

      {liedjes.length ? (
        <>
          <SectionHead title="Jouw nummers" />
          <ul className="stagger space-y-4">
            {liedjes.map((l, i) => (
              <li key={l.id} style={{ "--i": i } as React.CSSProperties}>
                <Link href={`/muziek/${l.id}`} className="block">
                  <article className="card card-lift flex items-center gap-5 px-5 py-4 sm:px-6">
                    <span
                      aria-hidden
                      className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-tile border-2 border-outline bg-pop-orchid shadow-[3px_3px_0_var(--color-outline)] ${i % 2 ? "rotate-2" : "-rotate-2"}`}
                    >
                      <Doodle name="noot" size={32} color="#ffffff" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <h3 className="display truncate text-[21px] leading-snug text-ink">{l.titel}</h3>
                      {l.artiest ? <p className="truncate text-[14px] text-ink-secondary">{l.artiest}</p> : null}
                      <div className="mt-2.5 max-w-md">
                        <p className="tabular mb-1.5 text-[13px] font-bold text-ink-secondary">
                          {l.vertaald} van {l.teVertalen} regels vertaald
                        </p>
                        <div className="h-3.5 w-full overflow-hidden rounded-full border-2 border-outline bg-surface">
                          <div
                            className="h-full origin-left rounded-full border-r-2 border-outline bg-pop-orchid animate-grow-x"
                            style={{ width: `${(l.vertaald / Math.max(1, l.teVertalen)) * 100}%` }}
                          />
                        </div>
                      </div>
                    </div>
                    <span aria-hidden className="hidden shrink-0 text-ink-muted sm:block">
                      →
                    </span>
                  </article>
                </Link>
              </li>
            ))}
          </ul>
        </>
      ) : null}
    </Page>
  );
}
