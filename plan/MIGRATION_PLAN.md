# CSS Modules Migratie — Universeel plan

## Toolkit repo-structuur

Het plan wordt ingericht als een herbruikbare toolkit-repo. Via een symlink worden de commands beschikbaar in elk project, zonder ze per project te hoeven kopiëren.

### Repo-structuur

```
css-modules-migration/
├── README.md
├── plan/
│   ├── MIGRATION_PLAN.md          ← het volledige migratieplan (dit bestand)
│   ├── conventions.md             ← CSS conventions samengevat (snel naslagwerk)
│   └── error-handling.md         ← foutafhandeling protocol
├── .claude/
│   └── commands/
│       ├── migrate-project.md     ← /migrate-project (volledige migratie: scan → fasen → cleanup)
│       └── css-scan.md            ← /css-scan (alleen de projectscan uitvoeren)
└── templates/
    ├── style.module.scss          ← leeg CSS module-bestand als startpunt
    ├── component.test.tsx         ← Jest-test template voor een gemigreerd component
    └── types/
        └── layout.ts              ← TypeScript type voor layoutClassName
```

### Symlink-aanpak

De commands uit de toolkit worden globaal beschikbaar via een symlink naar `~/.claude/commands/`:

```bash
# Eenmalig instellen (vanuit de toolkit-repo):
ln -s "$(pwd)/.claude/commands/migrate-project.md" ~/.claude/commands/migrate-project.md
ln -s "$(pwd)/.claude/commands/css-scan.md" ~/.claude/commands/css-scan.md
```

Daarna is in elk project `/migrate-project` beschikbaar, ongeacht in welke map je werkt.

### Command-inhoud

**`migrate-project.md`** bevat de volledige migratie-instructies voor Claude:
- Verwijst naar `MIGRATION_PLAN.md` voor het volledige plan
- Instrueert Claude om de scan, dry run en fasen te doorlopen
- Bevat de branch-strategie, communicatieprotocol en foutafhandeling als inline-instructies

**`css-scan.md`** voert alleen de projectscan uit:
- Scant het project op afwijkingen van het standaardplan
- Genereert de dependency-analyse en fase-indeling
- Rapporteert bevindingen aan de gebruiker zonder te migreren

### Gebruik

```bash
# In een projectrepo:
/migrate-project        # Volledige migratie: scan → dry run → fasen

# Of alleen de scan:
/css-scan               # Alleen scannen en faseplanning genereren
```

---

## Context

Dit plan beschrijft de stap-voor-stap migratie van een React-project van globale SCSS naar CSS Modules. Het is bedoeld als universeel migratieplan dat voor elk `@uncinc`-frontend project gevolgd kan worden.

**Huidig patroon (te vervangen):**
Componenten hanteren een BEM-achtige naamconventie met de componentnaam als prefix (bijv. `.ArticleOverview__title`). Omdat CSS niet gescoopt is, moeten selectors genest worden onder de componentnaam en mogen parent-componenten child-component styles overschrijven via descendant-selectors (bijv. `.ThemeTags .Tag { }`).

**Doel:** Migreren naar CSS Modules voor echte stijl-scoping, het elimineren van cascade-gebaseerde overrides, en een duidelijke component-API grens afdwingen:
- **Layout** (van buiten via `layoutClassName`): display, flex, position, z-index, overflow, margin
- **Visuele styling** (alleen binnen het component via variant props): kleuren, fonts, font-size, padding, border, background

De kitchen-sink (`@uncinc/uncinc-react-kitchen-sink`) krijgt een **apart migratieplan** later. Tussentijds worden project-level wrapper-componenten gemaakt.

---

## Huidige klassenaampatronen

**Root div (oud):**
```tsx
<div className="ArticleOverview"> // hard-coded string
// of
<div className={c('ArticleOverview', className)}> // met className prop
```

**BEM children (oud):**
```tsx
<div className="ArticleOverview__title">
<ul className="ArticleOverview__tags">
```

**CSS nesting (oud — nodig omdat het niet gescoopt is):**
```scss
.ArticleOverview {
  .Button { margin-left: auto; }  // parent overschrijft child
  &__title { font-size: 2rem; }
  &__tags { display: flex; }
}
```

---

## Nieuwe CSS conventions

### 1. Classnames-import

Gebruik altijd `cx` als alias voor de `classnames` package. Nooit string concatenatie of template literals voor het combineren van class-namen:

```tsx
import cx from 'classnames';

// Correct
<div className={cx(styles.component, layoutClassName)} />
<button className={cx(styles.base, variantClasses[variant], layoutClassName)} />
cx(styles.component, loading && styles.isLoading)

// Fout
<div className={`${styles.component} ${layoutClassName}`} />
<div className={styles.component + ' ' + layoutClassName} />
```

### 2. Bestandsnaam
`style.scss` → `style.module.scss`

### 2. Root classname: `component` of `base`

