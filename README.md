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
| `js/admin.js` | Admin Studio — token-gated editor that updates `data/content.json` and the résumé through the GitHub API |
| `data/content.json` | Live descriptions, profile tagline, skills and résumé metadata rendered on the page (the markup in `index.html` is the offline fallback) |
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
- **Text content, skills, résumé:** use the Admin Studio (below) or edit `data/content.json` directly.
- **Social links:** search for `ramrapolu007` or `linkedin.com` in `index.html` (hero pills, profile card, project links, contact cards, footer).

## Admin Studio (owner-only editing)

Click **Admin** in the footer to open the private studio. Editing is gated by a GitHub token for this repository, so only the owner can change anything; visitors just see the published content.

1. Create a **fine-grained personal access token**: GitHub → Settings → Developer settings → Personal access tokens → Fine-grained tokens → Generate new token.
2. Repository access: **Only select repositories** → `ramrapolu007/ramrapolu007.github.io`.
3. Permissions → Repository permissions → **Contents: Read and write** (Metadata: Read is added automatically).
4. Open the site, click **Admin**, paste the token and press **Unlock studio**. It is stored only in that browser's `localStorage` (`rr_admin_token`) and can be removed with the sign-out button.

What you can edit:

- **Descriptions** — availability badge, hero description, About paragraphs (add or remove), profile card tagline and contact description. Basic HTML such as `<strong>` is allowed in the hero, About and contact text.
- **Skills** — add, rename, describe, reorder, delete, toggle **Core**, and pick any of the 18 built-in icons.
- **Résumé** — upload a new PDF (up to 4 MB); it replaces the file behind every “Download Résumé” button.

**Publish to site** writes `data/content.json` (and the new PDF, if any) in a single commit through the GitHub Git Data API; GitHub Pages then redeploys automatically, so changes are live in about a minute. **Discard** resets the editor to the live content. **Preview edits locally** works without a token: changes apply to the page in the current browser only and nothing is uploaded.

## Deployment

Hosted with GitHub Pages from the `ramrapolu007/ramrapolu007.github.io` repository. Any push to `main` publishes automatically at https://ramrapolu007.github.io/.
