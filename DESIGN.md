# Coffee Together: design

**The idea.** One café table that reaches across two places. Everyone sits at the
same table: on the landing page, in the room, and at the door (sign in). Not a
video site with a chat column.

## Material and colour (tokens in `app/globals.css`)

| Token | What it is |
| --- | --- |
| `--wall` `--wall-deep` | café wall, dark green. The room's background |
| `--table` `--table-edge` | the wooden table top and its front edge. Always at the bottom |
| `--paper` `--paper-2` `--ink` `--ink-soft` | paper on the table: chat, menus, forms. Dark ink on it |
| `--lamp` `--on-lamp` | the one action colour |
| `--coral` | the second cup. Never a button |
| `--coffee` | coffee in a cup, dark lines on wood |

Text: `--text`/`--text-soft` on wall, `--ink`/`--ink-soft` on paper, `--on-table`
on wood. All pairs pass 4.5:1. No gradients that glow, no purple, no neon, no
glass, no drop-shadow cards. A thing on the table may cast one flat, solid shadow.

## Shape and type

Public Sans only: headings 630, body 400, native spacing. Paper has square corners.
Things that hold coffee are round. Buttons are `.btn` (main) and `.btn.quiet-btn`
(second), `.link` for text actions. Minimum target 44px. Icons: `components/Icon.tsx`.

`components/Cup.tsx` is a person: a cup seen from above, face where the coffee is.
A person is always a cup, never a rectangle or a plain circle.

## Words

Plain, short, friendly B2 English. No slogans in small capitals, no numbering, no
invented numbers, quotes or claims. Say what a button does.

## Rules for all

Keyboard works, focus is visible, reduced motion goes straight to the end state.
Works at 320, 390, 768, 1024, 1440 wide and at 650 high. No sideways scroll.
