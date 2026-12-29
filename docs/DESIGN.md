# Design

Neon petals wrapped around balls you can throw. Sacred geometry on a damaged vaporwave screen.
The background reacts to what you do. Everything you need to read sits on a plain sheet in front of it.

## Rules

- One loud thing per page. The petals are loud, so everything else is quiet.
- Motion answers the visitor. Drags, throws, scrolls and theme changes cause it. Idle drift stays slow.
- Fast circles make the background too busy. When the site moves things by itself, it moves them slowly, over 2 to 3 seconds.
- Nothing overlaps and nothing leaves the screen. Balls bounce instead.
- Links look like links or say what they are. Nobody should have to guess how to get to the CV.
- No plain white circles, flat pastels, cartoon art or crowded collage.

## Color

All colors are CSS variables in `src/styles/global.css`. The shaders read the same ones.

| Name     | Dark      | Light     | Use                               |
| -------- | --------- | --------- | --------------------------------- |
| `--hot`  | `#ff1d8e` | `#f0127f` | Pink edges, left split, main action |
| `--cool` | `#12e2ff` | `#00a9d6` | Cyan edges, right split, focus    |
| `--sun`  | `#ff8a1f` | `#ff7a1f` | Tips of the striped petals        |
| `--base` | `#07031c` | `#e6e7ef` | Page and sheet                    |
| `--deep` | `#1b0a5a` | `#c6c8dc` | Petal shadows                     |
| `--mid`  | `#4a12c4` | `#8d8fc0` | Solid petals                      |
| `--ink`  | `#f5f1ff` | `#0b0528` | Text, nav bar, buttons            |
| `--dim`  | `#b3a9db` | `#4b4670` | Quiet text, input borders         |
| `--line` | `#3a2b80` | `#b0b1cc` | Hairlines                         |

Pink sits at the top of the screen and cyan at the bottom. The theme follows the system until someone picks one.

## Type

- **Zen Dots** for headings and ball labels. Tight, `-0.045em`.
- **Hanken Grotesk**, 400 to 700, for everything you read. 18px, line height 1.55.
- `h1` and ball labels split into pink and cyan. The split grows when the screen glitches.
- Sentence case everywhere.

## Petals

- Three rows repeat: thin outlines, pink to orange stripes, solid purple with a midrib.
- Points stay sharp and edges glow. No gaps between rows.
- Dragging bends the petals along the drag and pulls the color channels apart. They spring back. Never leave an empty patch.
- Scanlines are always on, and quieter in light mode.

## Balls

- The name is dark see-through glass. Links are chrome that shows the petals outside, inverted, turning slowly.
- Hover and focus turn chrome into dark glass with a pink to cyan ring.
- They drag, throw, bounce, squash a little and never overlap. Weight goes with area.
- Arrow keys nudge the ball that has focus.
- On a phone turned sideways they sit in one row above the nav bar.
- Light and dark is its own small ball on Home, and a round button in the corner elsewhere. It never goes in the nav bar.

## Pages

- The sheet is at most 940px wide, square cornered, with a 5px pink edge on the left and cyan on the right.
- The nav bar floats at the bottom center. It and the golf score are frosted glass: `--ink` at 72% with a 12px blur.
- The one main action is pink: Send on Contact, Play in the game. It never looks like part of the nav bar. Corners are 16px on bars, 12px on buttons, 10px on inputs.
- The CV prints black on white, on two pages, with no petals, edges or buttons.

## Reduced motion

Nothing moves on its own and nothing bounces. Balls can still be dragged. The hidden game stays off.

Home shows one small glass note when reduced motion is on or WebGL is off. It says so once, and OK hides it for good.

## Hidden golf

Three taps on the name, or typing `fore`, finds it. A small dialog says what it is, and Play starts the round. The page balls become bumpers and hold still.
Their labels and the sun or moon fade out, because they do nothing during a round.
The golf ball is white with dimples, and an orange ring means it is your turn. It should look unlike every link.
