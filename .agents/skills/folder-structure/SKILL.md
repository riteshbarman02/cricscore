---
name: folder-structure
description: Applies the house folder structure to frontend projects (React, Next.js, Vite and similar). Everything lives under src/, folder names are lowercase with hyphens, nesting stops at three levels, and a root folder-structure.md maps the project. Use when starting or scaffolding a frontend project, adding a folder, route, page, section or component, moving or reorganizing files, auditing a project's structure, or writing or updating folder-structure.md.
---

# Folder structure

## Rules

1. **Folder names are lowercase, with hyphens between words.** `important-dates`,
   not `importantDates`, `ImportantDates` or `important_dates`.
2. **All application code lives in `src/`.** Only static files (`public/`),
   tool config, `.github/` and root documents sit outside it.
3. **Folders go at most three levels below `src/`.**
   `src/components/page/home/` is the limit. `src/components/page/home/hero/`
   is too deep. The same limit applies below `public/`.
4. **Every project has `folder-structure.md` at its root**, and it matches the
   code.

The naming rule covers folders. Do not rename files because of it; follow the
file naming the project already uses.

### Names the framework requires

Keep the syntax the framework needs and apply rule 1 to the word inside it:
`[slug]`, `[...slug]`, `(marketing)`, `@modal`, `_components`. Leave dot
folders and generated folders (`node_modules/`, `.next/`, `out/`, `dist/`,
`build/`, `coverage/`) alone.

## Standard layout

```
.
├── public/              static files, served from /
│   ├── images/
│   └── logo/
├── src/                 all application code (import alias: @/ = src/)
│   ├── app/             routes (thin files) and root layout
│   ├── components/
│   │   ├── page/        one folder per route: stacks that page's sections
│   │   ├── sections/    page sections (most content lives here)
│   │   ├── layout/      header and footer
│   │   └── ui/          custom visual components
│   ├── vendors/ui/      third-party primitives (shadcn and similar)
│   ├── lib/             helpers
│   └── styles/          global CSS and theme variables
├── folder-structure.md
└── package.json
```

Create a folder only when there is a file to put in it. Add other groups (such
as `components/background/` or `src/hooks/`) when the project needs them,
following the rules above.

### How a page is put together (Next.js App Router)

`src/app/<route>/page.tsx` → `src/components/page/<name>/page.tsx` → sections in
`src/components/sections/`.

- The route file only imports and renders the page component, and holds route
  exports such as `metadata`.
- The page component stacks sections in order.
- Sections hold the content.
- Name the page component folder after the route (`/about/` → `page/about`,
  `/` → `page/home`).

With another framework or router, keep the same three roles (route, page,
section) and put the route files wherever that tool expects them inside `src/`.

### Tool settings that follow from the layout

- Point the `@/` alias at `src/` in `tsconfig.json` (and in the Vite config for
  Vite projects).
- With shadcn, set `components.json` aliases so `components` is
  `@/components/sections` and `ui` is `@/vendors/ui`.

## Starting a new project

1. Scaffold with the framework's own tool, choosing its `src/` directory option.
2. Move any application code left at the root into `src/`.
3. Create the folders from the standard layout that have files to hold.
4. Write `folder-structure.md` (see below).
5. Run the checker.

## Adding to a project

Put the new file in the existing folder that matches its role. Before creating a
folder, check its name and depth against the rules. If something seems to need a
fourth level, flatten it with a hyphenated name
(`sections/venue/hotels/cards/` → `sections/venue/hotel-cards/`).

If a URL itself needs more than three route folders, the framework and rule 3
conflict. Ask the user which should win; do not change a public URL on your own.

## Reorganizing an existing project

Moving folders breaks imports and can change URLs, so do not move anything until
the user has approved the plan.

1. Run the checker and read the existing structure.
2. Show a table of `current path → new path`, with any URL changes marked.
3. After approval, move with `git mv`. On macOS and Windows a case-only rename
   needs two steps: `git mv Hero hero-tmp && git mv hero-tmp hero`.
4. Update imports, config paths (`tsconfig.json`, `components.json`, Tailwind
   content globs) and string references to files in `public/`.
5. Run the project's build and lint, then the checker.

If the user only asked for an audit, report the violations and stop.

## Writing folder-structure.md

Start from [assets/folder-structure-template.md](assets/folder-structure-template.md).
Fill it from the real project: read the tree, `package.json`, the config files
and the routes. Do not copy placeholders or guess. Delete sections that do not
apply. Record oddities a newcomer would trip over under "Conventions and
gotchas".

Add this line to the project's `AGENTS.md` (create the file if it is missing; if
`CLAUDE.md` exists and does not include `AGENTS.md`, add `@AGENTS.md` to it):

```
Read `folder-structure.md` before adding, moving or removing files.
```

Update `folder-structure.md` in the same change that adds, moves or removes a
route, section or top-level folder.

## Checker

Run from the project root, using the path to this skill's folder:

```
node <skill-folder>/scripts/check-structure.mjs .
```

It reports bad folder names, folders that are too deep, application folders
outside `src/` and a missing `folder-structure.md`. It exits with code 1 when it
finds a problem. Run it after any change to folders and report what it says. It
cannot tell whether `folder-structure.md` is up to date, so check that yourself.
