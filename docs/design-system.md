# Designsystem

## Struktur

| Placering | Ansvar |
| --- | --- |
| `src/styles/styles.scss` | Angulars globale Sass-indgangspunkt. Indlæser standardtemaet og de eksisterende globale moduler i den etablerede rækkefølge. |
| `src/styles/tokens/` | Konkrete farver, typografi, afstande, radier, skygger og responsive grænser. `_index.scss` eksponerer modulerne via `@forward`. |
| `src/styles/themes/_default.scss` | Semantiske roller og midlertidige kompatibilitetsnavne. |
| `src/styles/themes/_public.scss` | Offentlige roller og eksisterende visuelle varianter for marketing, illustrationer og autentifikation. Standardtemaet udsteder dem på dokumentroden. |
| `src/styles/themes/_workspace.scss` | Fælles tema for arbejdsrum og demo, inklusive navigation, projektvælger, abonnementsindikator og projektdetaljernes felter. |
| `src/styles/base/_typography.scss` | Registrering af projektets selvhostede Inter-font. |
| `src/styles/components/_focus.scss` | Fælles fokusmarkering for offentlige sider, auth og samtykkepanelet med et lokalt offset. |
| `src/styles/components/_buttons.scss` | Den kompakte primærknap, som begge gratis værktøjer bruger. |
| `src/tailwind.css` | Eksisterende globalt Tailwind-indgangspunkt. |
| Komponenternes stylesheets | Layout, positionering, lokal responsiv adfærd og komponentens egne visuelle regler. |

Marketing bruger fælles regler for knapper, links, FAQ og navigation. Login, registrering og de to gendannelsessider deler formularstyles i `login.scss`. Bevar disse kontrakter og træk flere styles ud, når flere komponenter faktisk deler dem. Globale regler, der krydser Angulars komponentgrænser, ligger fortsat i de etablerede moduler og samme indlæsningsrækkefølge. Tilføj Sass-moduler med `@use`, og brug `@forward` til et moduls offentlige indgang.

## Tokens og tema

Primitive tokens ejer konkrete værdier. Farverne står som Sass-variabler i `tokens/_colors.scss`. Samme konkrete farve skal kun have ét navn i den centrale palet. To næsten ens farver kan få hver sit navn, hvis begge er nødvendige for at bevare designet. Søg efter den eksisterende værdi, inden du tilføjer en ny.

Semantiske tokens beskriver en funktion, eksempelvis `--color-button-primary`, `--color-focus` og `--color-tab-active-indicator`. Brug rollebegreber for farver og funktionelle navne for typografi, afstande, radier og skygger. Navne skal give mening, selv hvis værdien ændres.

```scss
@use '../../../styles/tokens';

.example-panel {
  background: var(--color-surface);
  color: var(--color-text);
  padding: var(--space-panel-padding);
  border-radius: var(--radius-panel);

  @media (max-width: tokens.$workspace-max) {
    display: block;
  }
}
```

Tilpas stien i `@use` til stylesheetets placering. Brug Sass til fælles breakpoints, da almindelige CSS custom properties ikke kan bruges som breddegrænser i media queries. Behold enkeltstående containergrænser og dynamiske mål ved den komponent, der ejer adfærden.

### Skift den overordnede farvepalet

Redigér den primitive værdi i `tokens/_colors.scss`, hvis alle roller, der deler farven, skal følge med. Ret koblingen i `themes/_default.scss`, hvis kun en rolle skal ændres. Eksempelvis ændrer `--color-accent` standardaccenten på offentlige sider, mens `--color-workspace-action` styrer den orange handling i arbejdsrummet. Diagrammet har tre selvstændige serieroller.

