# MAYS-JM-DOC-DESIGN-DEBT-REGISTER.md


**Task:** `MAYS-JM-DOCUMENTATION-LIFECYCLE-ORCHESTRA-01` · **Wave C — Design Debt Register**


Prioritized register of **12** remaining design-system improvements (derived from, and a subset of, the 19 DS01–DS19 items reconciled in `MAYS-JM-DOC-DESIGN-SYSTEM-RECONCILIATION.md`). The condensed list is mirrored in `docs/DESIGN_SYSTEM.md` under **Known design debt**.


| Task ID | Existing Evidence | User-Facing Impact | Technical Impact | Dependencies | Priority | Scope | Visual Acceptance | Workspace | Wave |

|---|---|---|---|---|---|---|---|---|---|

| DS01-debt | ConsentGate/PrivacyNotice utility not explicit; styling implicit | Consent UI clarity; user may not recognize consent actions visually | Dedicated utility class and token set; accessibility validations | DESIGN_SYSTEM.md § Farben, § Komponenten; existing consent UI components | P2 | Medium | Explicit consent utility with color/contrast validations | Career + HR design; living DESIGN_SYSTEM.md | Wave C |

| DS02-debt | Badge variants documented but radius/thresholds hardcoded | Inconsistent badge appearance across UIs; developers may invent variants | Formal token set for badge variants; radius and color-threshold tokens | DESIGN_SYSTEM.md § Komponenten → Score Badge; existing badge implementation | P1 | Low | Badge variant tokens with documented radius/thresholds | Living DESIGN_SYSTEM.md | Wave C |

| DS03-debt | No Tag component documented or implemented | Missing component may lead to inconsistent skill tag rendering | Design and implement Tag component if needed; or document as NOT_APPLICABLE | Investigate skill/tag usage in career/HR; DESIGN_SYSTEM.md § Komponenten | P3 | Low | Tag component design or formal NOT_APPLICABLE ruling | Career design; living DESIGN_SYSTEM.md | Wave C |

| DS06-debt | City suggestion hover not implemented | Users may expect city selection UI; absence may confuse | Design city suggestion component with accessible hover if needed | Investigate job location preference features; DESIGN_SYSTEM.md § N/A | P3 | Medium | City suggestion hover component with accessible focus | Career design | Wave C |

| DS08-debt | Drag-over state not documented; drag-drop may exist without styling | Users drag-interacting may miss visual feedback; keyboard users lack alternatives | Document drag-over state with accessible focus indicators and keyboard alternatives; or mark NOT_APPLICABLE | Investigate CV builder drag-drop; DESIGN_SYSTEM.md § N/A | P2 | Medium | Drag-over state with focus/keyboard docs | Career + CV design | Wave C |

| DS10-debt | No salary styling documented; salary may appear without visual consistency | Salary display may look inconsistent across UIs | If salary display needed, design with accessible formatting; document as new token set | Investigate salary field in job details; DESIGN_SYSTEM.md § N/A | P4 | Low | Salary styling convention or NOT_APPLICABLE ruling | Career design | Wave C |

| DS12-debt | No sources information icon documented | Job source attribution may lack visual consistency; transparency reduced | Design source attribution icon if needed; add accessible alt text | Investigate job source attribution features; DESIGN_SYSTEM.md § N/A | P3 | Low | Source information icon with accessible alt text | Career design | Wave C |

| DS15-debt | No Z-index scale documented; z-index used implicitly in layering | Layering issues possible; modals/overlays may stack incorrectly | If z-index used, document a scale; otherwise mark NOT_VERIFIED with rationale | Review component layering; DESIGN_SYSTEM.md § N/A | P3 | Low | Z-index scale documentation or NOT_VERIFIED ruling | Career + HR design | Wave C |

| DS16-debt | No shadow scale documented; shadows used implicitly | Shadow style inconsistency; accessibility risks for reduced-motion users | If shadows used, document shadow scale with reduced-motion support; otherwise NOT_VERIFIED | Review component shadow usage; DESIGN_SYSTEM.md § Accessibility | P3 | Medium | Shadow scale with reduced-motion support or NOT_VERIFIED ruling | Career + HR design | Wave C |

| DS17-debt | No transition/duration tokens documented; transitions may exist | Transition duration inconsistency; may cause disorientation without reduced-motion support | If transitions exist, document duration tokens with reduced-motion media query; otherwise NOT_VERIFIED | Review component transitions; DESIGN_SYSTEM.md § N/A | P3 | Medium | Transition duration tokens with reduced-motion support or NOT_VERIFIED ruling | Career design | Wave C |

| DS18-debt | Border radius scale only documented for buttons (8-10px); no formal scale | Component radius inconsistency; focus indicators may be clipped | Formalize radius scale (sm/md/lg/full); document all component radius usages | Review component radius usage; DESIGN_SYSTEM.md § Buttons | P2 | Medium | Radius scale documentation with all component usages | Living DESIGN_SYSTEM.md | Wave C |

| DS19-debt | No dark-mode architecture documented; theme support category exists without implementation | No dark-mode support; accessibility gap for low-vision users | Implement dark-mode design tokens; add prefers-color-scheme media query; validate contrast | Design token mapping; ADD dark-mode section to living DESIGN_SYSTEM.md | P1 | High | Dark-mode design tokens + media query + contrast validations | Living DESIGN_SYSTEM.md; actual CSS/TSX not changed per Wave C scope | Wave C (design doc only) |