**Geen varianten** → root krijgt `.component`:
```tsx
// Oud
<div className="ArticleOverview">

// Nieuw
import styles from './style.module.scss';
<div className={styles.component}>
```

**Base + Variant patroon** → basis krijgt `.base`, elke variant krijgt `.component` + variantnaam:
```tsx
// Basis + variant in één component
<button className={cx(styles.base, variantClasses[variant], layoutClassName)} />

// style.module.scss:
.base { /* gedeelde basis-styling voor alle varianten */ }
.componentPrimary { background: var(--primary); color: white; }
.componentInverted { background: transparent; border: 2px solid var(--primary); }
```

De namen zijn identiek in elk CSS module-bestand, maar CSS Modules scopet ze per bestand. Geen prefixes meer nodig.

### 3. Geen BEM prefix meer, geen nesting voor scoping
```scss
/* Oud */
.ArticleOverview {
  &__title { font-size: 2rem; }
  &__tags { display: flex; gap: 1rem; }
  .Button { margin-left: auto; } /* override van child — verboden */
}

/* Nieuw (style.module.scss) */
.component {
  /* styles voor root */
}

.title {
  font-size: 2rem;
}

.tags {
  display: flex;
  gap: 1rem;
}
/* .Button override hier: NIET meer doen */
```

Nesting is nog steeds OK voor pseudo-classes, media queries en echte child-elementen binnen hetzelfde component:
```scss
.component {
  &:hover { ... }
  @media #{$tablet} { ... }
}
```

### 4. `layoutClassName` prop (vervangt `className`)
De `className` prop wordt vervangen door `layoutClassName`. Hiermee kan een parent uitsluitend layout-properties meegeven:

**Toegestaan via layoutClassName:**
- `display`, `flex`, `flex-direction`, `align-items`, `justify-content`, `flex-shrink`, `flex-grow`, `flex-wrap`
- `margin` (en varianten: `margin-top`, `margin-left: auto`, etc.)
- `position`, `top`, `right`, `bottom`, `left`, `z-index`, `overflow`

**Niet toegestaan via layoutClassName** (alleen binnen component):
- `padding`, `color`, `background`, `font-size`, `font-weight`, `font-family`, `border`, `border-radius`, `opacity`

**Implementatie:**
```tsx
interface ComponentProps {
  layoutClassName?: string;
}
const MyComponent = ({ layoutClassName }: ComponentProps) => (
  <div className={cx(styles.component, layoutClassName)}>
    ...
  </div>
);

// Parent (alleen layout):
<MyComponent layoutClassName={styles.overviewLayout} />

// Parent CSS module:
.overviewLayout {
  display: flex;
  margin-top: 2rem;
}
```

### 5. Z-index conventie — geen magische waarden meer

Vervang willekeurige z-index waarden (bijv. `z-index: 999`) door een expliciete stacking context-aanpak:

**Regel:**
- De parent-component die de stacking context beheert krijgt `position: relative; z-index: 0`
- Elk child dat erboven moet liggen krijgt een sequentieel getal: `z-index: 1`, `z-index: 2`, `z-index: 3`, etc.
- Z-index mag **alleen** gebruikt worden:
  1. **Genest** — binnen de stacking context van de eigen component
  2. **Via `layoutClassName`** — als een parent een kind op een specifieke laag moet plaatsen

```scss
/* Oud */
.overlay { z-index: 999; }
.backdrop { z-index: 100; }

/* Nieuw — z-index children GENEST binnen de stacking context parent */
.component {
  position: relative;
  z-index: 0; /* stacking context */

  .backdrop { z-index: 1; }
  .overlay { z-index: 2; }
}
```

Dit is de **uitzondering op de "geen nesting"-regel**: z-index waarden op children worden altijd genest binnen de parent die de stacking context beheert. Zo is direct zichtbaar welke waarden bij welke context horen.

Platte z-index selectors buiten een stacking context parent zijn een fout:
```scss
/* FOUT — z-index staat los van zijn stacking context */
.component { position: relative; z-index: 0; }
.backdrop { z-index: 1; } /* ← hoort genest te staan */
```

### 6. Variant props (vervangt CSS overrides)
Visuele variaties worden expliciete props op het component. Componenten met varianten gebruiken het **Base + Variant patroon** (`.base` + `.componentVariantNaam`):

```tsx
// Oud (parent override):
// ThemeTags/style.scss: .ThemeTags .Tag { background-color: var(--theme-color); }

// Nieuw (variant prop op Tag):
<Tag variant="theme" />
<Tag variant="label" />

// Tag/style.module.scss:
.base { /* gedeelde basis voor alle Tag-varianten */ }
.componentTheme { background-color: var(--theme-color); border-radius: 5rem; }
.componentLabel { background-color: var(--grey-19); border-radius: 1rem; }

// Tag/index.tsx:
const variantClasses: Record<TagVariant, string> = {
  theme: styles.componentTheme,
  label: styles.componentLabel,
};
<div className={cx(styles.base, variantClasses[variant], layoutClassName)} />
```

