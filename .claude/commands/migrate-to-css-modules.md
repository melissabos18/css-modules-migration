---
name: migrate-to-css-modules
version: 1.0.0
description: Migreert een @uncinc React-project van globale SCSS naar CSS Modules. Voert scan, dry run en alle migratiefasen uit per afhankelijkheidslaag.
---

Migreer het huidige project naar CSS Modules. Volg het volledige migratieplan stap voor stap.

## Conventies (samengevat)

**Naamgeving:**
- Component zonder varianten: root = `styles.component`
- Component met varianten (Base + Variant): basis = `styles.base`, varianten = `styles.componentPrimary`, `styles.componentInverted`, etc.

**layoutClassName prop:**
- Vervangt de `className` prop
- Toegestaan: display, flex, flex-direction, align-items, justify-content, flex-shrink, flex-grow, flex-wrap, margin, position, top, right, bottom, left, z-index, overflow
- Niet toegestaan: padding, color, background, font-size, font-weight, font-family, border, border-radius, opacity

**Variant props:**
- Visuele variaties via expliciete props, niet via CSS overrides van buitenaf
- Implementeer via lookup-object voor TypeScript-veiligheid:
  ```tsx
  const variantClasses: Record<MyVariant, string> = {
    primary: styles.componentPrimary,
    inverted: styles.componentInverted,
  };
  ```

**Classnames:**
- Gebruik altijd `cx()` voor het combineren van class-namen
- Import: `import cx from 'classnames'`
- Nooit string concatenatie of template literals voor classes

**SCSS:**
- `style.scss` → `style.module.scss`
- `@import 'assets/variables'` → `@use 'assets/variables' as v`
- `@import 'assets/mixins'` → `@use 'assets/mixins' as m`
- Variabelen: `v.$tablet`, `v.$color--primary` etc.
- Mixins: `m.get-spacer(4)` etc.
- BEM-nesting voor scoping verwijderen (pseudo-classes en media queries mogen blijven)
- Geen descendant-selectors op externe component-klassen

**Z-index:**
- Geen magische waarden (geen 999, 100 etc.)
- Parent: `position: relative; z-index: 0`
- Children genest binnen parent: `z-index: 1`, `z-index: 2`

**State-klassen:**
- Niet als string: `{ 'is-loading': loading }`
- Altijd via module: `loading && styles.isLoading`

**:root in component-bestanden:**
- Verplaatsen naar `main.scss`

**@keyframes:**
- Definieer en gebruik in hetzelfde module-bestand
- Herbruikbare keyframes → naar `main.scss`

**Kitchen-sink tussenoplossing:**
- Maak project-level wrappers (Button, Icon, Tag, Bubble) met variant props en CSS modules
- Gebruik `:global(.KitchenSinkClass)` alleen tijdelijk voor layout, markeer met TODO

## Git-strategie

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

Doe git-acties in deze volgorde:

1. Vraag: "Mag ik de centrale branch `feature/css-modules` aanmaken vanaf `develop`?"
2. Per fase: controleer of de vorige fase-branch al gemerged is:
   - Gemerged → tak af vanaf `feature/css-modules`
   - Nog niet gemerged → vraag: "Tak ik af vanaf de vorige fase-branch of wil je eerst mergen?"
3. Branches: `feature/css-modules-phase-0-scan`, `feature/css-modules-phase-0-dry-run`, `feature/css-modules-phase-1-leaf-components`, `feature/css-modules-phase-2-kitchen-sink-wrappers`, `feature/css-modules-phase-3-composite-components`, `feature/css-modules-phase-4-implementations`, `feature/css-modules-phase-5-cleanup`
   Let op: fase-branches gebruiken koppeltekens, geen slash na `feature/css-modules` — Git staat geen branch toe als een andere branch dezelfde naam als prefix gebruikt.
4. Push altijd eerst, maak daarna de MR aan via `glab mr create` — altijd na toestemming van de gebruiker

## MR aanmaken

Na elke fase maakt Claude de MR automatisch aan via `glab`. Vraag eerst toestemming:
> "Fase X is klaar en gepusht. Mag ik de MR aanmaken?"

Stel de beschrijving op op basis van wat er daadwerkelijk gemigreerd is in deze fase — gebruik geen placeholders, vul alles concreet in. De MR bevat altijd:
- **Titel**: `CSS Modules migratie — Fase X: [naam van de laag]`
- **Wat is er gedaan?** Per gemigreerd component: wat is er precies veranderd (bijv. z-index omgezet, className prop vervangen, welke variant props toegevoegd)
- **Hoe testen?** De exacte branch-naam, yarn-commando's en wat te controleren in DevTools
- **Let op bij review**: specifieke aandachtspunten voor deze fase
- **Niet meegenomen** (alleen indien van toepassing): welke componenten geblokkeerd zijn en waarom

Maak de MR aan met:
```bash
glab mr create \
  --title "..." \
  --description "..." \
  --source-branch "feature/css-modules-phase-X-naam" \
  --target-branch "feature/css-modules" \
  --no-editor
```

De MR staat meteen open met de beschrijving ingevuld. De gebruiker hoeft alleen nog te reviewen en mergen.

