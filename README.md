## Faizhadif.me

Six-page static personal portfolio built with HTML and Tailwind CSS. The visual direction keeps the existing dark palette, glass navigation, and neon-green accent. Dark mode is the default; a premium light mode is available from the sun/moon control and the selected preference is saved in the browser.

### Portfolio pages

- `index.html` - Home
- `about.html` - Profile
- `education.html` - Academic history and certificates
- `projects.html` - Selected work and project details
- `qualities.html` - Personal qualities and working approach
- `contact.html` - Contact details and WhatsApp message composer

Content that needs owner confirmation before final submission is tracked in `PORTFOLIO-CONTENT-TRACKER.md`.

### Requirements
- Node.js (LTS recommended)

### Install
- `npm ci`

### Development (auto rebuild)
- `npm run dev`

This watches your HTML files and rebuilds Tailwind into `assets/tailwind.css`.

### Build (for deploy)
- `npm run build`

The site uses the generated `assets/tailwind.css` file; keep it with the HTML pages when publishing. Full-page captures for all six pages are in `submission/screenshots/`; `index-light-full.png` is an extra light-mode sample. The compiled submission PDF in `output/pdf/` contains a cover, six dark-mode page captures, and the light-mode Home sample.
