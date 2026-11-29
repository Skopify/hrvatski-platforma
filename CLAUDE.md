# Projectregels

Dit project bouwt een Kroatisch-leerplatform om volgens `docs/REBUILD-SPEC.md`.
Lees die spec vóór elke taak — en §12 het eerst, want daar staat wat er al beslist is.

## Harde regels

- Content is DATA (`content/*.json`), nooit hardcoded in componenten.
- Het SRS-algoritme is FSRS via `ts-fsrs`. Nooit zelf schrijven of aanpassen.
- Alle secties lezen en schrijven dezelfde knowledge state. Geen aparte voortgang per sectie. Sinds de accounts is die state **per gebruiker**: elke gebruiker heeft een eigen database (`data/gebruikers/<id>/hrvatski.db`) en `db` geeft zonder ingelogde gebruiker een fout. Voortgang van de ene gebruiker is nooit zichtbaar voor een andere. De schrijfsectie is de uitzondering die de regel bevestigt: `schrijfwerk` bewaart tekst, geen kennis, en gaat daarom niet mee met «voortgang wissen». Hetzelfde geldt voor `liedje` (nummers met eigen vertaling).
- Kroatische content wordt NOOIT aan de gebruiker getoond zonder de validatiepoorten uit §7. (Wat de gebruiker zelf plakt, zoals songteksten in Muziek, is geen platformcontent: die wordt alleen aan hemzelf teruggetoond, met de melding dat hij niet nagekeken is, en voedt de kennislaag niet. Zet zelf nooit songteksten in de repo.)
- Nooit een oefening genereren met woorden die niet in `known_set` zitten, tenzij het doel woordenschat is.
- Uitleg is in het Nederlands, doeltaalvoorbeelden in het Kroatisch (standaardkroatisch, geen Servische varianten). `npm run check:taal` bewaakt dat; nieuwe content draait daar doorheen vóór ze op het scherm komt.
- Feedback bij fouten escaleert: hint → keuze → antwoord + uitleg. Nooit meteen het antwoord.
- Elke wijziging aan het datamodel van de voortgang gaat via een migratie (`accounts.db` heeft zijn eigen, kleine versie in `src/lib/accounts/store.ts`); bestaande review-historie mag nooit verloren gaan.
- **Modulestatus volgt uit prestatie, nooit uit zelfinschatting.** Het curriculum is compleet van nul tot eind; het pad erdoorheen mag kort zijn waar de leerder sterk is. Dat is niet hetzelfde.
- **Een meting die iets niet weet, zegt dat.** Onbekende woorden tellen nooit stilzwijgend als bekend, en een getal op het scherm belooft niet meer dan het waarmaakt.

## Werkwijze

- Werk één fase uit §10 per keer. Vraag om bevestiging voordat je aan de volgende begint.
- Schrijf voor elke fase eerst de acceptatietest, dan de implementatie.
- Bij twijfel over Kroatische grammatica: markeer het item voor menselijke review, verzin niets.

## Database

- **Geen enkel script schrijft naar `data/hrvatski.db` zonder eerst een kopie te maken.** Niet alleen migraties — ook `seed`, en elk toekomstig script dat de database aanraakt. Gebruik `backupDatabase()` uit `src/lib/db/backup.ts`; die houdt de laatste vijftien kopieën in `data/backups/` en ruimt de rest op.
  Het onderscheid "migraties veranderen het schema, de rest alleen content" houdt geen stand: de seed verwijdert rijen (verouderde vormen, mét hun SRS-toestand), en een bug daarin is zonder kopie niet terug te draaien. Het reviewlogboek is het enige hier dat je niet kunt terugverdienen door harder te studeren.
- **Migreer nooit vanuit de draaiende applicatie.** `src/lib/db/index.ts` zet een bestaande database alleen op als hij nog niet bestaat; loopt hij achter, dan weigert de server te starten en verwijst hij naar `npm run migrate`. Dat is geen voorzichtigheid maar ervaring: toen de migratie bij het openen draaide, hoefde er alleen een bestand veranderd te worden om een draaiende dev-server het schema van de echte leerhistorie te laten omgooien, zonder back-up.
- Een migratie die gedraaid heeft, verandert nooit meer. Wil je iets anders, schrijf een nieuwe.

