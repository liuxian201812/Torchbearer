# Research catalogue

This directory builds the static catalogue at `/Torchbearer/`. The six studies in `src/data/records.json` come from section 5 of the Torchbearer manuscript. Their vector illustrations in `public/figures/` are panels from its Figure 3. Additional work is recorded in `src/data/showcase.json` and in the other work collections imported by `src/lib/catalogue.js`, including the acoustics and optics studies in `src/data/acoustic-works.json`.

## Develop and preview

From this directory with Node 24 and npm, run:

```sh
npm ci
npm run build
npm run preview
```

Follow the local URL shown by Astro and open `/Torchbearer/`. Use `npm run dev` for live editing. The build emits a static site in `dist/`. KaTeX renders equations at build time. All figures, styles and fonts are served with the site.

## Update a record

Each entry represents one independent work. English pages use `/work/TB-W001/` and Chinese pages use `/zh/work/TB-W001/` under the same base. Each work page includes an introduction with numbered references, model and methods, and results and significance. First visits open in English. Selecting a language keeps readers on the same study and preserves that preference for subsequent pages. Retired addresses in `src/data/legacy-work-links.json` redirect to the corresponding work.

Store English text in each record and the Chinese equivalents in its `zh` object. Use `context` for the introduction and `interpretation` for the physical implications. Each holds an ordered list of paragraphs. Number citations in the text as [1] or [1,2] to match the shared reference list. Optional publicDetails entries supply a heading and text for discussions of specific results. Bibliographies retain the original publication title. Use the same English-labelled figure file in both languages. Translate the figure caption and accessible description in the Chinese record.

`src/data/taxonomy.json` groups works by research field and by research area within each field. Each area lists the IDs of its works. A work may appear in two areas, and each field counts it once. English and Chinese category labels show these totals in parentheses. The catalogue lists fields and research areas in descending order of work count and builds an index page for each. Retired category addresses in `src/data/legacy-archives.json` point to their current destinations.

`verification` is `unverified` or `human_verified`. The catalogue uses `human_verified` only for an explicitly assessed scientific revision. `conditions` states the model assumptions and `references` links to relevant literature. `equation` takes LaTeX and `symbols` explains the notation. Use public-facing text in every record collection; the website is built entirely from these records.

## Collaboration and publication

The header on each page provides the project email address, wenjiaxu@mail.ustc.edu.cn, with a copy button. On work pages, opening the email control also displays the work reference. The lightbulb toggles the colour theme. The site follows the reader’s system setting until the reader selects a theme. `PUBLIC_COLLABORATION_EMAIL` can override the address at build time.

With GitHub Actions selected as the Pages publishing source, the **Publish research catalogue** workflow deploys from `main`. The workflow builds using the locked dependencies and uploads only `dist/` after a successful build. Changes under `website/` also trigger publication.
