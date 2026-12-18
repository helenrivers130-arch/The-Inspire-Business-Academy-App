---
name: "The Inspire Business Academy — Modern Digital Academy"
description: "A warm, aspirational, image-led design system for The Inspire Business Academy across Public Website, Student Portal, and Admin Panel, supporting English and Urdu RTL."
---

## Overview

**Modern Digital Academy** is a warm, aspirational, energetic, and polished design system built for The Inspire Business Academy in Sadiqabad, Punjab, Pakistan. It balances an inviting, image-led editorial public presence (anchored on Soft Cream `#FFF9F0` and Midnight Navy `#14213D`) with crisp, focused learning and operational workspaces (anchored on Mist `#F4F7FB` and crisp White `#FFFFFF` surfaces). Every screen supports both English (LTR) and Urdu (RTL with `Noto Nastaliq Urdu`), with consistent hierarchy, generous breathing room, and restrained micro-interactions.

## Colors

The palette pairs authoritative Midnight Navy and Royal Indigo with energetic Electric Blue, Inspire Teal for progress and growth, and Warm Amber for awards and recognition. Semantic status colors are reserved strictly for state communication.

```yaml
colors:
  midnight-navy: "#14213D"
  royal-indigo: "#3949AB"
  electric-blue: "#4F7CFF"
  inspire-teal: "#14B8A6"
  warm-amber: "#F4B544"
  soft-cream: "#FFF9F0"
  mist: "#F4F7FB"
  pure-white: "#FFFFFF"
  ink: "#172033"
  slate: "#64748B"
  border-subtle: "#E5EAF2"
  success: "#15803D"
  on-success: "#FFFFFF"
  success-soft: "#DCFCE7"
  warning: "#D97706"
  on-warning: "#2A2A2A"
  warning-soft: "#FEF3C7"
  danger: "#DC2626"
  on-danger: "#FFFFFF"
  danger-soft: "#FEE2E2"
  light:
    primary: "#3949AB"
    on-primary: "#FFFFFF"
    primary-container: "#E8ECFF"
    on-primary-container: "#14213D"
    secondary: "#0F766E"
    on-secondary: "#FFFFFF"
    secondary-container: "#CCFBF1"
    on-secondary-container: "#134E4A"
    tertiary: "#9A6700"
    on-tertiary: "#FFFFFF"
    tertiary-container: "#FEF3C7"
    on-tertiary-container: "#451A03"
    error: "#DC2626"
    on-error: "#FFFFFF"
    error-container: "#FEE2E2"
    on-error-container: "#7F1D1D"
    background: "#FFF9F0"
    on-background: "#172033"
    surface: "#FFFFFF"
    surface-dim: "#F4F7FB"
    surface-container-lowest: "#FFFFFF"
    surface-container-low: "#F8FAFC"
    surface-container: "#F4F7FB"
    surface-container-high: "#E5EAF2"
    on-surface: "#172033"
    on-surface-variant: "#64748B"
    outline: "#64748B"
    outline-variant: "#E5EAF2"
  dark:
    primary: "#98A5FF"
    on-primary: "#0E2288"
    primary-container: "#2C3C9E"
    on-primary-container: "#DEE0FF"
    secondary: "#2DD4BF"
    on-secondary: "#003731"
    secondary-container: "#0F766E"
    on-secondary-container: "#CCFBF1"
    tertiary: "#F4B544"
    on-tertiary: "#432C00"
    background: "#0D1B36"
    on-background: "#F4F7FB"
    surface: "#14213D"
    surface-container-low: "#1A2948"
    surface-container: "#233356"
    on-surface: "#FFFFFF"
    on-surface-variant: "#B9C6EA"
    outline: "#8490B2"
    outline-variant: "#2E3F66"
```

## Typography

Headings use **Plus Jakarta Sans** for modern geometric clarity and warmth. Body and UI controls use **Inter** for crisp legibility at small sizes and tabular numeric alignment. Urdu content uses **Noto Nastaliq Urdu** with generous line-height (`1.9`+) and true RTL mirroring.

