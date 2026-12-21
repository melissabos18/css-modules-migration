# CSS Modules Migration Toolkit

Universele toolkit voor het migreren van `@uncinc` React-projecten van globale SCSS naar CSS Modules.

## Gebruik

### Commands installeren (eenmalig)

```bash
ln -s "$(pwd)/.claude/commands/migrate-project.md" ~/.claude/commands/migrate-project.md
ln -s "$(pwd)/.claude/commands/css-scan.md" ~/.claude/commands/css-scan.md
```

### Commands uitvoeren (vanuit een projectrepo)

```bash
/migrate-project    # Volledige migratie: scan → dry run → fasen
/css-scan           # Alleen de projectscan + faseplanning
```

## Structuur

```
css-modules-migration/
├── plan/
│   ├── MIGRATION_PLAN.md     ← volledig migratieplan
│   └── conventions.md        ← CSS conventions samengevat
├── .claude/
│   └── commands/
│       ├── migrate-project.md
│       └── css-scan.md
└── templates/
    ├── style.module.scss
    ├── component.test.tsx
    └── types/
        └── layout.ts
```

## Documentatie

Zie [plan/MIGRATION_PLAN.md](plan/MIGRATION_PLAN.md) voor het volledige plan.
