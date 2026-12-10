# Presmistique design system

How the interface should look and read, and where the pieces live. Read this before
adding a screen or restyling one.

## Direction

| | |
|---|---|
| **Product** | Indian job seekers, mostly freshers, building ATS-friendly resumes for free, with pay-per-use AI. |
| **Character** | Plain-spoken, careful, encouraging. |
| **World** | A resume being engineered: warm paper for reading, a navy "night" drafting board for the machinery, a highlighter for what matters. |
| **Moment** | The homepage hero runs a live ATS match: a job description, the resume and a score that fills in as matched keywords get highlighted. |
| **Signature** | Highlighter yellow (`highlight`) on matched words and the one call to action on night; a small red-pen mark (`text-mark`) on ATS feedback only. |

## Files

| File | What it holds |
|---|---|
| `resume-builder/src/styles/tokens.css` | Every colour, shadow colour and easing curve, as CSS variables, for the three themes. |
| `resume-builder/tailwind.config.js` | Maps the tokens to Tailwind names (`bg-surface`, `text-ink-2` ...), plus radius, shadow and font tokens. |
| `resume-builder/src/index.css` | Base styles: body, focus ring, reduced motion. Keep it small. |
| `resume-builder/src/components/ui/` | Shared components: `Button`, `Card`, `Badge`, `Field` + `Input`/`Textarea`/`Select`, `Modal`, `PageHeader`, `StatCard`, `Spinner`. |
| `resume-builder/src/components/public/NightBackdrop.js` | The background of every night section: the 44px grid (`.night-grid`) with glowing trails on a canvas. |
| `resume-builder/src/components/public/home/Deferred.js` | Renders a below-the-fold homepage section only when it nears the viewport. |
| `resume-builder/marketing/layout.js` | The static marketing pages (`/features`, `/pricing` ...). Uses the same values as plain CSS. |
| `resume-builder/public/night-trails.js` | The trails for the static pages: a plain-script copy of `NightBackdrop`. Keep the two in step. |

## Themes

- **Paper** (`.paper` on `<body>`): every page inside `Layout.js`, public and signed in (home, auth, legal, dashboard, editor ...). `Layout.js` adds it on mount.
- **Navy dark** (`.dark .paper`): the same pages when dark mode is on. Navy, not graphite, so night sections belong and cards stay visible. The static pages follow `prefers-color-scheme` with the same values.
- **Graphite light / dark** (`:root`, `.dark`): only the admin area (`AdminLayout`) until it is redesigned.
- **Night** (`bg-night` sections): the same in both modes. One night band per page at most, at the top: homepage hero, auth side panel, legal/contact header, error pages, static page hero, the dashboard header. Also the closing call to action and the footer on public pages.

The app header (`Header.js`) is paper like the public header: brand, page links, a mono token
chip with a highlighter dot, theme toggle, avatar (to Profile) and Log out (confirmed in a `Modal`).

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
| `bg-night` `bg-night-2` `border-night-line` | Night sections, panels on night, borders on night. |
| `text-night-ink` / `text-night-ink-2` | Text on night / secondary text on night. Never `text-ink-*` on night. |
| `highlight` | Highlighter yellow: matched keywords (`.hl`), the main button on night, links on night. Text on it is `text-night`. |

One accent for links and focus. The trails on night are the only glow; no gradients, glass
(`backdrop-blur`) or purple/pink decoration.

## Type

- **Instrument Sans** (`font-sans`, default) for everything in the interface. Weights 400, 500, 600 only.
- Public headlines: Instrument Sans 600 with tight tracking (`tracking-[-0.03em]` or tighter on the hero).
- **JetBrains Mono** (`font-mono`) for small eyebrows above headlines ("Legal", "404"), scores, step numbers and table headers on public pages. Uppercase with wide tracking is allowed only in these mono labels.
- Sentence case for headings, buttons and labels.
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
- At most one entrance animation per page. No scroll-triggered reveals, parallax, `hover:scale`
  or particles. Two deliberate exceptions on public pages: the night trails (`NightBackdrop`)
  and the climber on the homepage "How it works" ladder, which follows scroll.