Brug de fælles public-roller til nye sider. `_public.scss` bevarer farver, skygger og gradienter fra det eksisterende design, blandt andet kontrast i hero-overlay, loginformularens kant og fokustilstand og produktpreviewets illustration. Tilpas også de relevante varianter, hvis et tema skal ændre disse elementer. Landing og produktpreview bruger Sass-tokens til noget typografi, spacing og radius for at holde begge stylesheets inden for Angulars eksisterende komponentbudget. Farverne forbliver knyttet til CSS-roller.

Timeprisberegnerens resultatpanel og sliders følger `--color-primary`. Diagrammet bruger særskilte roller for løn, omkostninger og overskud. TypeScript beregner stadig procentstoppene ud fra indtastningen. Temaet ejer både diagramserier og farverne på valideringsbeskeder. Den primære flades svage overlay har en selvstændig rolle, så minimumsbeløbet kan fremhæves på et nyt tema.

Tilbudsskabeloner bruger de fælles flade-, kant- og knaproller. Word og Excel har egne dokumentroller og dæmpede varianter til beregnerens formatbadges. PDF-ikonerne følger den fælles accent. Dokumentpreviewets kant og trinnenes skillelinje bevarer deres eksisterende nuancer. Ved afsluttende konsolidering kan de sammenlignes med standardkanten. Sammenlign også den diskrete grønne kortskygge med den fælles blå kortskygge og valideringsnuancerne med de øvrige fejlroller.

Kandidater til senere konsolidering er de varme papirflader som `#fffaf3` og `#fffaf4`, de næsten hvide previewflader og de orange gradienter til handlinger. Sammenlæg kun farver, hvis den visuelle rolle, tilstand og kontrast er den samme.

Standardtemaets roller defineres på `:root`, også når en rolle kun bruges i arbejdsrummet. Det gør temaet til ejer af både offentlige og arbejdsrumsspecifikke værdier. En fremtidig variant kan overskrive rollerne på dokumentroden, eksempelvis via `html[data-theme='…']`. Sæt temavarianten på dokumentroden, så sammensatte roller og root-aliaser viderefører samme værdi gennem arven. Inline styles fra komponenter bør kun angive runtime-data som diagramprocenter og målte panelhøjder.

Arbejdsrum og demo deler baggrunds-, panel-, kontrol- og faneroller. Header og økonomisk total bruger arbejdsrummets primærfarve. Demoheaderen, navigationsskuffen og projektlistens mørke flader bruger `--color-workspace-deep-surface`, som bevarer den eksisterende dybe nuance. Ved en ny arbejdsrumspalet indstilles begge mørke roller på dokumentroden. Headerkontrollernes gennemsigtige flader, abonnementsikonet og projektfelternes neutrale kant og fokus kan justeres selvstændigt. Kandidater til konsolidering er de nærtliggende hvide overlays i header og navigationsskuffe og de forskellige lysegrønne flader i arbejdsrummets statusvisninger.

### Kompatibilitet og udfasning

