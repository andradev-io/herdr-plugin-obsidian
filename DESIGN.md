---
name: herdr-plugin-obsidian site
description: Dark, monospace, terminal-native landing page for the Obsidian-in-herdr plugin
colors:
  bg: "#0d0d12"
  surface: "#14141b"
  border: "#262633"
  text: "#d4d4dc"
  muted: "#8f8f9d"
  accent: "#9d7cff"
  accent-hover: "#b49aff"
  accent-soft: "rgba(157, 124, 255, 0.12)"
  term-bg: "#0a0a0f"
  traffic-red: "#ff5f57"
  traffic-yellow: "#febc2e"
  traffic-green: "#28c840"
  selection-text: "#f2f0ff"
typography:
  display:
    fontFamily: "ui-monospace, 'JetBrains Mono', 'Fira Code', Menlo, Consolas, monospace"
    fontSize: "clamp(30px, 5vw, 46px)"
    fontWeight: 800
    lineHeight: 1.15
    letterSpacing: "-0.02em"
  headline:
    fontFamily: "ui-monospace, 'JetBrains Mono', 'Fira Code', Menlo, Consolas, monospace"
    fontSize: "24px"
    fontWeight: 700
    lineHeight: 1.3
    letterSpacing: "-0.01em"
  body:
    fontFamily: "ui-monospace, 'JetBrains Mono', 'Fira Code', Menlo, Consolas, monospace"
    fontSize: "15px"
    fontWeight: 400
    lineHeight: 1.65
  label:
    fontFamily: "ui-monospace, 'JetBrains Mono', 'Fira Code', Menlo, Consolas, monospace"
    fontSize: "12px"
    fontWeight: 500
    lineHeight: 1.4
    letterSpacing: "0.14em"
  small:
    fontFamily: "ui-monospace, 'JetBrains Mono', 'Fira Code', Menlo, Consolas, monospace"
    fontSize: "13.5px"
    fontWeight: 400
    lineHeight: 1.6
  button:
    fontFamily: "ui-monospace, 'JetBrains Mono', 'Fira Code', Menlo, Consolas, monospace"
    fontSize: "14px"
    fontWeight: 600
    lineHeight: 1.65
  chrome:
    fontFamily: "ui-monospace, 'JetBrains Mono', 'Fira Code', Menlo, Consolas, monospace"
    fontSize: "11px"
    fontWeight: 500
    lineHeight: 1.4
rounded:
  xs: "4px"
  sm: "8px"
  md: "10px"
spacing:
  sm: "12px"
  md: "24px"
  lg: "72px"
components:
  button-primary:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.bg}"
    rounded: "{rounded.sm}"
    padding: "11px 22px"
  button-ghost:
    backgroundColor: "transparent"
    textColor: "{colors.text}"
    rounded: "{rounded.sm}"
    padding: "11px 22px"
  card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    rounded: "{rounded.md}"
    padding: "24px"
---

# Design System: herdr-plugin-obsidian site

## Overview

**Creative North Star: "The terminal is the brand."** (inferred — the qualitative interview timed out unanswered; every choice below traces to shipped code, not invention.)

