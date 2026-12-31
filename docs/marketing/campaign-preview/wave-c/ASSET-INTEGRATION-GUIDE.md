# Asset Integration Guide — Wave C

## Asset lifecycle

```text
PLACEHOLDER → IMAGE_CONCEPT → VISUAL_CANDIDATE_V01 → OWNER_REVIEW → VISUAL_CANDIDATE_V02 → OWNER_APPROVED_MASTER → WEB_AND_SOCIAL_VARIANTS → PUBLICATION_READY
```

Current Wave C public preview state: **P01/P02 = `VISUAL_CANDIDATE_V01` synthetic SVG concept drafts**; P03–P13 = `PLACEHOLDER`. Final photography remains `OWNER_REVIEW_REQUIRED`; final visual approval is not granted. SVG placeholders/concepts are not final C.2 advertising photography.

## P01 / P02 image concepts

- **P01 — Die Entstehungsgeschichte:** elegant office, calm person at laptop, nervous anthropomorphic antique filing cabinet, paper stacks, subtle cyan helping-hand glow, JOBS wall projection + dotted world map, brand/domain visible. Humor from absurd bureaucracy, not from humiliating the person.
- **P02 — Unbekannt?:** elegant office architecture, self-satisfied old signpost pointing to familiar paths, inconspicuous turquoise glowing door, curious person discovering the new path, JOBS projection + dotted world map, brand/domain visible. Ironic skepticism, no disgust, no competitor disparagement.
- Candidate files:
  - `scripts/campaign/visuals/p01/MAYS-WEHE-P01-C2-DE-LINK-v01-candidate.svg`
  - `scripts/campaign/visuals/p02/MAYS-WEHE-P02-C2-DE-LINK-v01-candidate.svg`
- Both use the C.2 palette and remain clearly labeled `Bildkonzept V01 · synthetischer Entwurf, keine finale Fotografie`.

## Slots and replacement workflow

- Image containers and cards expose `data-asset-slot` and `data-asset-id`; visual dimensions are controlled by CSS aspect-ratio/object-fit so new assets do not shift layout.
- Source of truth for candidates: `scripts/campaign/registries/assets.json` (`candidateAssets` with `sourcePath`, `version`, `sha256`, `approvalStatus`, `publicationStatus`).
- To replace a candidate or add a final image without changing the page architecture:
  1. Add a new versioned image file (keep old version; never overwrite in place).
  2. Update the matching asset record/version, dimensions, alt text, image origin/source notes and SHA-256 checksum.
  3. Keep the motif ID and route path stable; do not change slugs/routes for image updates.
  4. Run `npx vitest run tests/campaign tests/seo` and preview build; verify layout at 320/390/430/768/1440/1920 and no horizontal overflow.
  5. For final assets, record owner visual approval and rights/AI-transparency notes before any production publication; `finalVisualApproval` remains separate from technical preview readiness.

## Content & layout requirements for new images

- Wide hero/poster images should work in 16:9 (current candidate) or 4:5 master; keep key subject in safe center area for mobile crops; place brand/domain visibly on final creatives.
- Provide meaningful German alt text; no real applicant/CV data, no third-party logos, no unapproved claims, no invented statistics/location data.
- Final web variants should use optimized responsive sizes; current preview uses SVG concept drafts only, no 208-variant production run.
- No external image hosts in preview; assets remain local under `scripts/campaign/visuals/` / `campaign-assets/preview/`.
