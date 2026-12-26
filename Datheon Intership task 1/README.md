# Developer Portfolio & Project Showcase

A responsive, modern developer portfolio built from scratch with semantic HTML5, modern CSS3 (Flexbox + CSS Grid), and vanilla JavaScript (ES6+). It showcases technical projects, resume credentials, tech-stack skills, and contact links — with a dark/light theme toggle, smooth-scrolling navigation, a mobile hamburger menu, project filters, and accessible project case-study modals.

> **Status:** The site is complete and ready to publish. Deployment has intentionally not been performed for you — follow the [Deploy](#deploy) steps below when you are ready.
>
> - **Live site:** `Add your deployed URL here`
> - **Source repository:** `Add your public GitHub repository URL here`

---

## Features

- **Semantic HTML5 structure** — Header, Hero, About Me, Skills Grid, Featured Projects, Experience & Education, Contact, Footer.
- **Mobile-first responsive layout** — Flexbox and CSS Grid with breakpoints for small phones through wide desktops.
- **Dark / light theme** — Toggle in the header, remembers your choice in `localStorage`, and respects the system preference on first visit. A tiny inline script prevents a flash of the wrong theme.
- **Smooth scrolling navigation** — Sticky glass header, smooth anchor scrolling, a reading-progress bar, and active-section highlighting.
- **Mobile hamburger menu** — Slide-in drawer with backdrop, `Escape` to close, focus trap, and `aria-expanded` state.
- **Project showcase** — Category filters (All / Full-stack / Web apps / UI & open source), six project cards, and accessible `<dialog>` case-study modals with highlights, role, stack, and links.
- **Contact section** — Copy-email button, social links, and a validated contact form that opens the visitor's email app with a pre-filled message (no backend required, no data stored).
- **Résumé page** — A print-ready one-page résumé (`resume.html`) with a "Print / Save as PDF" button.
- **Polished details** — Custom SVG cover art for every project, self-hosted variable fonts, favicon, scroll-reveal animations, and a back-to-top button.
- **Accessibility** — Skip link, landmarks, visible focus styles, labelled controls, keyboard-friendly menu/modal/filters, reduced-motion support, and forced-colors fallbacks.

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| Markup | Semantic HTML5 |
| Styling | Modern CSS3 — custom properties, Flexbox, CSS Grid, media queries |
| Interactivity | Vanilla JavaScript (ES6+), `<dialog>`, `IntersectionObserver`, Web Animations API |
| Fonts | Space Grotesk, Inter, JetBrains Mono — self-hosted variable WOFF2 (SIL OFL) |
| Build step | None — zero dependencies, zero bundler |
| Suggested hosting | GitHub Pages, Vercel, or Netlify |

---

## Preview Locally

No install or build step is required.

**Option 1 — open the file directly**

Double-click `index.html` (or open it in your editor with Live Server).

**Option 2 — serve it locally** (recommended for accurate URL behavior)

```bash
# Using Node.js
npx serve .

# Or using Python
python -m http.server 5500
```

Then visit `http://localhost:5500` (or the URL printed by `serve`).

---

## Project Structure

```text
.
├── index.html                  # Main portfolio page (all sections + project modal)
├── styles.css                  # Theme tokens, layout, components, responsive rules
├── script.js                   # Theme, nav, scroll, filters, modal, form, copy-email
├── resume.html                 # Print-ready résumé page (screen + print styles)
├── README.md
├── .gitignore
└── assets/
    ├── favicon.svg
    ├── fonts/
    │   ├── fonts.css           # @font-face rules (fonts embedded as data URIs)
    │   ├── inter-latin-var.woff2
    │   ├── jetbrains-mono-latin-var.woff2
    │   ├── space-grotesk-latin-var.woff2
    │   └── OFL-*.txt           # Font license files
    └── projects/
        ├── orbit-notes.svg
        ├── pulseboard.svg
        ├── devdock.svg
        ├── shelfwise.svg
        ├── lumina-ui.svg
        └── trailmate.svg
```

---

## Personalize Before Publishing

The portfolio ships with **realistic placeholder content** so you can preview the finished design immediately. Replace these before sharing it publicly:

| What to update | Where to look |
| --- | --- |
| Name, monogram, brand, page titles, meta description | `index.html`, `resume.html`, `script.js` (`subject`/`body` signature), `assets/favicon.svg` |
| Email address (`you@example.com`) | `index.html` (links, contact copy, form `action`, `data-email`), `resume.html`, `script.js` (`contactForm.dataset.email`, modal copy toast fallback) |
| GitHub / LinkedIn / X handles (`your-username`) | `index.html` (hero, drawer, contact, project links, footer) and `resume.html` |
| Live demo & source URLs (`https://example.com/...`, `https://github.com/your-username/...`) | `index.html` project cards **and** `script.js` → `projectData` |
| Project details, roles, highlights, tech stack | `index.html` cards (title, summary, tags) + `script.js` → `projectData` |
| Project cover art | `assets/projects/*.svg` (swap in real screenshots or export as SVG/PNG and update paths in `index.html` + `script.js`) |
| Hero stats, bio, quick facts | `index.html` (`hero-stats`, About section) |
| Experience, education, certifications | `index.html` (Journey section) and `resume.html` |
| Experience copy in the form email | `script.js` → contact form submit handler |

Tip: use **Find & Replace** across the project folder for `Alex Morgan`, `alex.dev`, `you@example.com`, and `your-username` to catch every occurrence quickly.

> **Theme reset:** To clear a saved theme preference in your browser, run `localStorage.removeItem('portfolio-theme')` in the console.

---

## Deploy

Everything is static — pick whichever host you prefer. After deploying, paste your live URL and repository URL into the top of this README.

### GitHub Pages

1. Create a new **public** repository on GitHub (for example, `developer-portfolio`). Do not add a README or `.gitignore` if you plan to push these files.
2. In this folder, initialize Git and push:

   ```bash
   git init
   git add .
   git commit -m "Build developer portfolio"
   git branch -M main
   git remote add origin https://github.com/your-username/developer-portfolio.git
   git push -u origin main
   ```

3. On GitHub, open **Settings → Pages**.
4. Under **Build and deployment**, choose **Deploy from a branch**, select branch `main` and folder `/ (root)`, then save.
5. Your site will be live at `https://your-username.github.io/developer-portfolio/` after a minute or two.

### Vercel

1. Push the project to GitHub (steps above).
2. Go to [vercel.com](https://vercel.com) → **Add New → Project** and import the repository.
3. Framework preset: **Other**. Build command: leave empty. Output directory: `./` (or leave default).
4. Click **Deploy**. Vercel gives you a live URL such as `https://developer-portfolio.vercel.app`.

### Netlify

1. Go to [app.netlify.com](https://app.netlify.com) → **Add new site → Deploy manually** and drag this project folder into the drop zone, **or** connect your GitHub repository.
2. Build command: leave empty. Publish directory: `.`.
3. Click **Deploy site**.

### Post-deploy checks

- [ ] `index.html` loads at the live URL with fonts and project images visible.
- [ ] Replace the two placeholder URLs at the top of this README.
- [ ] Toggle dark/light theme; reload and confirm the choice persists.
- [ ] Test the mobile menu at a narrow width (links close the drawer, `Escape` closes it).
- [ ] Filter projects and open at least one case-study modal (close with `Escape`, backdrop click, and the × button).
- [ ] Contact form validates empty/invalid fields; copy-email shows a toast.
- [ ] "View résumé" opens `resume.html`; "Print / Save as PDF" hides the toolbar in the printout.
- [ ] Replace all placeholder text, links, and project details from the table above.

---

## Task 1 Requirements Checklist

| Requirement | Where it lives |
| --- | --- |
| Semantic HTML5 structure (Header, Hero, About Me, Skills Grid, Featured Projects, Contact) | `index.html` |
| Resume credentials showcased | Journey section in `index.html` + `resume.html` |
| Tech stack skills | Skills section in `index.html` |
| Contact links | Hero, Contact section, footer |
| Mobile-first responsive layout (Flexbox / CSS Grid) | `styles.css` (base styles + `min-width` breakpoints) |
| Dark / light theme toggle | Header button + CSS tokens + `script.js` |
| Smooth scrolling navigation | `html { scroll-behavior: smooth; }`, sticky nav + active-section highlighting |
| Mobile hamburger menu | `#menu-toggle`, `#primary-nav`, `#nav-backdrop` + drawer styles |
| Project modal popups | `<dialog id="project-modal">` + `projectData` in `script.js` |
| Project filters | Filter bar + `applyFilter()` in `script.js` |
| Contact form with validation | `#contact-form` + validation/mailto logic in `script.js` |
| Live deployment & public repo | Ready to deploy — see [Deploy](#deploy) (not performed for you) |

---

## Notes

- **No tracking, no analytics, no cookies.** The only stored value is the optional theme preference in `localStorage`.
- **Contact form:** it intentionally uses a `mailto:` handoff so the site stays fully static. If you prefer an inbox-style form later, you can connect a service such as Formspree or Netlify Forms and swap the submit handler.
- **Fonts:** Space Grotesk, Inter, and JetBrains Mono are self-hosted under the SIL Open Font License; license texts are in `assets/fonts/`. `assets/fonts/fonts.css` embeds the three WOFF2 files as data URIs so the typography still renders when you double-click `index.html` directly from disk (browsers block plain `file://` font requests for security). When served over HTTP the same file works identically — no change needed. If you'd rather load the `.woff2` files as separate requests, replace the `src` in `fonts.css` with `url("inter-latin-var.woff2") format("woff2")` and so on.
- **Project artwork:** The six SVG previews in `assets/projects/` are original decorative mockups created for this portfolio. Replace them with real screenshots of your work whenever you're ready.
- **Animations** respect `prefers-reduced-motion`, and the layout works without JavaScript (content remains readable; interactive enhancements require JS).
