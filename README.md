# Knuts spill

Spill som Knut finner på, laget sammen med pappa og Claude. Alle kjører rett i nettleseren på mobil, nettbrett og PC, med berøring, tastatur eller Xbox-kontroll.

**Spill her:** https://dalseg.github.io/Knut-lager-spill/

| Spill | Mappe | Hva det er |
|---|---|---|
| Flygeren Knut | `flyspill/` | 3D-flyging over ekte Oslo, med oppdrag, fly og helikopter |
| Kokken Knut | `matlagingsspill/` | Finn ingredienser, lag mat og driv restaurant |
| Grr og det forheksete slottet | `heksespill/` | Tryllestav, formler og kosteskaft |
| Halvguden Kai | `halvgudspill/` | Seiling, ørneflyging og en øy som skal heves |
| Edderkopp-ormen | `edderkoppspill/` | Bosskamp på et tak i New York |
| Monsterfoten | `monsterspill/` | Fra én fot til kjempemonster, med krefter som smelter sammen, testversjon |
| Knuts Slåsskamp | `slaasspill/` | Slåssespill med elementer, testversjon |
| Spøkelsesklippene | `spokelsesspill/` | Åtte klipper med åtte bosser |

## Som app på Android

Åpne siden i Chrome eller Brave, trykk på de tre prikkene og velg «Installer app» eller «Legg til på startskjermen». Da får spillene eget ikon og går i fullskjerm.
Et sveip fra kanten stopper ikke spillet. Da vises en gul husknapp noen sekunder, og den fører til alle spillene. Fremgang lagres på enheten.

## Slik henger det sammen

- Ingen byggesteg: filene i `main` er det som vises på nettsiden (GitHub Pages).
- `index.html` er startsiden, `felles/app.js` gir alle spillene fullskjerm, pause og tilbakesveip, og `sw.js` gjør at spill man har åpnet, virker uten nett.
- `originaler/` i spillmappene er tegningene fra Gemini før de ble klippet ut.
- Prøv lokalt: `python3 -m http.server` i denne mappen, og åpne http://localhost:8000.

Se [LISENSER.md](LISENSER.md) for kilder og krediteringer.
