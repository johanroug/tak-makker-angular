# Designsystem

Designsystemet har 100 primitive tokens og 92 semantiske roller. Webpaletten deles af offentlige sider, demo og arbejdsrum. Webtilbud og PDFMake deler en selvstændig dokumentpalet.

## Find den rigtige fil

| Placering under `src/` | Ansvar |
| --- | --- |
| `styles/tokens/` | Konkrete Sass-værdier for farver, typografi, afstande, radier, skygger og breakpoints. `_index.scss` videresender de seks webmoduler med `@forward`. Dokumentpaletten har sin egen indgang. |
| `styles/themes/` | `_default.scss` udsteder CSS-roller på `:root`. Den inkluderer `_public.scss` til bl.a. hero-overlay, masker og marketingeffekter, `_workspace.scss` til bl.a. samtaleoverskrift og talefokus, og `_document.scss` til webtilbuddets papir, tekst og øvrige dokumentroller. |
| `styles/base/` | `_typography.scss` registrerer den selvhostede Inter-font. |
| `styles/components/` | `_focus.scss` og `_buttons.scss` tilbyder Sass-mixins. `_dialogs.scss` håndterer bl.a. scroll-lås, ramme, backdrop og lukkeknap for de native dialoger, der deler rammen. |
| `app/` | Angular-komponenternes stylesheets ejer komponenternes layout, lokale tilstande og responsive regler. |

### Globale indgange og lag

Angular indlæser `src/tailwind.css` og derefter `src/styles/styles.scss`. Sass-indgangen samler temaet og regler, der skal gælde på tværs af Angulars komponentgrænser. Rækkefølgen i filen er en del af kaskaden.

| Globalt stylesheet under `src/` | Ansvar |
| --- | --- |
| `tailwind.css` og `route-motion.scss` | Tailwind-indgang og ruteovergange. |
| `_public-pages.scss` | Fælles grundstyling for marketing og auth, herunder navigation, knapper, links, FAQ og fokus. Indlæser også typografimodulet fra `styles/base/`. |
| `_reference-design.scss` | Fælles regler for landing, auth og tilbudsboardet, som bruger Sass-mixins fra tilbudskomponenten. |
| `_marketing-showcases.scss` | Tværgående layout og placering af marketingsektioner og produktillustrationer. |
| `_workspace-design.scss` | Fælles fokus- og layoutregler for arbejdsrummet, dets undersider og dele af tilbudsboardet. |
| `styles/components/_dialogs.scss` og indlæste partials under `app/shared/components/` | Delt dialogramme samt målrettede regler for tilbudslinjer, mobilvisning, linjehandlinger, kravtjek og projektcomposer. De direkte imports står i `styles/styles.scss`. |

## Webpalet og temaskift

Farveværdierne ligger i `src/styles/tokens/_colors.scss`. Vælg en rolle efter dens funktion, så komponenten følger temaet.

| Formål | Roller i standardtemaet |
| --- | --- |
| Flader og tekst | `--color-background`, `--color-surface`, `--color-surface-subtle`, `--color-surface-hover`, `--color-input-surface`, `--color-text` og `--color-text-muted`. Brug `--color-border` til skillelinjer og `--color-border-control` til kanter, som gør kontroller tydelige. |
| Marineblå primærflader | `--color-primary` bruger `$navy` (`#243457`). Headeren og aktiv navigation har egne roller, `--color-header-background` og `--color-navigation-active`. |
| Handlinger | `--color-accent` bruger `$violet` (`#6d28d9`) sammen med `--color-action-hover` og `--color-action-pressed`. Fremhævede arbejdsrumshandlinger bruger `--color-workspace-action` (`#ff7417`), dens hover- og pressed-roller og `--color-on-workspace-action` til tekst. Brug de fælles `--color-action-disabled-*`-roller til deaktiverede handlinger. |
| Status og fokus | Brug `--color-{success,warning,error,info}-{surface,text}` som par. Brug `--color-focus` på lyse flader og `--color-focus-inverse` på mørke. |
| Brand, diagrammer og overlays | Behold brandrollerne til brand og diagramrollerne til serier. Brug `--color-on-primary-overlay` og `--color-on-primary-overlay-strong` på mørke flader og de særskilte backdrop-roller til dialog og billedfremviser. |

Ændr en primitiv værdi, når alle dens forbrugere skal følge med. Ændr koblingen i `themes/_default.scss`, når ændringen kun gælder én rolle. Eksempelvis kan du ændre violet på tværs af paletten via `$violet`, eller koble `--color-accent` til en anden primitiv og beholde `--color-chart-profit` på `$violet`. Opdatér samtidigt relevante hover-, pressed-, fokus- og tekstroller, så kontrast og tilstandsforskelle bevares.

Det overordnede tema ændres ved at opdatere de fælles roller på `:root`. Ved en senere temavariant kan et mere specifikt rodscope som `html[data-theme='…']` overskrive de samme roller efter standardtemaet. Gennemgå også afhængige roller, herunder `--color-chart-salary`, der bruger `--color-primary`. Dokumentrollerne følger deres egen palet.

## Skalaer og komponentstyling