- Canvas animation runs only while on screen and the tab is visible, and is not drawn at all
  under `prefers-reduced-motion` (the plain grid stays). Reduced motion is also honoured
  globally in `index.css`.
- Load below-the-fold homepage sections with `Deferred` + `lazyWithRetry`, and keep heavy
  libraries (lottie) out of the main bundle.
- Two loaders, by what we are waiting for:
  - **Server waits** use the animated figure (`annimations/WaitAnimation`, lazy Lottie). Use
    `LoadingScreen` for a page's first data (resumes, a resume to edit or preview, templates,
    analytics, signing in) and `AILoader` inside a dialog for AI requests and PDF builds. Give a
    plain title and an honest time estimate.
  - **Page changes** and the sign-in check use `RouteLoader`, a plain spinner with no copy.
  - Small inline waits (a button, an avatar upload) keep `ui/Spinner`.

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
- Public pages: `brand` is the main action on paper (night, turns highlighter yellow in dark mode); on night use `highlight` for the main action and `outline-night` beside it.
- Public page shells: `AuthShell` (night side panel on large screens, form on paper), `InfoPage` (night header with `eyebrow`, `title`, `intro`; paper body), `ErrorPage` (night stage with a `code` label).
- `Field` wires `<label for>`, hint and error (`aria-describedby`, `aria-invalid`) to its single child.
- `Modal` handles Escape, backdrop click, focus trap and focus return. Footer buttons wrap; with three buttons use `size="md"` or larger.

### Signed-in pages

Profile, Buy tokens, Analytics, Preview, Templates and Feedback are paper pages with no night
band (the dashboard is the only signed-in page with one). Each starts with a ghost "Resumes" back
button and `PageHeader` with a mono `eyebrow` ("Account", "AI tokens", "Insights") and a
sentence-case title. Content sits in `bg-surface border border-line rounded-panel` cards. Numbers
(tokens, prices, scores) are mono; the recommended token pack gets a highlighter border and label.
The resume sheet and template thumbnails stay white in both themes because they show paper.

### Resume editor

- `ResumeForm.js` is a paper page with no night band: a top bar (back to Resumes, "Saved hh:mm",
  Save draft, Clear), a mono eyebrow ("New resume · Step 3 of 8"), the step title as the `h1`, then
  the step rail.
- Step rail: eight bars with short labels. The current step is `bg-highlight`, finished steps
  `bg-ink`. A new resume can only jump back to finished steps; an existing one can jump anywhere.
- Each step's fields sit in one `bg-surface` card; repeated items (jobs, schools) are `bg-canvas`
  cards inside it. Actions live in a fixed bottom bar: Previous, Save now (editing), and the
  `brand` Next / Save resume.
- Leaving with unsaved changes opens a `Modal`: Stay, Leave without saving, Save draft and leave.
- CKEditor, the date picker and the dropdown read the same tokens (`CKEditor.css`,
  `DatePicker.css`, `CustomDropdown.css`), so they follow light and dark mode.

### AI suggestions

AI never changes the user's text on its own. `AIButton` ("Improve with AI") opens a menu of
actions, each costing 1 token. The result opens in a review `Modal` with "Your text" and the
"Suggestion" side by side; "Use this" puts it in the editor and "Keep mine" closes it. The modal
says the token is used either way. After accepting, "Restore original" brings back the text the
resume was opened with. Nothing is saved until the resume is saved.

## Accessibility checklist

- Every input has a visible label (use `Field`).
- Keyboard focus is always visible (global `:focus-visible` ring; never `outline: none` without a replacement).
- Text contrast at least 4.5:1 (the ink tokens are tuned for this on their own backgrounds).
- Touch targets at least 40px high on mobile.

Method credit: the audit and passes follow the approach described in
[unslop](https://github.com/heydamir/unslop) (CC BY 4.0).
