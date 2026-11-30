# Design - MurdPuzzle

A locked design system for the app. Every screen should feel like a modern case hub: playful enough for a game, restrained enough for deduction.

## Genre
playful

## Macrostructure family
- Home: a featured case with its play button before the cover artwork on mobile, followed by the archive entry.
- Game: a case reader and a full-grid notebook. On narrow screens, clues can open above the lower part of the grid as a sheet. On wide screens, clues sit beside the grid.
- Archive: numbered case rows with progress, filters, and readable unlock requirements.

## Theme
- Paper: warm ivory with lighter opaque reading surfaces.
- Ink: charcoal with a warm secondary text color.
- Accent: wine red for navigation and primary controls, with gold on the dark case cover.
- Feedback: green for confirmed matches and closed cases, muted rose for exclusions, and tan for unsure and automatic marks. Each board status also has a symbol.
- Rule: thin warm borders around the notebook, archive, and dialogs.

## Typography
- Display: self-hosted Noto Serif Thai, weight 500–700, normal.
- Body: self-hosted Noto Sans Thai, weight 400–700.
- Mono: system monospace for cipher results.

## Spacing
4-point named scale in `tokens.css`. Screens should use compact vertical rhythm on mobile and wider breathing room on desktop.

## Motion
- Hover: transform and shadow only.
- Reveal: opacity only for screen transitions; opening the notebook must feel immediate and must preserve the reader scroll position.
- Reduced motion: duration collapses to near-zero.

## Microinteractions stance
- Primary actions should read as game-start controls.
- Success is clear but quiet.
- The case reader has one persistent primary control: เปิดสมุดนักสืบ.
- Notebook controls keep stable names and positions; never swap Grid/Clues labels based on current mode.
- The full-screen notebook shows the complete grid on every viewport; do not replace it with category-pair selectors on mobile.
- Save case progress on changes. Show write failures in the reader and notebook. Put Undo at the top of the notebook and Clear in its tools.

## CTA voice
- Primary CTA: wine red fill with short action text and an 8px radius. Gold fill on the illustrated cover.
- Secondary CTA: light surface button with a thin border.

## What Pages Must Share
- Warm investigative background.
- Wine red primary actions and navigation state.
- Quiet surfaces and borders that match the case reader.
- Readable Thai labels for tools and status.
- Bottom dock and top nav should feel like the same product.
