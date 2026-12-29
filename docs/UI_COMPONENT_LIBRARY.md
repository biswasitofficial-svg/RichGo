# RichGo UI component library (QA v58)

Use shared render builders instead of reconstructing markup. Feature files should
import stateless primitives from `src/ui/components.mjs` and `src/ui/icons.mjs`.
Do not put Supabase reads/writes into UI components. String arguments from users
are escaped; HTML content should be trusted internal markup only.

| Component | Purpose |
|---|---|
| `buttonMarkup` | Button label, data-action, aria-label, optional destination/id, disabled state |
| `appFrameMarkup` | Common main/header/bottom navigation/modal/toast layout |
| `dockNavigation`, `dockNavItem` | Creator/admin app tabs with aria-current |
| `modalMarkup` | Consistent modal/sheet structure and Close control |
| `statCard`, `emptyState`, `statusBadge`, `paidTaskCTA` | Reusable metric, empty, status and CTA patterns |
| `roundBack` | Standard back action |
| `icon`, `dockIcon` | Central icon glyphs; maps are initialized once |

## Design tokens

`src/styles/tokens.css` defines semantic brand, background, card, text, muted,
focus, borders, spacing, radii, content width and minimum touch size. Prefer
tokens to duplicating colors or dimensions. `src/styles/components.css` is the
shared accessibility and behavior layer. Feature CSS should scope styles to
its view rather than overwrite global components. Existing legacy CSS is
retained to preserve the current design; gradually consolidate its historical
overrides after visual regression checks.

## Example

```js
import { buttonMarkup, emptyState, appFrameMarkup } from "../ui/components.mjs";
const content = emptyState("Nothing here yet", "Try another task",
  buttonMarkup({label:"Explore",action:"explore-paid-tasks"}));
const markup = appFrameMarkup({frameClass:"rich-home-frame",content});
```

## Mobile conventions

- Target at least 44 CSS pixels for primary and high-frequency touch controls.
- Keep an obvious exit on every full-screen view and retain safe-area padding.
- Use the same layout primitives for mobile and desktop rather than duplicate
  page markup.
- Allow content to wrap, and limit horizontal overflow to intentionally
  scrollable component regions.
- Keep keyboard focus visible; modal Escape/Tab behavior is shared.
- Never interrupt in-progress uploads for navigation or a background update.
