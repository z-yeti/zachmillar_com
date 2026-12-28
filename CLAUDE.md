# zachmillar.dev

Personal site. Astro with TypeScript, built as static files and hosted on Netlify. This repo is public.

## Commands

- Node 24: `nvm use`. Astro will not run on older versions.
- Install: `pnpm install`. Use pnpm, never npm or yarn.
- Checks: `pnpm lint && pnpm test && pnpm build`. The build typechecks first.
- Before a commit or push, use the verify skill. It checks every page in Chrome.
- Security: `pnpm audit`. It was clean on Dec 27, 2026. Keep it that way.

## Things to know

- The look has rules. Read `docs/DESIGN.md` before changing it.
- All CV content is in `src/data/cv.ts`. Home and `/cv` both read it. Years of experience are counted at build time.
- `src/layouts/Page.astro` holds the head, nav and analytics. Every page passes its own title, description and share image.
- Share images are in `public/og`, 1200 by 630. They are screenshots of Home, so remake them if Home changes.
- `src/scene` draws the petals and moves the balls. `balls.ts` is only physics, and it has tests.
  The layout of the balls lives in the CSS of `src/pages/index.astro`. The scene reads it from there.
- `src/scene/golf.ts` is a hidden game on Home. It loads only when someone starts it.
- The contact form is a Netlify form. Netlify reads it from the built HTML, so keep its fields in `contact.astro` static.
- Pages build to `cv.html`, not `cv/index.html`, so the address stays `/cv`.
- Analytics loads only when Netlify builds the live site. Previews and local builds have none.
- `astro preview` keeps running in the background when an agent starts it. Stop it with `astro preview stop`.

## Playground

- One page per experiment in `src/pages/playground/`. Then add it to the list in `index.astro` there.
- An experiment loads only its own code. It does not have to use the `Page` layout or the design.

## Dependencies

- Add a package only with the code that uses it. There is no React yet. Add it with the first experiment that needs it.
- TypeScript stays on 6.0 until `typescript-eslint` supports 7.
- `pnpm-workspace.yaml` pins patched versions of packages inside Astro's `svgo`. Drop the pins once `pnpm audit` is clean without them.
