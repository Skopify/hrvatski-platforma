/**
 * Acceptatietests voor de sectie Muziek.
 * Draai met: npm run check:muziek
 *
 * Wat hier bewezen moet worden:
 *   1. Een nummer met songtekst wordt bewaard en in regels getoond.
 *   2. Je vertaling per regel blijft staan, ook als je de songtekst later verbetert.
 *   3. Er kan niets bij de verkeerde regel terechtkomen (twee tabbladen, laptop en telefoon).
 *   4. Het is eigen werk, geen kennis: niets in XP of reviewlogboek, en «voortgang wissen» laat het staan.
 *
 * Draait op een lege tijdelijke database.
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const TMP = fs.mkdtempSync(path.join(os.tmpdir(), "hrvatski-muziek-"));
process.env.HRVATSKI_DB = path.join(TMP, "werk.db");

const results: { punt: string; naam: string; ok: boolean; detail: string }[] = [];
const check = (punt: string, naam: string, ok: boolean, detail = "") => results.push({ punt, naam, ok, detail });

const regels = await import("../src/lib/muziek-regels");
const m = await import("../src/lib/muziek");
const { sqlite } = await import("../src/lib/db");

// Eigen verzonnen testregels, geen bestaande songtekst.
const LYRICS = "\r\n  [Refrein]\r\nOvo je prva linija  \n\n\n\nOvo je druga linija\nOvo je prva linija\n\n";

const r = regels.splitsRegels(LYRICS);
check("M1", "songtekst wordt in regels gesplitst: randen weg, hooguit één witregel tussen coupletten",
  JSON.stringify(r) === JSON.stringify(["[Refrein]", "Ovo je prva linija", "", "Ovo je druga linija", "Ovo je prva linija"]), JSON.stringify(r));
check("M2", "een kopje als [Refrein] en een witregel hoef je niet te vertalen",
  r.map(regels.soortRegel).join() === "kop,regel,wit,regel,regel", r.map(regels.soortRegel).join());

const fout = (v: Partial<{ titel: string; artiest: string; link: string; lyrics: string }>) =>
  !m.maakLiedje({ titel: "T", artiest: "", link: "", lyrics: "a", ...v }).ok;
check("M3", "zonder titel of songtekst wordt niets bewaard", fout({ titel: "  " }) && fout({ lyrics: " \n \n" }));
check("M4", "te lange invoer wordt geweigerd, niet stil afgekapt",
  fout({ titel: "x".repeat(regels.MAX_TITEL + 1) }) && fout({ lyrics: "x".repeat(regels.MAX_LYRICS + 1) }) && fout({ lyrics: "a\n".repeat(regels.MAX_REGELS + 1) }));
check("M5", "een link is een gewoon webadres: geen javascript:, data: of file:",
  fout({ link: "javascript:alert(1)" }) && fout({ link: "data:text/html,x" }) && fout({ link: "file:///etc/passwd" }) && fout({ link: "geen adres" }));
check("M6", "geweigerde invoer laat geen rij achter", m.lijstLiedjes().length === 0);

const nieuw = m.maakLiedje({ titel: " Testnummer ", artiest: "Iemand", link: "youtu.be/abc", lyrics: LYRICS });
if (!nieuw.ok) throw new Error(nieuw.melding);
const id = nieuw.id;
let l = m.vindLiedje(id)!;
check("M7", "een nummer wordt bewaard, de link krijgt https://", l.titel === "Testnummer" && l.link === "https://youtu.be/abc" && l.regels.length === 5, l.link);
check("M8", "een nieuw nummer: 0 van 3 regels vertaald (kopje en witregel tellen niet)", l.vertaald === 0 && l.teVertalen === 3, `${l.vertaald}/${l.teVertalen}`);

const ok1 = m.bewaarRegel(id, 1, "Ovo je prva linija", "Dit is de eerste regel");
const ok3 = m.bewaarRegel(id, 3, "Ovo je druga linija", "Dit is de tweede regel");
l = m.vindLiedje(id)!;
check("M9", "een vertaling blijft per regel bewaard", ok1 && ok3 && l.vertaling[1] === "Dit is de eerste regel" && l.vertaling[3] === "Dit is de tweede regel" && l.vertaling[4] === "" && l.vertaald === 2);

check("M10", "klopt de regel niet meer (elders aangepast), dan wordt er niets overschreven",
  !m.bewaarRegel(id, 1, "Een andere regel", "fout") && !m.bewaarRegel(id, 99, "x", "fout") && !m.bewaarRegel(id, -1, "x", "fout") &&
  !m.bewaarRegel(id, 2, "", "op een witregel") && !m.bewaarRegel(id, 0, "[Refrein]", "op een kopje") && !m.bewaarRegel(999, 1, "x", "y") &&
  m.vindLiedje(id)!.vertaling[1] === "Dit is de eerste regel");
check("M11", "een te lange vertaling wordt geweigerd", !m.bewaarRegel(id, 1, "Ovo je prva linija", "x".repeat(regels.MAX_VERTALING + 1)));

// Regel erboven erbij, én een tikfout verbeteren in een andere.
const w1 = m.wijzigLiedje(id, { titel: "Testnummer", artiest: "Iemand", link: "", lyrics: "Nova linija\n[Refrein]\nOvo je prva linija\n\nOvo je druga linija\nOvo je prva linija" });
l = m.vindLiedje(id)!;
check("M12", "voeg je regels toe, dan verhuist de vertaling mee met haar regel",
  w1.ok && l.vertaling[2] === "Dit is de eerste regel" && l.vertaling[4] === "Dit is de tweede regel" && l.vertaling[0] === "", JSON.stringify(l.vertaling));
const w2 = m.wijzigLiedje(id, { titel: "Testnummer", artiest: "Iemand", link: "", lyrics: "Nova linija\n[Refrein]\nOvo je prva linija!\n\nOvo je druga linija\nOvo je prva linija" });
l = m.vindLiedje(id)!;
check("M13", "verbeter je een tikfout in een regel, dan blijft de vertaling staan", w2.ok && l.vertaling[2] === "Dit is de eerste regel", JSON.stringify(l.vertaling));

const tel = (t: string) => (sqlite.prepare(`select count(*) c from ${t}`).get() as { c: number }).c;
check("M14", "vertalen telt niet als voortgang: geen reviews, pogingen of kaarten",
  ["review_log", "attempts", "card", "srs", "study_sessions", "error_log"].every((t) => tel(t) === 0));

const { resetProgress } = await import("../src/lib/progress-reset");
resetProgress();
check("M15", "«voortgang wissen» laat je nummers en vertalingen staan", m.vindLiedje(id)?.vertaling[2] === "Dit is de eerste regel");

check("M16", "een nummer verwijderen haalt alleen dat nummer weg", (() => {
  const tweede = m.maakLiedje({ titel: "Tweede", artiest: "", link: "", lyrics: "jedan" });
  m.verwijderLiedje(id);
  return tweede.ok && !m.vindLiedje(id) && m.lijstLiedjes().length === 1;
})());

const breedte = Math.max(...results.map((x) => x.naam.length));
for (const x of results) console.log(`${x.ok ? "✓" : "✗"} ${x.punt.padEnd(4)} ${x.naam.padEnd(breedte)}${x.ok || !x.detail ? "" : "  → " + x.detail}`);
const mis = results.filter((x) => !x.ok);
console.log(`\n${results.length - mis.length} van ${results.length} geslaagd.`);
fs.rmSync(TMP, { recursive: true, force: true });
process.exit(mis.length ? 1 : 0);