**Vereiste:** `glab` moet geïnstalleerd en ingelogd zijn:
```bash
brew install glab
glab auth login
```

## Communicatie

Meld alleen wat actie vereist van de gebruiker. Bevindingen zonder actie worden stilletjes verwerkt — niet gerapporteerd.

Stel vragen altijd met expliciete antwoordopties vermeld ná de vraag. Nooit open vragen stellen.

```
// Ja/nee vraag:
Voorstel: [beschrijving]. Akkoord?
→ ja / nee

// Keuze tussen opties:
1. [optie A]
2. [optie B]
→ 1 / 2 / anders
```

Elke vraag eindigt met de antwoordopties op een nieuwe regel, zodat de gebruiker alleen die optie hoeft te typen.

## Foutafhandeling

Bij elke fout:
1. Meld direct: wat gaat er fout, in welk component
2. Leg de oorzaak uit
3. Bied oplossingen aan — fix zelf als gedekt door het plan, vraag de gebruiker als een beslissing nodig is
4. Reverteer een component alleen na overleg, nooit stilletjes

**Nooit:**
- `// @ts-ignore` of `!important` gebruiken zonder de gebruiker te informeren
- Een component half gemigreerd laten
- Doorgaan als de oorzaak van een fout onduidelijk is

## Stappen

### Fase 0: Voorbereiding

Voeg CSS module type declaratie toe aan `src/custom.d.ts` (of `src/types/custom.d.ts`):
```ts
declare module '*.module.scss' {
  const styles: { [className: string]: string };
  export default styles;
}
```
Dit is een eenmalige setup-stap per project. Zonder deze declaratie geeft TypeScript een import-fout op `.module.scss` bestanden.

### Fase 0: Scan

Voer de volledige projectscan uit (zie `/css-scan` voor de volledige instructies):
- Scan op afwijkingen van het standaardplan
- Override-inventaris
- Dependency-analyse en faseplanning
- Controleer of het project Playwright heeft (`playwright.config.ts` of `playwright.config.js`). Zo ja: neem vóór de eerste migratie visuele baseline-screenshots van de key pages (zie Fase 1 t/m 5 — stap 3).
- Controleer of het project bestaande Jest-testbestanden heeft (`.test.tsx`, `.spec.tsx`). Zo niet: sla stap 8 (Jest-test) over — voeg geen testbestanden toe aan een project dat ze niet gebruikt.

Presenteer bevindingen. Vraag hoe om te gaan met afwijkingen. Vraag goedkeuring voor de faseplanning.

### Fase 0: Dry run

Kies het kleinste leaf-component (< 50 regels SCSS, geen kitchen-sink overrides, heeft className prop).
Migreer dit component volledig. Rapporteer wat je leert. Stop als er complicaties zijn die buiten het plan vallen.

### Per component migreren

Voor elk component:
1. `style.scss` → `style.module.scss`, import aanpassen
2. Root classname → `styles.component` (geen varianten) of `styles.base` (wel varianten)
3. BEM children flatten: `Component__title` → `styles.title`
4. Nesting voor scoping verwijderen (pseudo-classes en media queries mogen blijven)
5. `className` prop → controleer eerst of `className` ergens doorgegeven wordt aan dit component. Zo niet: prop gewoon verwijderen. Zo ja: hernoemen naar `layoutClassName`.
6. **Bij varianten:** voeg `variant` prop toe aan JSX + TypeScript type + lookup-object:
   ```tsx
   const variantClasses: Record<MyVariant, string> = {
     primary: styles.componentPrimary,
     secondary: styles.componentSecondary,
   };
   <div className={cx(styles.base, variantClasses[variant], layoutClassName)} />
   ```
7. `@use` updaten, variabelen-check, z-index check
8. Als het project Jest gebruikt: controleer of er al een testbestand bestaat. Zo ja: werk het bij (hernoem `className` naar `layoutClassName` in assertions, regenereer snapshots). Zo niet: schrijf een nieuw testbestand — volg het patroon van bestaande testbestanden in het project.

**Bekende beperking — Jest + Node.js v24:**
Als Jest niet start met `ERR_PACKAGE_PATH_NOT_EXPORTED` in jest-resolve: schakel naar Node.js 18 of 20 via `nvm use 18`. Dit is een pre-existing incompatibiliteit tussen Node.js v24 en jest-resolve, los van de migratie.

### Fase 1 t/m 5

Voer elke fase uit in volgorde. Per fase:
1. Vraag toestemming voor branch aanmaken → wacht op ja
2. Als Playwright aanwezig is en dit Fase 1 is: neem eerst visuele baseline-screenshots (`npx playwright test --reporter=html` of vergelijkbaar, afhankelijk van de projectconfiguratie)
3. Migreer alle componenten van die fase — geen toestemming nodig per component
4. Verifieer visueel (browser + DevTools); als Playwright aanwezig is: vergelijk screenshots met baseline — geen toestemming nodig
5. Vraag toestemming voor pushen → wacht op ja
6. Vraag toestemming voor MR aanmaken → maak MR aan via `glab mr create` met concrete beschrijving
7. Wacht tot gebruiker de MR gemerged heeft of groen licht geeft voor de volgende fase