The page is an extension of the product it sells: a TUI plugin. It is dark-first, monospace throughout, and flat — elevation comes from border contrast and surface steps, never shadows. The single purple accent (#9d7cff) marks everything interactive or primary: links, active nav, the primary button, keywords in headings. Screenshot frames imitate terminal windows (traffic-light dots, dark title bar) so real captures sit in a native-looking chrome.

**Key Characteristics:**
- Monospace is semantic, not costume — the product lives in a terminal (code/data context per the design system).
- Flat surfaces, 1px borders (#262633), one surface step above the page background.
- One accent, used sparingly: ≤10% of any viewport.
- Generous vertical rhythm: 72px section padding, 36px+ before grids.

## Colors

One violet accent over a near-black neutral ramp; all values are shipped CSS custom properties from `site/index.html`.

### Primary
- **Terminal Violet** (#9d7cff): links, primary button fill, accent words in headings, command names in tables, brand mark. Hover steps to #b49aff.

### Neutral
- **Void** (#0d0d12): page background.
- **Surface** (#14141b): cards, nav bar, terminal title bars, kbd keys.
- **Hairline** (#262633): every border on the page; also the inactive traffic-light dot.
- **Body Text** (#d4d4dc): primary copy, ~13:1 on Void.
- **Muted Text** (#8f8f9d): secondary copy, captions, table descriptors (~6.5:1 on Void — passes AA at body size).
- **Terminal Black** (#0a0a0f): code blocks and screenshot frames, one step darker than the page so they read as recessed.

### Terminal chrome
- **Signal Red** (#ff5f57), **Signal Amber** (#febc2e), **Signal Green** (#28c840): the three window dots on terminal frames only, never UI status colors.
- **Selection Tint** (#f2f0ff text on a 35% violet field): ::selection only.

### Named Rules
**The One Voice Rule.** The violet accent appears only on interactive elements and the few words that carry the pitch. If a section needs accent for structure, the structure is wrong.

## Typography

**Display/Body Font:** ui-monospace stack (JetBrains Mono → Fira Code → Menlo → Consolas).

**Character:** One family, four roles. Weight and size carry the entire hierarchy; there are no secondary typefaces.

### Hierarchy
- **Display** (800, clamp(30px, 5vw, 46px), 1.15, -0.02em): the hero headline only. Accent-colored `<em>` spans mark the pitch phrase.
- **Headline** (700, 24px, -0.01em): section headings; accent `<em>` spans allowed.
- **Body** (400, 15px, 1.65): copy, constrained to ~640px measures.
- **Label** (500, 12px, 0.14em tracking, uppercase): footer meta only (inferred role; the shipped `.eyebrow` pattern is retired by polish — do not reintroduce kickers).
- **Small** (400, 13.5px, 1.6): card body, table cells, figcaptions (12.5px captions variant).
- **Button** (600, 14px, 1.65): CTA labels.
- **Chrome** (500, 11px): terminal-frame title bar text only.

### Named Rules
**The Weight-Only Rule.** Hierarchy comes from weight and size steps alone. No all-caps headings, no letter-spaced display text.

## Layout

Single column, `max-width: 1060px`, 24px side gutters. Sections breathe at 72px vertical padding (52px under 760px). Two-column grids (features, screenshots) collapse to one under 760px. Nav is sticky with blurred translucent background — the only blur on the page, functional (scroll legibility), not decorative.

## Elevation & Depth

No shadows anywhere. Depth is three flat steps: Void (page) → Surface (components) → Terminal Black (recessed frames). Borders do the separating. The terminal frames earn depth by being *darker* than the page, the inverse of card elevation.

### Named Rules
**The Flat Rule.** If a design needs a shadow to read, the border contrast is wrong. Fix the border.

## Shapes

Consistent 10px radius on large containers (cards, shots, terminal frames), 8px on controls (buttons, code blocks). Keyboard keys in keymaps use 4px (kbd). No pill radii; no clipped corners.

## Components

### Buttons
- **Shape:** 8px radius, 11px × 22px padding.
- **Primary:** Terminal Violet fill, Void text, 600 weight. Hover: #b49aff fill.
- **Ghost:** transparent, Hairline border, Body Text. Hover: violet border + violet text.

### Cards / Containers
- **Corner Style:** 10px.
- **Background:** Surface.
- **Shadow Strategy:** none — 1px Hairline border only.
- **Internal Padding:** 24px.
- **Card h3:** violet `▸` prefix marker.

### Terminal frames (signature component)
Dark title bar (Surface) with traffic-light dots and a filename label; body is Terminal Black holding a real screenshot at full width. This chrome is what makes captured ANSI PNGs feel native.

### Code blocks
Terminal Black, 8px radius, 16px × 18px padding; muted comments, violet command tokens.

### Tables
Full-width, Hairline borders, Surface header row with uppercase 11.5px muted labels; first column violet (command names), last column muted.

## Do's and Don'ts

### Do:
- **Do** keep every screenshot inside a terminal frame with traffic-light dots.
- **Do** use the accent only on interactive elements and pitch words.
- **Do** let weight and size carry hierarchy.

### Don't:
- **Don't** add shadows, gradients, or glass effects beyond the nav's functional backdrop blur.
- **Don't** introduce kickers/eyebrows above headings — headings speak for themselves (retired by polish).
- **Don't** add a second accent color or a light theme.
- **Don't** fabricate imagery: every screenshot must come from `demo/capture.sh` runs.
