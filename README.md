# Discharge Referral Hub

Build the shell of a presentation demo called "Care Transfer Hub – demo". It shows NHS managers how a hospital discharge referral app would work, before anyone agrees to build it. The presenter will share their screen, so it must be clear, calm and reliable at 1366×768 and above. It also needs to work on a tablet and a phone.

HARD RULES
- Front end only. No backend, no database, no sign-in, no analytics, no external calls. All data is made up and generated in the browser.
- Never use the NHS logo or say this is an official NHS product.
- TypeScript strict. Use the "@/" import alias.
- In the next two messages I will send you tested source files for src/domain, src/data and src/content. Do NOT write any business logic, sample data or patient records yourself. In this step, build only the shell.

THIS STEP: app shell, theme, and empty routes with a page heading each:
- "/" Start
- "/today" Today
- "/queues" Queues
- "/referral/$id" Referral
- "/new" New referral
- "/lead" Shift lead
- "/insights" Insights
- "/approach" The approach

SHELL
- Top bar, navy #0B2A55, white text: product name "Care Transfer Hub" on the left (links to "/"), then the navigation links (all routes except "/" and the referral page), then space on the right for a role selector. The current page is clearly marked. On small screens the links go into a menu.
- Directly under it, a thin amber #FFB81C bar with dark text that is always visible: "Demo with made-up patients. Not for clinical use."
- Page background #F3F6FA, white panels with a 1px #D0D7DE border and 6px corners, body text #212B32, secondary text #4C6272, main action colour #005EB8 with hover #00488E, alert red #B0181C, success green #007F3B. Define these as design tokens in the theme, not hard-coded in components. No gradients, no drop shadows heavier than a hairline, no decorative icons or emoji, no dark mode.
- Font: Atkinson Hyperlegible for everything (install the @fontsource package, don't load it from a CDN). Base size 16px. Headings are semibold, sentence case.
- WCAG 2.2 AA: visible 3px amber focus outline, real labels, keyboard operable, never colour alone to show meaning.
- Set the page title to "Care Transfer Hub demo".

Please don't add marketing copy, testimonials, statistics or placeholder patients. Keep the empty pages empty apart from their heading.

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://discharge-referral-hub.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/c5e2a29c-9d69-4ac5-90d9-7a7040d3175c).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
