# Presmistique design system

How the interface should look and read, and where the pieces live. Read this before
adding a screen or restyling one.

## Direction

| | |
|---|---|
| **Product** | Indian job seekers, mostly freshers, building ATS-friendly resumes for free, with pay-per-use AI. |
| **Character** | Plain-spoken, careful, encouraging. |
| **World** | A printed resume on a desk: paper, ink, review marks. |
| **Moment** | The homepage shows a real resume from our templates with an ATS score note, built in code. |
| **Signature** | A small red-pen margin mark (`text-mark`), used on ATS feedback only. |

## Files

| File | What it holds |
|---|---|
| `resume-builder/src/styles/tokens.css` | Every colour, shadow colour and easing curve, as CSS variables, for the three themes. |
| `resume-builder/tailwind.config.js` | Maps the tokens to Tailwind names (`bg-surface`, `text-ink-2` ...), plus radius, shadow and font tokens. |
| `resume-builder/src/index.css` | Base styles: body, focus ring, reduced motion. Keep it small. |
| `resume-builder/src/components/ui/` | Shared components: `Button`, `Card`, `Badge`, `Field` + `Input`/`Textarea`/`Select`, `Modal`, `PageHeader`, `StatCard`, `Spinner`. |
| `resume-builder/marketing/layout.js` | The static marketing pages (`/features`, `/pricing` ...). Uses the same values as plain CSS. |

## Themes

- **Graphite light** (`:root`): the signed-in app.
- **Paper** (`.paper` on `<body>`): public pages (home, login, register, legal, contact, BYOK, 404). `Layout.js` sets it from the route.
- **Graphite dark** (`.dark` on `<html>`): both, when dark mode is on.

Never write a raw Tailwind palette colour (`bg-white`, `text-gray-600`, `bg-orange-50`) in new
code. Use a token so all three themes work without `dark:` variants.

## Colour tokens

| Token | Use for |
|---|---|
| `bg-canvas` | Page background. |
| `bg-surface` | Cards, inputs, menus, modals. |
| `bg-raised` | Hover rows, table headers, wells inside a card. |
| `border-line` / `border-line-strong` | Dividers and card borders / input borders. |
| `text-ink` / `text-ink-2` / `text-ink-3` | Headings and body / secondary text / hints and meta. |
| `bg-accent` `text-accent-fg` | The one primary action per view. `text-accent` for links. |
| `bg-accent-soft` | Selected state. |
| `success` `warning` `danger` (+ `-soft`) | Status only, never decoration. |
| `text-mark` | The red-pen ATS mark. Nowhere else. |

One accent. No gradients, glows, glass (`backdrop-blur`) or purple/pink decoration.

## Type

- **Instrument Sans** (`font-sans`, default) for everything in the interface. Weights 400, 500, 600 only.
- **Newsreader** (`font-display`) for large public headlines only (home hero, section titles on public pages). Weight 400 or 500.
- No uppercase tracked labels. Sentence case for headings, buttons and labels.
- Page title: `text-2xl font-semibold`. Section title: `text-lg font-semibold`. Body: `text-sm`/`text-base`.
- Numbers that change (balances, scores, counts): `tabular-nums`.

## Spacing, radius, shadow

- 4px grid: use Tailwind spacing steps (1 = 4px). Card padding `p-5`/`p-6`, gaps `gap-4`/`gap-6`.
- Radius: `rounded-control` (8px) for buttons and inputs, `rounded-card` (12px) for cards, `rounded-panel` (16px) for modals and large panels. Not `rounded-2xl`/`3xl` on cards, `rounded-full` only for avatars and dots.
- Shadow: `shadow-card` (barely there) on cards and controls, `shadow-pop` on menus and modals. Borders do most of the work.
- Content width: `max-w-page` (72rem) with `px-4 sm:px-6`.

## Icons

Heroicons outline, 16–20px (`h-4 w-4` in buttons, `h-5 w-5` standalone), `text-ink-2` or
`text-ink-3`. No icon tiles with coloured backgrounds, no emoji as icons, no `SparklesIcon`
for "AI". Icon-only buttons need `aria-label`.

## Motion

- Hover and state changes: `transition-colors duration-150 ease-out`. Not `transition-all`.
- At most one entrance animation per page. No scroll-triggered reveals, parallax, floating
  loops, `hover:scale`, or particle backgrounds.
- `prefers-reduced-motion` is honoured globally in `index.css`.

## Copy

- Say what happened, plainly: "Draft saved", "Resume deleted". No exclamation marks, no
  "successfully".
- No claims we cannot back up: no fake reviews, user counts, "best", "advanced AI", or timers
  pretending to be progress.
- Prices in rupees with the ₹ sign; tokens are "1 token = 1 AI action".
- First person plural ("we"), never "I".

## Components

```jsx
import { Button, Card, Field, Input, Modal, PageHeader, StatCard, Badge } from '../components/ui';

<PageHeader title="My resumes" description="Create and manage your resumes"
  actions={<Button variant="primary" icon={PlusIcon} to="/resume-form">New resume</Button>} />

<Field label="Email" hint="We never share it" error={errors.email} required>
  <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
</Field>

<Modal open={open} onClose={close} title="Delete resume?"
  footer={<><Button onClick={close}>Cancel</Button><Button variant="danger" onClick={remove}>Delete</Button></>}>
  This cannot be undone.
</Modal>
```

- `Button` variants: `primary` (one per view), `secondary`, `ghost`, `danger`, `link`. Pass `to` for router links, `loading` while saving.
- `Field` wires `<label for>`, hint and error (`aria-describedby`, `aria-invalid`) to its single child.
- `Modal` handles Escape, backdrop click, focus trap and focus return.

## Accessibility checklist

- Every input has a visible label (use `Field`).
- Keyboard focus is always visible (global `:focus-visible` ring; never `outline: none` without a replacement).
- Text contrast at least 4.5:1 (the ink tokens are tuned for this on their own backgrounds).
- Touch targets at least 40px high on mobile.

Method credit: the audit and passes follow the approach described in
[unslop](https://github.com/heydamir/unslop) (CC BY 4.0).
