# Rapolu Ramu — Portfolio

A premium single-page portfolio for **Rapolu Ramu** — AI/ML Engineer and Python developer, B.E. Artificial Intelligence & Machine Learning, Nalla Malla Reddy Engineering College.

**Live site:** https://ramrapolu007.github.io/

**Connect:** [GitHub](https://github.com/ramrapolu007) · [LinkedIn](https://www.linkedin.com/in/rapolu-ramu-3029b2323/) · [Email](mailto:ramsunny2004@gmail.com)

## Run locally

Open `index.html` in any modern browser — no build step needed. Optional local server:

```powershell
npx serve .
```

## Structure

| Path | What it is |
| --- | --- |
| `index.html` | All page content + inline SVG icon sprite + JSON-LD person schema |
| `css/styles.css` | Design tokens, layout, components, premium effects, responsive rules |
| `js/main.js` | Preloader, cursor, 3D tilt, magnetic buttons, scroll reveal, counters, typing rotator, particle canvas, mobile nav, form validation, copy-email toast |
| `assets/hero-visual.jpg` | Abstract neural-sphere hero visual |
| `assets/profile-banner.jpg` | Aurora ribbon banner for the About profile card |
| `assets/mesh-wave.jpg` | Particle-mesh backdrop in the contact panel |
| `assets/Rapolu_Ramu_Resume.pdf` | Résumé used by the "Download Résumé" buttons |
| `assets/favicon.svg` | Monogram favicon |

## Experience highlights

- Preloader, custom cursor ring, 3D tilt on the hero orb and project mockups, magnetic buttons and scroll parallax (all desktop/fine-pointer only and disabled for `prefers-reduced-motion`).
- Animated conic "beam" borders on project, profile and contact cards.
- Accessible contact form (inline validation, `aria-invalid`, then opens the visitor's mail app pre-filled via `mailto:`).
- Fully responsive from 320 px phones to wide desktops; no horizontal overflow.

## Quick customisation

- **Colours, fonts, spacing:** edit the `:root` variables at the top of `css/styles.css`.
- **Text content:** everything lives in `index.html`, grouped by commented sections.
- **Résumé:** replace `assets/Rapolu_Ramu_Resume.pdf` with an updated file of the same name.
- **Social links:** search for `ramrapolu007` or `linkedin.com` in `index.html` (hero pills, profile card, project links, contact cards, footer).

## Deployment

Hosted with GitHub Pages from the `ramrapolu007/ramrapolu007.github.io` repository. Any push to `main` publishes automatically at https://ramrapolu007.github.io/.