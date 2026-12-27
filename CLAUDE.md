# zachmillar.dev

Personal site. React and Vite single page app, hosted on Netlify. This repo is public.

## Commands

- Install: `pnpm install`. Use pnpm, never npm or yarn.
- Checks: `pnpm lint && pnpm build`. The build typechecks first. There are no tests.
- Security: `pnpm audit`. It was clean on Dec 27, 2026. Keep it that way.

## Things to know

- The contact form is a Netlify form. Netlify finds it through the hidden copy in `index.html`.
  A field added in `ContactForm` must be added there too, or Netlify drops it.
- `public/_redirects` sends every path to `index.html`, so `/cv` works on reload.
- Experience and skills are written twice: `src/routes/CV` and `ALL_SKILLS` in `src/routes/Home`.
- Colors are CSS variables in `src/styles/index.css`. The theme is `data-theme` on `<html>`.
- `RouteTracker` sends page views to Google Analytics, from local runs too.

## Dependencies

- Add a package only with the code that uses it.
- TypeScript stays on 6.0 until `typescript-eslint` supports 7.
- `typescript-plugin-css-modules` is for the editor. Nothing imports it, but keep it.