- De 13 resterende `--site-*`-aliaser på `:root` er `bg`, `card`, `input`, `soft`, `hover`, `line`, `control-line`, `ink`, `muted`, `deep`, `accent`, `accent-hover` og `menu-shadow`. De bruges blandt andet i dialoger og øvrige endnu umigrerede sider. `--brand-shadow` bruges af ældre globale regler for tilbud, virksomhedsprofil og juridiske sider.
- De 20 resterende `--workspace-*`-aliaser på `app-shell` og `app-ai-demo` er `card`, `input`, `soft`, `line`, `control-line`, `ink`, `muted`, `accent`, `focus`, `deep`, `action`, `action-hover`, `warm`, `warm-ink`, `success`, `success-ink`, `radius`, `shadow`, `gutter` og `title`. De bruges blandt andet af samtalen, kladderækker, dialoger og arbejdsrummets øvrige ruter. `--workspace-width` er et layoutmål på samme scope.
- Skift til semantiske roller efterhånden som en produktflade migreres. Søg efter alle referencer, inklusive globale styles, inline CSS og TypeScript, inden et alias fjernes. Indfør ikke nye forbrugere af aliaserne.
- Arbejdsrummets ramme, projekter og demo er migreret i trin 4. Trin 5A flytter samtalepanelets header, flader, beskeder, avatarer, tidsangivelser og velkomsttilstande til centrale tokens.
- Trin 5B flytter composerens ramme, beskedfelt og knapper samt demoens eksempelvælger til centrale tokens. Send bruger arbejdsrummets handlingsfarver. Mikrofon og vedhæftning deler knapstyles, og fokusmarkeringen genbruger den fælles Sass-mixin. Placering, felthøjde og fallback for flerlinjet tekst styres fortsat i komponenten. Projektbilleder og øvrige statustilstande følger i trin 5C.
- Trin 5C flytter billedgalleri og billedfremviser til egne stylesheets. Billed- og talefejl deler fejlrollen. Samtalens indikatorer, talestatus og AI-feedback bruger temaroller med de eksisterende statusnuancer. Demoen deler AI-feedback med arbejdsrummet. Billedmål, scroll-snap og animationer styres fortsat i komponenterne.
- Trin 5D placerer samtaleheaderens abonnementsstyles i abonnementsindikatoren og panelets desktopplacering i projektdetaljerne. Arbejdsrum og demo deler samtalestyles og temaroller. `--chat-avatar-size` styrer avatarens bredde og beskedens gridkolonne lokalt. `--conversation-height` viderefører den målte højde, og `--project-image-grid-width` og `--usage-label-basis` styrer lokale layoutvarianter.

## Farvekontrol

`npm run check:style-colors` kontrollerer author-styles i `src` og `public`. Den kører også som `prebuild`. `npm run test:style-colors` kører scriptets tests. Kontrollen matcher CSS-deklarationer, style-attributter, bindings, inline Angular-styles, CSSOM-kald og relevante farvefelter i TypeScript. Den analyserer direkte literaler og udfører ikke applikationskode eller vilkårlig dataflowanalyse.

Paletfilen er godkendt til nye værdier. Den godkendte PDF-service er undtaget, fordi den bruger sin egen dokumentdefinition. SVG-illustration, PWA-metadata og brugerlogoets standardfarve er registreret som begrænsede undtagelser med en begrundelse og et antal. Selvstændige brandaktiver og manifestet ligger uden for kontrollens filformater. Behold farvevalg fra brugere og tredjepartsdata som runtime-data.

Baseline i `scripts/style-colors-baseline.json` registrerer eksisterende fund med sti, kontekst og farveværdi. Linjeforskydninger ændrer ikke nøglen. Fjern posten, når dens sidste forekomst forsvinder, eller sænk antallet ved delvis migrering. Ved en ny legitim undtagelse skal nøglen, det præcise antal og begrundelsen gennemgås. Kontrollen føjer aldrig selv forekomster til baseline.

## Visuel reference

Ved trin 1 blev skærmbilleder og beregnede styles optaget i Chromium på 1.440 × 900 og 390 × 844. Offentlige sider blev serveret fra den lokale produktionsbuild. Beskyttede ruter brugte lokale fixtures og mockede Supabase-svar. De lokale artefakter ligger under `tmp/design-system/`. Hovedoptagelserne er i `before` og `after`, og de supplerende tilstande er i `before-states` og `after-states`. Resultaterne ligger i `comparison.json` og `comparison-states.json`.

Trin 3 udvider referencen for de gratis værktøjer til bredderne 320, 390, 768 og 1.440 px. De lokale optagelser og beregnede styles ligger i `step3-before` og `step3-after` under samme mappe. Sammenligningen kan læses i `comparison-step3.json`.

Trin 4 bruger de samme bredder til arbejdsrum og demo. Lokale projektfixtures med mockede projektsvar dækker blandt andet lange titler, projektvalg, faner og redigering. Sammenligningen ligger under `tmp/design-system/` sammen med optagelserne.