## Node

Gebruik `/usr/local/bin/node` (v20.11.1). De Homebrew-node op het pad is stuk (ontbrekende icu4c 73); `~/.zprofile` zet hem er via `brew shellenv` vóór. `start.command` zoekt zelf een werkende node.

## Commando's

| | |
|---|---|
| `npm run dev` | ontwikkelserver |
| `npm run migrate` | openstaande migraties voor élke database (oude installatie, sjabloon, elke gebruiker), elk met back-up vooraf |
| `npm run seed` | content-JSON → élke database (idempotent); bouwt bij een nieuwe installatie het sjabloon |
| `npm run gebruiker -- lijst` | accounts beheren vanaf de terminal (wachtwoord resetten, verwijderen); vooraf een kopie |
| `npm run check:muziek` | sectie Muziek: regels, vertaling per regel bewaren, niets naar de leerhistorie |
| `npm run check:accounts` | accounts, sessies en gescheiden voortgang (39 tests) |
| `npm run check:accounts:http` | dezelfde garanties door de echte server met cookies (vraagt eerst `npm run build`) |
| `npm run check` | nakijklogica |
| `npm run check:content` | contentvalidatie |
| `npm run check:taal` | het Kroatisch zelf: spelling, voorzetsel+naamval, servismen |
| `npm run check:verhalen` | validatiepoorten per verhaal: lengte, dekking, nieuwe woorden |
| `npm run lexicon -- 18` | welke woorden er na les 18 beschikbaar zijn om mee te schrijven |
| `npm run gloss -- <slug>` | glossen voorstellen voor een verhaal |
| `npm run check:fase0` | acceptatietests Fase 0 |
| `npm run check:fase05` | acceptatietests Fase 0.5 (escalerende feedback) |
| `npm run check:fase1` | acceptatietests Fase 1 (woordenschat) |
| `npm run check:fase15` | acceptatietests Fase 1.5 (plaatsingstoets) |
| `npm run check:beveiliging` | geheimen, back-up vóór schrijven, hostcontrole, koppen, invoergrenzen |
| `npm run typecheck` | TypeScript zonder te bouwen |
| `npm run check:lan` | koppelen en de poortwachter voor telefoon en iPad: niets door zonder koppeling |
| `npm run check:responsive` | telefoon en iPad: aanraakmaten, geen 100vh, manifest, iconen, tabbalk |
| `npm run icons` | app-iconen voor het beginscherm opnieuw tekenen |
| `npm run audit:prod` | bekende kwetsbaarheden in de productieafhankelijkheden |
| `npm run app:maak` | maakt `Hrvatski.app` (één klik: start alles, opent Safari, zet zichzelf uit) |
| `npm run check:levenscyclus` | starten en stoppen: nooit te vroeg, nooit iets uitzetten dat we niet startten |
| `npm run check:gesprek` | acceptatietests gespreksbot (BETA): taalpoorten, lexicon, niets naar de leerhistorie |
| `npm run check:freq` | validatiepoorten kernwoordenschat |
| `npm run codes` | grammaticacodes + dekking van het curriculum |
| `npm run zin-ids` | vaste id's op verhaalzinnen |
| `npm run patch` | contentwijzigingen uit `content/patch-*.json` |
| `npm run nakijk-oogst` | wat de moedertaalspreker heeft afgekeurd of betwijfeld |
| `npm run proef:schrijven` | de tien schrijfopdrachten doorlopen als leerder |
| `npm run proef:platform` | alle secties end-to-end, op een kopie van de database |

## Geheimen

`azure.env` staat in de repo-map en is gitignored. De repo is **openbaar**. Nooit committen, nooit in de chat echoën, nooit naar een tweede bestand kopiëren.
