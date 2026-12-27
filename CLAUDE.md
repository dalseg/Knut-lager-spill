# For Claude

Knuts spill: rene HTML/JS-spill uten byggesteg. `main` publiseres direkte på GitHub Pages under `/Knut-lager-spill/` (stor K).

- Repoet er offentlig. Legg aldri inn etternavn, adresse, e-post, samtaler, opplastede filer eller bilder av ekte folk.
- Bruk relative stier. Ingen CDN eller eksterne skrifter: alt skal virke uten nett.
- Hver spillside laster `../felles/app.js` i `<head>`, før spillkoden. Den eier fullskjerm, tilbakesveip og pause (holder igjen `requestAnimationFrame`). Et sveip fra kanten skal aldri stoppe eller lukke spillet: det bruker opp et ekstra steg i historikken, og en husknapp vises i fire sekunder. Ikke legg `popstate`, `history.pushState` eller `beforeunload` i spillene.
- Nytt spill: egen mappe med `index.html`, forsidebilde 960×540 i `felles/forsider/`, lenke i `index.html` og navnet i `SKALL` i `sw.js`.
- Ikke endre `localStorage`-nøklene i et spill; da mister Knut fremgangen.
- Grensesnittet er på norsk og må virke stående på en Android-telefon og for et barn som ikke kan lese: store knapper og bilder.
- Rådata til kartet (`*.parquet`, `*.npz`) skal ikke inn i repoet. De hentes med `flyspill/kartkilder/hent.py` og `hoyde.py`.
