# AgentOS · Observatory design system

## Direction
A control room at night. The user supervises a fleet of coding agents: they mostly watch,
approve gates, and intervene. Calm, precise, dense-but-quiet — Linear's restraint plus
Devin's sense of live agents working.

- **One focal point per view.** On Overview it is "Waiting on you"; on Board it is the
  lane with work needing a human.
- **Colour communicates, never decorates.** Gray builds structure. One accent.

## Tokens (`src/index.css`, RGB channels; Tailwind maps them in `tailwind.config.js`)

| Token | Value | Use |
|---|---|---|
| `--shell` | `8 9 10` | window chrome, sidebar |
| `--panel` | `14 15 17` | inset main work surface |
| `--card` | `21 22 25` | cards, inputs on panel |
| `--raise` | `28 29 33` | hover / selected |
| `--float` | `33 34 39` | popovers, dialogs, palette |
| `--ink-1..4` | 236 / 163 / 124 / 90 | primary · secondary · meta · faint |
| `--signal` | `142 151 255` | **only accent**: live agents, focus, selection |
| `--attention` | `240 180 84` | needs a human: review, blocked, gates |
| `--nominal` | `77 196 140` | success, completion |
| `--fault` | `239 108 96` | errors only — never a CTA or toggle |
| `--rule-1/2/3` | white @ .055 / .085 / .13 | borders, quiet → emphasis |

Tailwind: `bg-panel`, `bg-card`, `text-ink`, `text-ink-2/3/4`, `bg-signal/10`,
`text-attention-hi`, etc. Legacy names (`slate`, `cyan`, `violet`, `crimson`, `emerald`,
`amber`…) are remapped onto these tokens — prefer semantic names in new code.

## Depth & spacing
- **Depth:** borders (rgba rules, usually as `box-shadow: inset 0 0 0 1px`) + tonal surface
  steps. Real shadows only on floating layers (`--lift-overlay`). No glass, no glow.
- **Grid:** 4px. Controls 28px tall (32px for prominent CTAs). Rows 30px (nav) / 44px (list).
- **Radius:** 4 (chips, kbd) · 6 (buttons, nav items) · 8 (cards) · 12 (workspace frame, dialogs).
- **Frame:** sidebar 240px on `--shell`; workspace inset 8px with 12px radius on `--panel`.

## Typography
- Geist Variable (sans), Geist Mono Variable (code, branches, paths, hashes only).
- Base 13px. Scale: 11 · 12 · 13 · 15 · 18 · 22 · 28. Floor is 11px — never smaller.
- Hierarchy via weight + ink tier first, size second. Headings 600 with negative tracking
  (−0.015em at 18px, −0.03em at 28px). Labels are sentence case, 500 weight — no
  `uppercase tracking-widest`.
- `tabular-nums` on every dynamic number.

## Signature patterns
- **StatusGlyph** (`src/components/shared/StatusGlyph.tsx`): one shape per lifecycle state —
  dashed ring (backlog), quarter (claimed), rotating arc (running), half-fill (review),
  bar (blocked), filled cross (failed), filled check (done). Use instead of coloured dots.
- **Heartbeat** (`.heartbeat`): radiating pulse on live-agent dots only.
- **Running sweep** (`.running-border`): slow conic sweep on cards whose agent is working.
- **AgentMark** (`src/components/shared/AgentMark.tsx`): single-initial monogram, low-sat role
  hue; `live` adds a signal dot. AgentAvatar = role icon variant for larger contexts.
- **Waiting-on-you surfaces:** amber-tinted list (`bg-attention/[0.025]` + amber inset rule).

## Components
- **Button primary** — 28px h · 0 12px · 6px r · 13px/500 · `bg ink-1`, `text shell`, hover white.
- **Button secondary** — `white/.045` fill + `rule-2` inset ring; hover `.075` + `rule-3`.
- **Icon button** — 28×28, ink-3 → ink-1 on hover.
- **Task card** — `--card`, 8px r, 12px pad, glyph + 2-line title, meta row (state · branch chip · AgentMark).
  Selected: signal ring + 4px signal/10 halo.
- **Tabs** — `.os-session-tabs`: 40px, 13px/500, ink-1 2px underline on active, pill counts.
- **Instrument strip** — single bordered container split into cells (not separate KPI cards);
  12px ink-3 label, 26px/600 value.
- **Inputs** — darker than surroundings (`black/.2`), `rule-2` ring, signal ring + 3px halo on focus.
- Shared CSS lives in `src/components/layout/observatory.css` (`os-*` classes).

## Motion
- Ease `cubic-bezier(0.23,1,0.32,1)`; UI transitions 120–220ms; press `scale(.97)`.
- No animation on high-frequency actions (palette, nav). Respect reduced motion.
