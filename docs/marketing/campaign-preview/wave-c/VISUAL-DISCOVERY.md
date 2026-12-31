# Wave C Visual Discovery

**Task:** `MAYS-MARKETING-CAMPAIGN-01-WAVE-C`
**Baseline reviewed:** public preview commit `b29b44bfac761cbb9da883bc7bd48f0f815c7087`
**Mode:** live visual review before Wave C changes; public-safe preview pages only.
**Result:** baseline was technically clean and readable, but visually closer to a technical documentation page than a high-quality advertising campaign.

## Reviewed pages and viewports

Live preview pages reviewed: Campaign Hub, P01, P02, P04, P08, P13 at **320, 390, 430, 768, 1440 px**. Additional baseline captures for Hub desktop/mobile are stored under `evidence/before/`.

## Soll-Ist-Matrix (before Wave C)

| Area | Design C.2 target (Soll) | Observed baseline (Ist) | Gap / action |
| --- | --- | --- | --- |
| First impression | High-quality advertising campaign, emotional and curious | Structured preview/template feel; small hero copy, technical preview notes prominent | Redesign Hero/Hub into a campaign-led editorial layout; reduce technical framing |
| Hero | Large-format C.2 visual, hook, short story, direct product link | Generic `JOBS` placeholder visual on Hub; text-heavy hero; preview boxes dominate | Large P01 image concept in hero stage + JOBS world map; concise provided hero working draft |
| Image composition | Motifs get substantial space; poster-like presence | Candidate images small (approx. 534×346 on desktop), many equal small cards | Feature P01/P02 cards with large poster visuals; big motif hero poster; placeholders as designed projections |
| Typography | Hook and resolution clearly distinguishable; natural capitalization | Large serif used, but title wraps awkwardly (e.g. P01); technical eyebrow labels clutter | Tighter editorial hierarchy; hero display scale; reduced technical eyebrow; balanced responsive sizes |
| Navigation | Intuitive theme discovery; motif links feel like a campaign | 13 identical cards in one flat grid; campaign dramaturgy invisible | Group motifs into five acts (Neugier, Wiedererkennung, Fähigkeiten, Neue Möglichkeiten, Finale); prev/next motif navigation |
| Colors | Design C.2: `#0D1C2A`, `#19D1E6`, `#F4E9D1`, `#FFD526`, `#927452` | Older dark/teal palette, brass accents muted; little yellow accent | Apply exact C.2 tokens; night blue depth, turquoise projection, cream text, yellow CTA/points, brass analog accents |
| Product link | Visible entry into Mays-Jobsearch | Present, but buried among preview notes and many similar links | Clear primary yellow CTA in hero and dedicated product-entry band |
| Mobile | Image, text and CTA work together | Content stacked acceptably, but long technical page and tiny visuals | Card hierarchy, act dividers, large poster crops; 320–1920 responsive checks |
| Series recognition | All motifs feel like one campaign | Shared CSS only; Hub visually generic; P01/P02 stronger than placeholders | Reusable JOBS world-map signature, poster containers, act system, consistent component styling |

## Key observations

- **Technically solid, creatively under-expressed:** 14 pages, no overflow/console errors, brand link and noindex worked, but the Hub lacked a single dominant visual idea.
- **P01/P02 already carry the strongest campaign content:** their illustration concepts were under-used at small 16:9 sizes inside equal cards.
- **Storytelling was flat:** motif ordering existed only as P01–P13 sequence, without the campaign acts.
- **Technical preview chrome competed with the campaign:** preview notes and implementation-styled labels appeared inside the visual area.
- **Action chosen:** Wave C redesign focused on Hub hero, campaign acts, motif overview, P01/P02 poster emphasis, digital JOBS signature and recurring components, while preserving public-safe draft content and all technical/SEO isolation.
