# Rohan Malhotra — Portfolio

Source for [rohanm.org](https://rohanm.org): applied AI, robotics, and
quantitative systems. The app lives in [`Ashif`](./Ashif) and deploys to GitHub
Pages from `main` (see `.github/workflows/github-pages.yml`).

## Local development

```bash
cd Ashif
npm ci
npm run dev       # http://localhost:5173
npm run lint
npm run build     # outputs Ashif/dist
```

While Vite is running, [phone preview](http://localhost:5173/scripts/phone.html)
opens the site at three viewport sizes with a rotation control. This page stays
out of the production build. It shows layout and hot updates. Test gestures and
Safari-specific behavior on hardware before shipping.

## Stack

- React 19, Vite 7 and Tailwind CSS v4. Transitions use CSS and the Web Animations API.
- A procedurally modeled Three.js robot can fetch, wave and dance. Drag to orbit,
  drag the toy to move it or tap the floor to throw. **Explore** opens the
  [park](http://localhost:5173/?room=park), [office](http://localhost:5173/?room=office)
  or [lab](http://localhost:5173/?room=lab) in the same WebGL context. The
  [phone preview](http://localhost:5173/scripts/phone.html?room=office) also
  accepts these room links.
- **How I built it** walks through the real IBM project. In the browser, the
  camera overlay projects the 3D toy bounds and a state machine drives
  retrieval. The YOLO11 results describe the real project.
- Room geometry is generated on demand under `src/components/hero/scene/rooms`.
  Run `node --test scripts/rooms.test.mjs` from `Ashif` to check floor
  clearance, camera cutaways and disposal without a browser.
- Responsive WebP posters paint first. The renderer loads on idle near the
  viewport and pauses offscreen. Reduced motion, data saver, software WebGL
  and very slow devices can opt in with the play button.
- A local variable Mona Sans file covers page headings and body copy.
  The résumé uses the system serif face and prints on US Letter.
- Light and dark themes. The site opens in light mode until a visitor picks one.
- `npm run build` also renders the page on the server
  (`Ashif/src/entry-server.jsx`) and writes that HTML into `dist/index.html`
  (`Ashif/scripts/prerender.mjs`), so the page paints before any JavaScript
  runs; React then hydrates it. Anything the first render shows has to come out
  the same on the server and in the browser, so values only the browser knows
  (theme, time, saved drafts) are read after mount or through
  `useSyncExternalStore` with a server snapshot.

## Structure

```
Ashif/src
├── App.jsx                  # page shell + #/resume route
├── index.css                # design tokens (dark/light), utilities
├── data/portfolioData.js    # all content: profile, experience, projects, research…
├── components/
│   ├── primitives/          # Section, SectionHeader, Reveal, Button, TechList
│   ├── theme/               # ThemeProvider (light/dark, circular reveal toggle)
│   ├── nav/                 # navbar + ⌘K command palette
│   ├── hero/                # three.js robot fetch demo
│   ├── experience/  projects/  research/  about/  education/
│   ├── rohangpt/            # chat UI
│   ├── contact/  footer/
│   └── resume/              # printable résumé view at #/resume
├── services/rohangptService.js
└── lib/ hooks/
```

## Editing content

Almost everything on the page comes from `Ashif/src/data/portfolioData.js`.
Add a project there and it shows up in the projects section, the archive, the
command palette, and RohanGPT's quick answers.

Images live in `Ashif/public/img` as optimized WebP. Full-size originals are
kept, undeployed, in `Ashif/source-images`. Papers are in `Ashif/public/papers`
and logos in `Ashif/public/website-photos`. Use `assetUrl('img/…')` for public
files so the relative `base` keeps working on GitHub Pages.

The website résumé uses the copy in `Ashif/src/components/resume/resumeData.js`
and the layout in `Ashif/src/styles/resume.css`. After editing, open `/#/resume`
in Chromium, print on Letter at 100% with no browser headers or footers, and
verify the single page before replacing `Ashif/public/Rohan_Malhotra_Resume.pdf`
and `Ashif/public/website-photos/resume/Rohan_Malhotra_Resume_2026.pdf`.
The job-specific versions under `resumes/` are separate.

## RohanGPT

Common questions are answered instantly from the local profile data. Open-ended
questions need a server endpoint (the Netlify function in `netlify-api/`):

```bash
VITE_ROHANGPT_API_URL=https://your-server.example/api/chat
```

The frontend never bundles an API key.