| Skala | Brug |
| --- | --- |
| Typografi | 12, 14, 16, 20, 24, 32 og 48 px. Vægte 400, 600, 700 og 800. Linjehøjder 1,2 til overskrifter, 1,45 til kompakt tekst og 1,6 til brødtekst. Bevar rem- og clamp-tokens, hvor skalering er en del af adfærden. |
| Afstand og radier | Afstande 4, 8, 12, 16, 24 og 32 px. Radier 8, 12 og 16 px samt pill. `--space-workspace-gutter` er flydende. |
| Skygger | `--shadow-card`, `--shadow-menu` og `--shadow-dialog`. En fokusring har sin egen rolle. |
| Breakpoints | Offentlig smal visning op til 420 px (`$public-narrow-max`), auth op til 650 px (`$auth-max`), offentlig mobil/desktop ved 800/801 px (`$public-max`/`$public-min`) og arbejdsrum ved 900/901 px (`$workspace-max`/`$workspace-min`). |

Start i komponentens stylesheet. Genbrug CSS-roller til visuelle egenskaber og Sass-tokens til fx media queries. `@use` indlæser et modul med namespace i det aktuelle stylesheet. `@forward` gør værdier tilgængelige fra en fælles Sass-indgang. Importér kun de moduler, du bruger, og tilpas de relative stier til komponentens placering.

```scss
@use '../../../styles/tokens';
@use '../../../styles/components/focus';

.example-panel {
  background: var(--color-surface);
  color: var(--color-text);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-panel);
  padding: var(--space-panel-padding);
  box-shadow: var(--shadow-card);

  button:focus-visible {
    @include focus.ring(3px);
  }

  @media (max-width: tokens.$workspace-max) {
    padding: var(--space-panel-gap);
  }
}
```

På en mørk flade bruges `@include focus.ring(3px, var(--color-focus-inverse))`. De gratis værktøjer genbruger `buttons.compact-primary` til den kompakte knap.

Opret et nyt semantisk token, når et selvstændigt visuelt formål eller en interaktionstilstand skal kunne ændres uafhængigt. Genbrug en eksisterende primitiv værdi, hvis den dækker behovet. Tilføj først en ny primitiv værdi, når skalaen eller paletten mangler en værdi med et konkret formål. Dokumentér, hvor den bruges. Behold mål som `--workspace-width`, `--draft-footer-height` og illustrationers dimensioner hos deres ejer. Del adfærd via en mixin ved reelt genbrug. Brug global styling til dokumentroden, fælles grundstyling og regler, der kræver adgang på tværs af komponentgrænser.

## Dokumentpalet

`src/styles/tokens/document-palette.json` ejer otte farveværdier i `colors`. Feltet `pdf` knytter PDFMake-navne til de samme værdier. Eksempelvis peger `"copper": "accent"` på dokumentets accent. `OfferPdfService` får den konkrete værdi som `pdfDocumentColors.copper`, mens webtilbuddet bruger `var(--color-document-accent)`. Webtilbuddets sektionsnumre har rollen `--color-document-section-number` med deres egen dokumentnuance.

Redigér JSON-kilden og kør `npm run generate:document-palette`. Medtag de to genererede filer i ændringen:

- `src/styles/tokens/_document-palette.scss`, som `themes/_document.scss` indlæser med `@use`.
- `src/app/core/offers/document-palette.generated.ts`, som `OfferPdfService` importerer.

`npm run check:document-palette` sammenligner de genererede filer med kilden uden at skrive til dem.

## Stylingkontrol og undtagelser

`npm run check:style-colors` kontrollerer direkte farveliteraler i styles, templates og relevante TypeScript-deklarationer i `src` og `public`, inklusive PDF-koden. Den verificerer også dokumentpalettens genererede filer og kører som `prebuild`. Sæt nye faste webfarver i den centrale webpalet. Brugerens egne farvevalg behandles som runtime-data.

Baseline er tom. `scripts/style-colors-baseline.json` registrerer fire godkendte undtagelser, én forekomst af hver.

| Placering og kontekst | Værdi og formål |
| --- | --- |
| `src/index.html`, `content` | `#003b2d` til browserens PWA-temafarve. |
| `src/app/features/landing/landing.component.html`, `fill` | `#e9eadc` i brandillustrationen. |
| Samme landingtemplate, `stroke` | `#ff6908` i brandillustrationen. |
| `src/app/features/company-profile/company-profile.html`, `[value]` | `#302c26` som standardfarve for brugerens eget logo. |

## Afsluttende visuel kvalitetssikring

- Kontrollér kontrast og tastaturfokus på lyse og mørke flader, især header, navigation, auth, dialoger og billedfremviser. Gennemgå hover, pressed, selected og disabled, herunder tekst på orange handlinger.
- Kontrollér landingssidens hero-overlay, læsbarhed oven på foto og produktillustrationer på mobil og desktop.
- Se efter ombrydning og overløb i samtalen, tætte formularer og tilbudsboardet med lange danske tekster og flere linjer. Kontrollér scrolling og begge sider af de responsive grænser.
- Sammenlign det færdige webtilbud, print og en genereret PDF. Kontrollér dokumentfarver, tabelombrydning, sidestørrelser og sideskift. Brug eksisterende visuelle optagelser i `tmp/design-system/`, hvor de er tilgængelige.
