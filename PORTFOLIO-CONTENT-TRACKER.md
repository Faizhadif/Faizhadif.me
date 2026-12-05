# Portfolio content and submission tracker

Status: six-page prototype content assembled from the pre-split portfolio snapshot at `backups/index_latest_backup.html` and local assets. Dark mode is the default, with a premium light mode and a saved theme preference. Updated 5 December 2026.

## Source-backed content currently used

- Name and role: Faiz Hadif; Web Developer & UI Engineer.
- Contact details: `faizhadif3@gmail.com`, `+60 13-828 0843`, Kangar, Perlis, Malaysia. Reused from the pre-split Contact section.
- Academic history: Diploma in Information Technology at Politeknik Tuanku Syed Sirajuddin (Oct 2022-Sept 2025); BSc (Hons) Computer Science (Software Engineering) at Universiti Teknikal Malaysia Melaka (Oct 2025-Sept 2028). Reused from the pre-split Education section.
- Certificates: six existing certificate entries and images reused from the pre-split portfolio.
- Work: eight existing portfolio cards, images, links, descriptions, and technology labels reused without assigning academic/freelance/client origin.
- Profile portrait and project/education images are existing local assets.

These items are verified against the workspace source, not independently confirmed by Faiz.

## Draft content requiring owner confirmation

- Confirm spelling, dates, program titles, certificate names, issuers, and award/recognition details before final submission.
- Confirm email, phone/WhatsApp, and location are still current and intended for public use.
- For each project, identify whether it was academic, freelance, employment/client, personal, or a concept/mockup; confirm role, collaborators, and permission to display client work.
- Review the four personal qualities on `qualities.html` (structured thinking, systems perspective, clarity-first design, practical builder). They are inferred from existing education and project copy, not direct personal statements.
- The PDF includes the existing URL `https://faizhadif.me/`; the updated six-page prototype is local and has not been deployed. The public page observed during this task still showed the earlier one-page navigation.

## Deliverable checklist

- [x] Six linked HTML pages: Home, About, Education, Projects, Qualities, Contact.
- [x] Dark/light theme selector with sun/moon icons; dark is default and the preference persists in browser storage.
- [x] Desktop and mobile visual review on every route, including the mobile theme selector at 320 px.
- [x] Full-page desktop screenshots for every route in `submission/screenshots/`; includes an extra Home screenshot in light mode.
- [x] Submission PDF with a cover, all six dark-mode page captures, and a light-mode Home sample in `output/pdf/`.
- [ ] Confirm contact/academic details, project roles and origins, and personal-quality wording before final submission.
- [ ] Deployment only after a separate explicit request.

## Verification notes

- `npm.cmd ci` and `npm.cmd run build` completed. The dependency installation reported two high-severity advisories; they were not investigated or changed as part of this portfolio implementation.
- Desktop checks used a 1440 px viewport (including a 1024 px header fit check); mobile checks used 390 px and 320 px viewports. The mobile menu/theme selector, saved theme preference across reload/navigation, project filters, project-detail modal, and light-mode contact composer were reviewed in the isolated preview. Browser console reported no errors.
- The final PDF contains eight pages. All pages were rendered and visually reviewed with PyMuPDF because Poppler commands were not available in this environment.
- No production deployment was performed.
