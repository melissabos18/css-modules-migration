---
name: css-scan
version: 1.0.0
description: Scant een React-project op afwijkingen van het CSS Modules migratieplan. Genereert een override-inventaris en faseplanning. Migreert nog niets.
---

Voer een CSS modules projectscan uit op het huidige project.

Lees eerst het volledige migratieplan op om te weten wat de standaardpatronen zijn:
Lees het bestand dat gesymlinkt is via dit command — het plan staat in `plan/MIGRATION_PLAN.md` in de migration toolkit repo.

## Stap 1: Scan op afwijkingen van het standaardplan

Het plan gaat uit van:
- Colocated `style.scss` per component
- BEM-achtige class-naamgeving met componentnaam als prefix
- SCSS variabelen en mixins in `src/styles/assets/`
- Global CSS in `main.scss`
- `@uncinc/uncinc-react-kitchen-sink` als externe component-library
- `@import` voor variabelen (wordt omgezet naar `@use 'assets/variables' as v` bij migratie van dat bestand)
- `@use 'assets/variables' as *` — wordt omgezet naar `as v` bij migratie van dat bestand, niet retroactief. Niet melden als afwijking.
- `@keyframes` in component-bestanden (wordt lokaal gescoopt)
- Class-gebaseerde theming (wordt omgezet naar CSS custom properties)
- Descendant-selectors op kitchen-sink classes (wordt opgelost via variant props)
- Bootstrap (of andere CSS framework) utility classes in JSX — deze blijven globaal, geen migratie nodig
- Inline `<style>` tags met dynamische API-waarden — oplossing gedekt: CSS custom property via `style={{ '--var': value }}`, stilletjes oplossen tijdens migratie
- Dynamische class-namen die naar een vaste set te mappen zijn (`${variant}`, state-booleans, `className` prop) — gedekt door het plan, stilletjes oplossen

Scan het project op de volgende **afwijkingen** (meld alleen wat een beslissing vereist van de gebruiker):

1. CSS-in-JS (styled-components, emotion) gemengd met SCSS
2. Tailwind utility classes in JSX naast SCSS
3. SCSS modules al gedeeltelijk in gebruik
4. Keyframe-namen doorgegeven als JS-string (bijv. `element.style.animationName = 'fadeIn'`)
5. Externe npm-libraries (niet lokaal) waarvan CSS overschreven wordt (bijv. react-select, Swiper, Material UI)
6. Server-Side Rendering (Next.js, Remix)
7. Dynamische class-namen die NIET naar een vaste set varianten te mappen zijn EN niet uitsluitend een visuele CSS-eigenschap (kleur, achtergrond etc.) bepalen. **Niet melden:** API-waarden die puur een visuele eigenschap bepalen → oplossing via CSS custom property (gedekt, stilletjes oplossen)
8. CSS `@layer` of `@container` queries
9. Meerdere global CSS entrypoints (meer dan één `main.scss`)
10. `:root`-definities in component SCSS-bestanden
11. Meerdere component-exports uit één bestand

## Stap 2: Override-inventaris

Scan alle `style.scss` bestanden op descendant-selectors die externe component-klassen targeten.
Maak een overzicht: welk component overschrijft welk ander component, met welke CSS properties?
Welke componenten worden het meest overschreven? (kandidaten voor Base + Variant)

## Stap 3: Dependency-analyse en faseplanning

Analyseer de import-graaf van alle componenten:
- Welke componenten hebben geen interne afhankelijkheden? (Fase 1 — leaf)
- Welke kitchen-sink componenten worden overschreven en hebben een wrapper nodig? (Fase 2)
- Welke componenten hangen af van Fase-1-componenten? (Fase 3 — composiet)
- Welke zijn page/view/container niveau? (Fase 4 — implementaties)

## Rapportage

Presenteer:
1. Lijst van afwijkingen (alleen wat niet standaard is) + vraag de gebruiker hoe ermee om te gaan
2. Override-inventaris met de meest overschreven componenten
3. Voorgestelde faseplanning — vraag de gebruiker om goedkeuring voor je begint

Migreer nog niets. Dit is alleen een scan.
