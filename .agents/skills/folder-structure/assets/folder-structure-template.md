# folder structure

<What the project is>, built with <framework, version, language, styling>.
<How it is deployed or exported, and any limit that follows from that.>

Read `AGENTS.md` first.

## Top level

```
.
├── .github/workflows/   <workflow files>
├── public/              static files, served from /
├── src/                 all application code (import alias: @/ = src/)
├── AGENTS.md            rules for coding agents
├── <config file>        <what it controls>
└── package.json         scripts: <script names>
```

Generated, do not edit: <build output folders>, `node_modules/`.

## src/

```
src/
├── app/                 routes (thin files) and root layout
│   ├── layout.tsx       <what the root layout sets up>
│   ├── page.tsx         /
│   └── <route>/         /<route>/
├── components/
│   ├── page/            one folder per route: stacks that page's sections
│   ├── sections/        page sections (most content lives here)
│   ├── layout/          <header file>, <footer file>
│   └── ui/              custom visual components
├── vendors/ui/          <third-party primitives>
├── lib/                 <helpers>
└── styles/              <global CSS and theme>
```

## How a page is put together

`src/app/<route>/page.tsx` → `src/components/page/<name>/page.tsx` → sections in
`src/components/sections/`.

| URL | Page component | Sections, in order |
|-----|----------------|--------------------|
| `/` | `page/home`    | <section names>    |

## Where to change things

| To change | Edit |
|-----------|------|
| Header links | `components/layout/<file>` |
| Footer links and text | `components/layout/<file>` |
| <thing people often change> | `components/sections/<file>` |
| SEO title, description, analytics | `app/layout.tsx` |

## public/

```
public/
├── images/              <contents>
└── logo/                favicon and logos
```

Reference these from the root, for example `/images/<file>`.

## Conventions and gotchas

- Folder names are lowercase with hyphens, at most three levels below `src/`.
- <Anything surprising: misleading names, duplicated assets, unused files,
  anchors that navigation depends on.>

## Deployment

| Branch | Workflow | Target |
|--------|----------|--------|
| <branch> | <file> | <where it goes> |

## Keeping this file current

Update it when you add, move or remove a route, section or top-level folder.