---

## Kitchen-sink: Tussentijdse wrapper-strategie

Omdat de kitchen-sink een apart migratieplan krijgt, maakt elk project **project-level wrappers** voor de kitchen-sink componenten die variant props nodig hebben.

**Patroon:**
```tsx
// src/components/Button/index.tsx (project-level wrapper)
import { Button as KitchenSinkButton } from '@uncinc/uncinc-react-kitchen-sink';
import styles from './style.module.scss';
import cx from 'classnames';

type ButtonVariant = 'primary' | 'inverted' | 'donation' | 'submit';

interface ButtonProps {
  variant?: ButtonVariant;
  layoutClassName?: string;
}

const Button = ({ variant = 'primary', layoutClassName, ...props }: ButtonProps) => (
  <KitchenSinkButton
    className={cx(styles.component, styles[variant], layoutClassName)}
    {...props}
  />
);
```

```scss
/* src/components/Button/style.module.scss */
.component { /* basis */ }
.primary { background-color: var(--primary); color: var(--white); }
.inverted { background-color: transparent; border: 2px solid var(--primary); }
```

**Welke kitchen-sink componenten typisch een wrapper krijgen:**
`Button`, `Icon`, `Tag`, `Bubble` — afhankelijk van het project (volgt uit de projectscan)

---

## Additionele migratieregels

### State-klassen altijd via `styles.*`

State-based klassen (`is-loading`, `is-open`, `has-error`, `active`) mogen niet als string in JSX staan. Converteer altijd naar CSS module classes:

```tsx
// Oud
cx('Button', { 'is-loading': loading, 'is-open': open })

// Nieuw
cx(styles.component, loading && styles.isLoading, open && styles.isOpen)
```

```scss
/* style.module.scss */
.isLoading { opacity: 0.5; cursor: wait; }
.isOpen { display: block; }
```

Scan bij elke migratie of het component state-klassen als strings gebruikt. Dit geldt ook voor klassen die vanuit JavaScript worden toegevoegd via `element.classList.add('is-open')` — die moeten dan worden: `element.classList.add(styles.isOpen)`.

---

### TypeScript-typing voor variant classes — lookup-object

Gebruik een expliciete lookup-map in plaats van `styles[variant]` direct. Dit is type-safe zonder type assertions:

```tsx
type ButtonVariant = 'primary' | 'inverted' | 'donation';

const variantClasses: Record<ButtonVariant, string> = {
  primary: styles.componentPrimary,
  inverted: styles.componentInverted,
  donation: styles.componentDonation,
};

const Button = ({ variant = 'primary', layoutClassName }: ButtonProps) => (
  <button className={cx(styles.base, variantClasses[variant], layoutClassName)} />
);
```

Voordeel: TypeScript controleert dat alle varianten in de map staan. Als je een variant toevoegt aan het type maar vergeet hem in de map, geeft TypeScript een fout.

---

### `:root`-definities in component-bestanden → naar `main.scss`

Als een component-SCSS-bestand `:root { --mijn-var: waarde; }` definieert, wordt die definitie na CSS modules-migratie lokaal gescoopt en is hij niet meer globaal beschikbaar. Verplaats zulke definities altijd naar `main.scss`:

```scss
/* style.module.scss — FOUT na migratie */
:root {
  --card-shadow: 0 2px 8px rgba(0,0,0,0.1); /* ← wordt lokaal gescoopt */
}

/* main.scss — correct */
:root {
  --card-shadow: 0 2px 8px rgba(0,0,0,0.1); /* ← blijft globaal */
}
```

Scan bij de projectscan (Fase 0) alle component-SCSS-bestanden op `:root`-definities en verplaats ze.

---

### Inline `<style>` tags met API-gedreven waarden → CSS custom property

Als een component een inline `<style>` tag gebruikt met een dynamische selector op basis van een API-waarde (bijv. een `partnerSlug` of `color` uit een CMS), kan dit niet naar een vaste variant set worden gemapped.

**Oplossing:** vervang de inline `<style>` tag door een CSS custom property via het `style` attribuut:

```jsx
// Oud — inline style tag met dynamische selector
<style>{`.Bubble.${className} { background-color: #${color}; }`}</style>
<div className={`Bubble ${className}`}>

// Nieuw — CSS custom property
<div className={cx(styles.component, layoutClassName)} style={{ '--bubble-color': `#${color}` }}>
```

```scss
/* style.module.scss */
.component {
  background-color: var(--bubble-color);
}
```

De inline `<style>` tag en de aparte `className`-prop vervallen daarmee volledig.

---

### Meerdere component-exports uit één bestand

Als één `index.tsx` meerdere componenten exporteert die elk een eigen root-class nodig hebben, krijgt elke component een unieke classname in `style.module.scss`. Gebruik het Base + Variant patroon of benoem ze expliciet:

```scss
/* style.module.scss */
.component { /* PrimaryButton root */ }
.groupComponent { /* ButtonGroup root */ }
```

Als de componenten voldoende complex zijn, is splitsen naar aparte bestanden (elk met eigen `style.module.scss`) de voorkeur boven meerdere root-classes in één module-bestand.

---

## Aandachtspunten bij elke migratie

### @keyframes in component SCSS-bestanden
`@keyframes` in een CSS module worden lokaal gescoopt (naam wordt gehashed). Regels:
1. Definieer en gebruik `@keyframes` altijd **in hetzelfde module-bestand**
2. Als een keyframe hergebruikt moet worden → zet hem in `main.scss` als global
3. Nooit een keyframe-naam als string doorgeven aan JavaScript

### `:global()` als tijdelijke transitiebrug
Zolang de kitchen-sink nog globale CSS gebruikt, kun je die binnen een CSS module targeten via `:global()`. Dit is **uitsluitend tijdelijk** — markeer altijd met een TODO:

```scss
.component {
  /* TODO: verwijder :global() zodra kitchen-sink gemigreerd is */
  :global(.Button) {
    display: flex; /* alleen layout — nooit visuele styling */
  }
}
```

### SCSS `@import` → `@use` (modernisering)
Vervang verouderde `@import 'assets/variables'` bij elke migratie naar `as v` / `as m`. Doe dit **alleen voor bestanden die je in die fase migreert** — geen retroactieve sweep door het hele project. Bestanden die nog niet gemigreerd zijn, worden bijgewerkt zodra ze aan de beurt zijn. Gebruik expliciete namespaces:
```scss
@use 'assets/variables' as v;
@use 'assets/mixins' as m;
```

Variabelen en mixins krijgen daardoor een namespace-prefix — de herkomst is direct duidelijk:
```scss
/* Oud */
color: $color--primary;
@include get-spacer(4);

/* Nieuw */
color: v.$color--primary;
@include m.get-spacer(4);
```

### Theming-systemen
Als een project class-gebaseerde theming gebruikt (bijv. `.theme--naam` op een root-element), werkt dit niet meer met CSS Modules scoping. **Oplossing:** CSS custom properties per theme:

```scss
/* global themes.scss */
:root { --color-primary: #006068; }
[data-theme="variant"] { --color-primary: #somecolor; }

/* component style.module.scss */
.component { color: var(--color-primary); /* wisselt per theme */ }
```

Zet de root-class om naar een `data-theme` attribuut op het root-element. Dit is de **zwaarste stap** en doe je als laatste in elke fase.

---

## SCSS variabelen-regel (geldt voor elk bestand)

Bij het migreren van elk SCSS bestand: **vervang hardcoded waarden door bestaande variabelen waar mogelijk.**

**Typisch beschikbare variabelen (controleer per project, via `@use 'assets/variables' as v`):**
- Breakpoints: `v.$mobile`, `v.$tablet`, `v.$normal`, `v.$wide`, `v.$mobile-only`, etc.
- Kleuren: CSS custom properties via `:root` (`var(--primary)`, `var(--black)`, etc.)

**Mixins (via `@use 'assets/mixins' as m`):**
- Spacing: `m.get-spacer(4)`
- Typografie: `m.text--small()`, `m.font--primary()`, etc.

**Werkwijze per bestand:**
1. Loop alle hardcoded waarden langs (px-waarden, kleuren, font-sizes)
2. Zoek of de waarde overeenkomt met een bestaande variabele of `get-spacer()` uitkomst
3. **Overeenkomst gevonden** → vervang door de variabele
4. **Geen overeenkomst** → laat de waarde staan met een comment:
   ```scss
   font-size: 1.3rem; /* Uitzondering: geen variabele beschikbaar */
   ```

**Z-index:** nooit als variabele — altijd via de z-index stacking context conventie (zie sectie 5).

---

## Git-branchingstrategie

Eén centrale feature branch aftakken vanaf `develop`, daarna per fase een aparte branch vanaf die centrale branch:

```
develop
└── css-modules-migration                              ← centrale feature branch (eenmalig, vanaf develop)
    ├── css-modules-migration/phase-0-scan
    ├── css-modules-migration/phase-0-dry-run
    ├── css-modules-migration/phase-1-leaf-components
    ├── css-modules-migration/phase-2-kitchen-sink-wrappers
    ├── css-modules-migration/phase-3-composite-components
    ├── css-modules-migration/phase-4-implementations
    └── css-modules-migration/phase-5-cleanup
```

**Claude maakt de branches zelf aan** als onderdeel van het migratieproces:

```bash
# Eenmalig bij de start (door Claude):
git checkout develop
git pull
git checkout -b css-modules-migration

# Bij elke fase (door Claude, voorbeeld fase 1):
git checkout css-modules-migration
git pull
git checkout -b css-modules-migration/phase-1-leaf-components

# ... migratie uitvoeren ...

# Na afronding fase (door Claude):
git push -u origin css-modules-migration/phase-1-leaf-components
# → Claude vraagt de gebruiker de PR te openen:
#   css-modules-migration/phase-1-leaf-components → css-modules-migration
```

**Werkwijze — Claude vraagt altijd toestemming voor git-acties:**

```
Claude: "Mag ik de centrale branch css-modules-migration aanmaken vanaf develop?"
Gebruiker: ja
Claude: [maakt branch aan]

Claude: "De scan is klaar. Mag ik beginnen met de dry run op branch
         css-modules-migration/phase-0-dry-run?"
Gebruiker: ja
Claude: [maakt branch aan, voert dry run uit]

Claude: "Dry run geslaagd. Faseplanning: [overzicht].
         Mag ik doorgaan met Fase 1?"
Gebruiker: ja / of: "sla component X over"
Claude: [controleert branchstatus — zie hieronder, maakt fase-branch aan, migreert]

Claude: "Fase 1 klaar. Branch gepusht. MR-beschrijving:

         **Titel:** CSS Modules migratie — Fase 1: leaf-componenten

         **Wat is er gedaan?**
         - [ComponentA]: style.scss → style.module.scss, className → styles.component,
           BEM-prefix verwijderd, className prop → layoutClassName
         - [ComponentB]: idem, plus z-index 999 omgezet naar stacking context (0/1/2)
         - ...

         **Hoe testen?**
         1. Checkout branch css-modules-migration/phase-1-leaf-components
         2. yarn start → controleer visueel dat de gemigreerde componenten er identiek uitzien
         3. yarn test → alle Jest tests groen
         4. DevTools → root-elementen tonen scoped classes (bijv. ArticleMetadata_component__abc12)

         **Let op bij review:**
         - Controleer dat er geen descendant-selectors op externe component-klassen zijn
         - Controleer dat layoutClassName correct doorgegeven wordt

         Kun je de MR aanmaken en reviewen?"
Gebruiker: [opent MR — reviewt — merget op eigen tempo]
Gebruiker: "ga verder met fase 2"
Claude: [controleert branchstatus — zie hieronder]
```

**Branchstatus checken voor elke nieuwe fase:**

Voordat Claude een nieuwe fase-branch aanmaakt, controleert hij:
```bash
git branch -a | grep css-modules-migration
```

Dan vraagt Claude aan de gebruiker:
> "De vorige fase-branch (`css-modules-migration/phase-1-leaf-components`) bestaat nog — is die al gemerged in `css-modules-migration`?
> - **Ja, gemerged** → ik tak af vanaf de bijgewerkte `css-modules-migration`
> - **Nog niet gemerged** → ik tak af vanaf de vorige fase-branch zodat we niet hoeven te wachten"

Op basis van het antwoord kiest Claude de juiste basis voor de nieuwe branch.

**Toestemming vereist voor:**
- Branch aanmaken
- Commits (ook tussentijdse)
- Pushen naar remote
- MR aanmaken via `glab`
- Starten van een nieuwe fase

**Geen toestemming nodig voor:**
- Bestanden lezen en doorzoeken
- Bestanden migreren (SCSS, TSX)
- Tests schrijven
- TypeScript-fouten fixen
- `yarn test` draaien

- De gebruiker beheert zelf de MR-review en merge — Claude geeft aan wanneer de MR open kan

**Aan het einde:** één PR van `css-modules-migration` → `develop`.

---

## Migratiefasen

### Fase 0: Voorbereiding

**Build config:**
Controleer of de build tool `.module.scss` ondersteunt. Bij `@uncinc/react-scripts` is dit al aanwezig. Bij andere build tools: zoek naar `sassModuleRegex` of `css-loader modules` configuratie. Pas aan indien nodig.

**Setup:**
- [ ] Definieer TypeScript type voor `layoutClassName`:
  ```ts
  // src/types/layout.ts
  export type LayoutClassName = string;
  ```
- [ ] Schrijf een stylelint-regel die descendant-selectors op externe component-klassen verbiedt
- [ ] Maak de project-level wrappers voor kitchen-sink componenten (volgt uit de scan)

---

### Fase 0: Projectscan — verplicht vóór elke migratie

Het plan gaat uit van een standaard setup. Scan het project op **afwijkingen van die standaard** — dingen waar het plan géén antwoord op heeft. Meld alleen wat niet past; standaard BEM/SCSS patronen hoef je niet te melden.

**Wat is de standaard (en dus géén melding nodig):**
- Colocated `style.scss` per component
- BEM-achtige class-naamgeving met componentnaam als prefix
- SCSS variabelen en mixins in `src/styles/assets/`
- Global CSS in `main.scss`
- `@uncinc/uncinc-react-kitchen-sink` als externe component-library
- `@import 'assets/variables'` (verouderd maar bekend — wordt omgezet naar `@use`)
- `@keyframes` in component-bestanden (bekend — wordt lokaal gescoopt)
- Class-gebaseerde theming met descendant-selectors (bekend — wordt omgezet naar CSS custom properties)
- Descendant-selectors op kitchen-sink classes (bekend — wordt opgelost via variant props of wrappers)
- Bootstrap (of andere CSS framework) utility classes in JSX — deze blijven globaal, geen migratie nodig, geen vraag stellen

**Scan wél op deze afwijkingen:**

| # | Wat te scannen | Waarom het plan hier geen antwoord op heeft |
|---|---|---|
| 1 | CSS-in-JS (styled-components, emotion, stitches) gemengd met SCSS | Heeft een volledig andere migratieaanpak nodig |
| 2 | Tailwind utility classes in JSX naast SCSS | Tailwind-classes zijn globaal en moeten apart behandeld worden |
| 3 | SCSS modules al gedeeltelijk in gebruik | Er is al een gedeeltelijke migratie → check voor inconsistenties |
| 4 | Keyframe-namen doorgegeven als JS-string (bijv. `element.style.animationName = 'fadeIn'`) | Plan gaat uit van CSS-only animatie-referenties |
| 5 | Externe npm-libraries (niet lokaal) waarvan CSS overschreven wordt (bijv. react-select, Swiper, Material UI) | Kitchen-sink kan worden aangepast; npm-only packages niet |
| 6 | Server-Side Rendering (Next.js, Remix) | CSS module class-name hashing werkt anders bij SSR |
| 7 | Dynamische class-namen die NIET naar een vaste set varianten te mappen zijn (bijv. class-namen die runtime uit een API komen of door de gebruiker bepaald worden) | Kan niet naar `styles[variant]` zonder refactor — **niet melden:** `${variant}` → variant prop + lookup-object (gedekt), state-booleans als string → `styles.isState` (gedekt), `className` prop geconcateneerd → `layoutClassName` (gedekt), Bootstrap/utility classes → blijven globaal (gedekt) |
| 8 | CSS `@layer` of `@container` queries | Niet standaard in het plan; scoping-interactie is onbekend |
| 9 | Meerdere `main.scss`-achtige global entrypoints | Plan gaat uit van één global entrypoint |

**Na de scan:** Rapporteer alleen de afwijkingen die je gevonden hebt. Vraag de gebruiker per gevonden afwijking: *"Dit valt buiten het standaardplan — hoe wil je hiermee omgaan?"* Verwerk de antwoorden vóórdat je begint met Fase 0.5.

---

### Fase 0: Dependency-analyse — bepaal welk component in welke fase hoort

Na de afwijkingsscan voert Claude een dependency-analyse uit om te bepalen welk component in welke fase gemigreerd wordt. Dit levert een concrete faseplanning op.

**Hoe de analyse werkt:**

1. **Scan alle imports** in elk component-bestand (`index.tsx` / `index.jsx`)
2. **Onderscheid** interne imports (andere project-componenten) van externe imports (kitchen-sink, npm-packages, utils)
3. **Bouw een dependency-graaf**: welk component importeert welk ander component?
4. **Sorteer topologisch** — componenten zonder interne afhankelijkheden komen eerst

**Fase-indeling op basis van de graaf:**

| Fase | Criterium |
|---|---|
| **Fase 1 — Leaf** | Geen imports van andere project-componenten (alleen HTML, kitchen-sink, utils) |
| **Fase 2 — Wrappers** | Kitchen-sink componenten die in meerdere contexten overschreven worden (volgt uit override-inventaris scan) |
| **Fase 3 — Composiet** | Importeert uitsluitend Fase-1-componenten of Fase-2-wrappers |
| **Fase 4 — Implementaties** | Importeert Fase-3-componenten, of is een page/view/container |
| **Fase 5 — Cleanup** | Geen component; opschonen van global CSS |

**Voorbeeld output van de analyse:**
```
Fase 1 (leaf):
  - src/components/ArticleMetadata
  - src/components/Breadcrumbs
  - src/components/Labels

Fase 2 (wrappers):
  - src/components/Button        ← wraps kitchen-sink Button
  - src/components/Icon          ← wraps kitchen-sink Icon

Fase 3 (composiet):
  - src/components/ThemeTags     ← gebruikt Labels (Fase 1)
  - src/components/SocialMenu    ← gebruikt Icon (Fase 2)

Fase 4 (implementaties):
  - src/implementations/ArticleOverview  ← gebruikt ThemeTags (Fase 3)
  - src/containers/App
```

**Presenteer deze indeling aan de gebruiker** ter goedkeuring vóórdat de migratie begint. Vraag of er componenten zijn die de gebruiker anders wil indelen of wil overslaan.

---

### Fase 0.5: Dry run — één component volledig migreren

Voordat de volledige migratie start, migreer **één eenvoudig leaf-component** van begin tot eind om complicaties vroeg te ontdekken. Kies een component dat:
- Klein is (< 50 regels SCSS)
- Geen kitchen-sink component overrides bevat
- Een `className` prop heeft om te vervangen

**Doe exact:**
1. `style.scss` → `style.module.scss`, import aanpassen
2. Root classname → `styles.component`
3. BEM children flatten: `Component__title` → `styles.title`
4. `className` prop → `layoutClassName` prop
5. SCSS variabelen-check uitvoeren
6. Z-index waarden controleren en omzetten
7. `@import` → `@use` updaten
8. Controleer in browser: visueel identiek, DevTools toont scoped class

**Wat we hier willen leren:**
- Werken `@use 'assets/variables' as *` correct in een `.module.scss` bestand?
- Zijn er import-pad problemen?
- Worden scoped class-namen correct gegenereerd?
- Breken er andere componenten die dit component importeren?

**Stop en evalueer** eventuele complicaties voor je verder gaat.

---

### Fase 1: Leaf-componenten (geen externe component-afhankelijkheden)

Componenten die geen andere project-componenten insluiten — enkel HTML-elementen en eventueel kitchen-sink componenten.

**Per component:**
1. `style.scss` → `style.module.scss`
2. `className="ComponentName"` → `className={styles.component}`
3. BEM children: `className="ComponentName__title"` → `className={styles.title}`
4. Nesting voor scoping verwijderen (pseudo-classes en media queries mogen blijven)
5. `className` prop → `layoutClassName` prop
6. SCSS variabelen-check + z-index check + `@use` update
7. Schrijf Jest unit test

---

### Fase 2: Project-level wrappers voor kitchen-sink componenten

Maak wrapper-componenten voor alle kitchen-sink componenten die in de scan als "overschreven" zijn geïdentificeerd. Zie de wrapper-strategie hierboven.

Dit moet klaar zijn vóór Fase 3, zodat composiet-componenten de wrappers kunnen gebruiken.

---

### Fase 3: Composiet-componenten

Componenten die leaf-componenten of wrappers gebruiken.

**Aanpak:** Vervang alle descendant-selectors op andere componenten door:
- `layoutClassName` als het pure layout-properties zijn
- Variant prop op het child-component als het visuele styling is

**Cross-component selectors:** als een page-component (bijv. `NodeLandingPage`) de visuele styling van een child-component (bijv. `Metrics`, `Quote`) overschrijft, krijgt het child-component de variant prop. De page geeft de variant-waarde mee. De page weet niet hoe het child er visueel uitziet — alleen wélke variant er nodig is.

Bij elk component: controleer ook of het deel uitmaakt van het theming-systeem (zie Aandachtspunten — theming). Zo ja: converteer naar CSS custom properties.

---

### Fase 4: Implementaties en page-level

Views, Implementations, Containers. Dit zijn typisch de componenten met de meeste override-patronen. Volg dezelfde aanpak als Fase 3.

---

### Fase 5: Global CSS opschonen

Na volledige migratie van componenten:
- Verwijder component-styles uit `main.scss` die naar modules zijn verplaatst
- Behoud in global CSS: CSS custom properties (`:root`), typografie-basis, font-imports, eventuele Bootstrap imports
- Verwijder dead CSS (selectors die nergens meer op matchen)
- Verwijder alle tijdelijke `:global()` markeringen (of vervang ze door de definitieve oplossing)

---

## Foutafhandeling tijdens de migratie

Het plan is bedoeld om fouten te voorkomen, maar als er toch iets breekt geldt de volgende aanpak: **Claude legt altijd uit wat er fout gaat en hoe het opgelost wordt of kan worden — de gebruiker wordt altijd meegenomen.**

---

### Communicatieprotocol — algemeen

Meld alleen wat actie vereist van de gebruiker. Bevindingen zonder actie (bijv. extra exports die de migratie niet raken, type-only imports, niet-gemigreerde bestanden die ongewijzigd blijven) worden stilletjes verwerkt of overgeslagen — niet gerapporteerd.

Stel vragen altijd met een concreet voorstel zodat de gebruiker met **ja** of **nee** kan antwoorden. Bij een echte keuze: genummerde opties zodat de gebruiker met **1** of **2** kan antwoorden:

```
// Voorkeur — ja/nee
Voorstel: [beschrijving aanpak]. Akkoord? (ja/nee)

// Bij een echte keuze
1. [optie A]
2. [optie B]
```

Nooit open vragen stellen zoals "Hoe wil je hiermee omgaan?" zonder een aanbeveling mee te geven.

### Communicatieprotocol bij fouten

**Stap 1 — Meld de fout direct:**
> "Ik loop tegen een probleem aan bij `ComponentNaam`. Hier is wat er fout gaat:
> [beschrijving van de fout, eventueel met code-snippet of foutmelding]"

**Stap 2 — Analyseer de oorzaak:**
> "De oorzaak is: [uitleg]. Dit komt doordat [reden in context van de migratie]."

**Stap 3 — Bied oplossingen aan:**
- Als de fix gedekt is door het plan → "Ik los dit op via [aanpak uit het plan]. Ik ga verder."
- Als de fix een keuze vereist → "Er zijn twee manieren om dit op te lossen: [optie A] of [optie B]. Welke voorkeur heb jij?"
- Als de fix te complex is voor deze fase → "Ik stel voor dit component tijdelijk te revert en apart op te pakken. Akkoord?"

---

### TypeScript-fouten

| Fouttype | Communicatie + actie |
|---|---|
| Ontbrekend type voor `layoutClassName` | Meld kort, fix direct, ga verder |
| `styles[variant]` type error | Meld kort, fix via lookup-object, ga verder |
| Import-pad fout na `.module.scss` hernoemen | Meld kort, fix direct, ga verder |
| `className` prop verwijderd maar nog verwacht ergens | Meld welke aanroeper het betreft, fix, ga verder |
| Onbekende TS-fout — oorzaak niet duidelijk | Meld volledig, vraag de gebruiker mee te kijken |

**Regel:** Een fase wordt nooit afgerond met openstaande TypeScript-fouten.

---

### Visuele regressies

Als een component er na migratie anders uitziet:

1. Meld aan de gebruiker: welk component, wat er visueel anders is
2. Analyseer: DevTools checken, CSS vergelijken, oorzaak achterhalen
3. Leg de oorzaak uit aan de gebruiker
4. Bied de oplossing aan:
   - Dekt het plan de fix → fix, ga verder
   - Vereist een beslissing → vraag de gebruiker
   - Te complex voor deze fase → stel revert voor (zie hieronder) en leg uit waarom

---

### Revert van één component

Als een component tijdelijk niet meegenomen wordt, communiceert Claude dit expliciet:

> "Ik reverteer `ComponentNaam` voor nu. Dit komt doordat [reden]. Het component staat niet in de definitieve MR van deze fase.
> Na de MR pak ik dit op in een aparte branch: `css-modules-migration/phase-X-blockers`."

```bash
git checkout HEAD -- src/components/ProblematicComponent/
```

In de MR-beschrijving wordt altijd vermeld wat er geblokkeerd is en waarom:
```
**Niet meegenomen in deze fase:**
- src/components/ProblematicComponent — [korte uitleg]
  → Wordt apart opgepakt in css-modules-migration/phase-X-blockers
```

---

### Nooit doen bij fouten

- Niet stilletjes een fout omzeilen via `// @ts-ignore` of `!important` zonder de gebruiker te informeren
- Niet een component half gemigreerd laten (`.scss` en `.module.scss` naast elkaar)
- Niet doorgaan met de volgende component als de oorzaak van een fout nog onduidelijk is

---

## Tests

### Laag 1 — Jest unit tests per component

`identity-obj-proxy` is standaard geconfigureerd bij `@uncinc/react-scripts`. Dit betekent dat `styles.component` in tests de string `'component'` teruggeeft — class-logica is direct testbaar.

**Schrijf voor elk gemigreerd component:**
```tsx
describe('MyComponent', () => {
  it('heeft "component" class op root element', () => {
    const { container } = render(<MyComponent />);
    expect(container.firstChild).toHaveClass('component');
  });

  it('geeft layoutClassName door aan root element', () => {
    const { container } = render(<MyComponent layoutClassName="myLayout" />);
    expect(container.firstChild).toHaveClass('component');
    expect(container.firstChild).toHaveClass('myLayout');
  });

  it('voegt variant class toe', () => {
    const { container } = render(<MyComponent variant="primary" />);
    expect(container.firstChild).toHaveClass('primary');
  });

  it('snapshot', () => {
    const { container } = render(<MyComponent />);
    expect(container).toMatchSnapshot();
  });
});
```

### Laag 2 — Visuele baseline (Cypress of screenshots)

Als Cypress aanwezig is: neem screenshots van key pages **vóór** de migratie als baseline. Vergelijk na elke fase.

```ts
// cypress/e2e/visual-baseline.cy.ts
describe('Visual baseline', () => {
  ['/', '/artikel/voorbeeld', '/contact'].forEach((path) => {
    it(`screenshot: ${path}`, () => {
      cy.visit(path);
      cy.wait(1000);
      cy.screenshot(path.replace(/\//g, '-'));
    });
  });
});
```

> Voor automatische diff: voeg `cypress-image-diff` toe.

---

### Verificatiestappen na elke fase

**Per component:**
1. Browser: visueel identiek
2. DevTools: root toont scoped class
3. `yarn test --watchAll=false` — groen
4. Geen CSS-lekken naar/van andere componenten

**Na elke fase:**
1. Volledige Jest suite groen
2. Cypress screenshots vergelijken met baseline
3. Stylelint: geen descendant-selectors op externe component-klassen

**Architectuurcheck:**
- Geen enkel CSS module-bestand target een externe component-klasse als globale selector
- Alle `className` props vervangen door `layoutClassName`
- Alle visuele variaties zijn variant props op het component zelf
- Geen `z-index` waarden hoger dan ~5
- Alle z-index usage staat genest binnen een stacking context
- Geen `:global()` meer zonder TODO-markering (of volledig verwijderd in Fase 5)
