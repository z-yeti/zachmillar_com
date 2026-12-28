---
name: verify
description: Check the whole site before a commit, push or deploy. Runs lint, tests and build, then opens every page in Chrome on phone and desktop, in light and dark, with reduced motion, keyboard only, without JavaScript, printed, and watches for console errors.
---

# Verify

Needs Node 24 (`nvm use`) and Google Chrome.

1. Run `pnpm lint && pnpm test && pnpm build && pnpm audit`.
2. Run `node .claude/skills/verify/check.mjs`. It serves `dist`, checks every page and prints what failed.
   It takes about a minute. It never sends the contact form. Add `--serve` to only serve `dist`, to look around by hand.
3. Open the screenshots. The script prints the folder. Look at every one, because a page can pass and still look wrong.
4. Fix what fails and start again from step 1, until everything passes.
5. Say what this did not cover: Safari, Firefox, real phones, and anything that only runs on Netlify,
   such as the form, the redirects and the 404 page.

Add a new page to `PAGES` in `check.mjs`.