```yaml
typography:
  display-lg:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 52px
    fontWeight: 800
    lineHeight: 60px
    letterSpacing: -1px
  display-lg-mobile:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 32px
    fontWeight: 800
    lineHeight: 40px
    letterSpacing: -0.5px
  display-md:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 40px
    fontWeight: 700
    lineHeight: 48px
    letterSpacing: -0.75px
  display-md-mobile:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 28px
    fontWeight: 700
    lineHeight: 36px
    letterSpacing: -0.4px
  headline-lg:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 32px
    fontWeight: 700
    lineHeight: 40px
    letterSpacing: -0.5px
  headline-md:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 24px
    fontWeight: 700
    lineHeight: 32px
    letterSpacing: -0.25px
  headline-sm:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 20px
    fontWeight: 600
    lineHeight: 28px
    letterSpacing: 0px
  title-lg:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 18px
    fontWeight: 600
    lineHeight: 26px
    letterSpacing: 0px
  title-md:
    fontFamily: "Inter"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 24px
    letterSpacing: 0px
  body-lg:
    fontFamily: "Inter"
    fontSize: 17px
    fontWeight: 400
    lineHeight: 28px
    letterSpacing: 0px
  body-md:
    fontFamily: "Inter"
    fontSize: 15px
    fontWeight: 400
    lineHeight: 24px
    letterSpacing: 0px
  body-sm:
    fontFamily: "Inter"
    fontSize: 13px
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: 0px
  label-lg:
    fontFamily: "Inter"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0.1px
  label-md:
    fontFamily: "Inter"
    fontSize: 12px
    fontWeight: 600
    lineHeight: 16px
    letterSpacing: 0.2px
  label-sm:
    fontFamily: "Inter"
    fontSize: 12px
    fontWeight: 600
    lineHeight: 14px
    letterSpacing: 0.3px
  urdu-body:
    fontFamily: "Noto Nastaliq Urdu"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 32px
    letterSpacing: 0px
```

## Layout & Spacing

Public marketing pages use a centered container with a max-width of `1280px` and generous vertical section rhythm (`64px`–`96px` on desktop, `40px`–`56px` on mobile). All internal padding, grid gutters, and component gaps strictly follow an `8px` scale (with `4px` micro-steps). Minimum touch target height for interactive controls on mobile is `44px`.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 16px
  gutter-lg: 24px
  gutter-xl: 32px
  section-sm: 48px
  section-lg: 80px
  page-margin: 24px
```

## Elevation & Depth

Surfaces rely on crisp `1px` borders (`#E5EAF2`), tonal contrast between Soft Cream (`#FFF9F0`), Mist (`#F4F7FB`), and White (`#FFFFFF`), and soft, diffused navy-tinted ambient shadows (`0 10px 30px -10px rgba(20, 33, 61, 0.08)`). Interactive cards lift gently on hover without heavy drop shadows.

## Shapes

Cards use `16px`–`20px` rounded corners, hero panels and featured showcase containers use `24px`–`32px`, form inputs and buttons use `12px`, and status pills/badges use `9999px`.

```yaml
rounded:
  sm: 8px
  DEFAULT: 12px
  md: 16px
  lg: 20px
  xl: 24px
  2xl: 32px
  full: 9999px
```

## Motion & Micro-interaction

Animations are restrained, purposeful, and always respect `prefers-reduced-motion`. Interactive buttons and cards transition `transform`, `opacity`, and color smoothly (`150ms`–`250ms`). Images inside feature cards scale subtly (`scale(1.03)`) on hover.

```yaml
motion:
  state-change:
    duration: 150ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 280ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  card-hover:
    duration: 220ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
```

## Voice & Content Strategy

- **Tone:** Warm, encouraging, practical, and clear. Never use buzzwords ("reimagine", "elevate", "seamlessly").
- **Terminology:** Always refer to the flagship course as the **All-in-One Program** (or **All-in-One Digital Skills Program**). Use **Daily Typing** for the student typing experience and **Free Public Typing Practice** for the public tool.
- **Formatting:** Format PKR currency as `Rs. 25,000/-`. Use Pakistan Standard Time (`PKT`, `UTC+05:00`). Clearly label any sample student names, awards, or testimonials as demo placeholders.
- **Do's and Don'ts:**
  - Do use high-quality photography and illustrations for hero sections, course cards, and spotlights.
  - Don't use emojis as UI icons; use Material Symbols Outlined sparingly for functional affordances only.
  - Don't expose private student data (CNIC, guardian phone, address, fees) on public screens.

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Badge** → `@components/badge.html` — `badge-numeric`, `badge-dot`
- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Input Field** → `@components/input-field.html` — `input-field-text`, `input-field-icon`
- **Typography** → `@components/typography.html` — `typography-display`, `typography-body`, `typography-label`
