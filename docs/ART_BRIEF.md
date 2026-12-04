# LendLoop art brief

A brief for regenerating LendLoop's clay pictures as one matching set. Every
file keeps its current name and folder, so new pictures drop into
`public/art/` with no code changes.

## What doesn't match today

The clay style is right. The set just wasn't made to one spec:

| Problem | Where you see it |
|---|---|
| **Everything is indigo, on indigo.** Almost every object is indigo with mustard, and the site used to show them on a lavender tint, so they blended into their boxes and into each other. This is the main reason they read as unclear. | Category row, "Recently listed" icons. (The site now puts each category on its own warm tint; see the colour rules below.) |
| **Different camera angles.** Some pictures face straight on, others are seen from a 3/4 angle or the side. | Calendar, shield and envelope face front; drill and mixer are 3/4; the hedge trimmer is side-on. |
| **Different framing.** Canvases run from wide (480×310) to tall (423×480), so in identical boxes some objects look big and some small. | Category row on the home page: garden looks small, cleaning and household look big. |
| **Some float, some stand on bases.** | Pickup house, signpost, shed and map sit on grass; every other object floats. |
| **Two kinds of scene.** The step pictures are rectangles on peach; every other picture is cut out. | How it works vs. everything else. |
| **Duplicate subjects.** | Two toolboxes (`helper`, `hand_tools`), two shields (`spots/shield`, `trust/owners`), two bells (`spots/reminder`, `trust/reminders`), and a drill in five pictures. |
| **Objects that don't read as their category.** | Garden is a hedge trimmer and cleaning is a pressure washer (both look like power tools); hand tools is a toolbox. |
| **Low resolution.** | Trust icons are 200–240 px, which looks soft on retina screens. |
| **Off-palette colours.** | The handshake is mostly skin-tone and the envelopes are cream, so they read warmer than the indigo/mustard objects. |

## Style anchor (paste at the start of every prompt)

> Handmade claymation-style 3D render of [SUBJECT]. Matte plasticine / polymer
> clay with a soft, slightly lumpy hand-pressed surface and faint fingerprint
> texture; chunky, rounded, toy-like proportions with thick soft edges; no
> outlines, no text, no letters, no logos. Strong, clear silhouette with
> crisp edges, readable even when small. Camera: three-quarter view from
> slightly above (about 30° elevation, turned about 35° to the left), long lens
> with very little perspective distortion. Lighting: soft studio key light from
> the top left, gentle warm fill from the right, soft ambient occlusion in the
> crevices, no hard cast shadow. Saturated, mid-to-deep clay colours: the
> object's main colour is [MAIN COLOUR], with small details in navy #22224A
> and warm cream #F6EBD9; no pastel or lavender as the main colour. Single
> object centred, filling about 80% of the frame, fully visible with nothing
> cropped. Plain flat light grey background (#EEEEEE) for easy cut-out.
> Square 1:1, 2048×2048.

**Negative prompt** (if your tool has one): photorealistic, glossy plastic,
metal reflections, outlines, cel shading, flat vector, text, letters,
watermark, logo, brand names, extra objects, cropped, cut off, dramatic
shadow, dark background, gradient background, busy background, blurry.

### People (step pictures only)

Reuse the two neighbours from the hero street scene so the pictures feel like
one story:

- **Sam**: early 30s, warm brown skin, short dark curly hair, navy quilted
  vest over a cream knit jumper, rust-orange scarf, olive trousers, brown
  boots.
- **Maya**: early 30s, light-medium skin, dark hair in a low bun, mustard
  knit beanie with a pom-pom, periwinkle scarf, cream cable-knit cardigan.

Add to the anchor for scenes with people: "round friendly faces with small
dot eyes and rosy cheeks, simple clay hands, same character design in every
image". Upload a hero crop as a character reference if your tool allows it.

## Colour rules

Every picture sits on a light background on the site, so the object must be
**darker and more saturated than its box** and have its own **main colour**.
Indigo stays in the set, as one main colour among several and as small
details, not on everything.

The full palette (use only these):

| Name | Hex | Use |
|---|---|---|
| Indigo | #3423A6 | the brand colour: logo, a few objects, details |
| Navy | #22224A | small details on every object (grips, wheels, handles) |
| Mustard | #F2B544 | main colour or accent |
| Coral | #E8735A | main colour or accent |
| Teal | #2F9C95 | main colour or accent |
| Sage green | #7DB46C | main colour, plants, scene bases |
| Terracotta | #C8663B | pots, wood tones |
| Steel grey | #8C93A3 | metal parts (bits, blades, ladder rails) |
| Warm cream | #F6EBD9 | bowls, envelopes, walls, highlights |

What the site puts behind each category object (pick a main colour that
stands out from it):

| Category | Background tint | Main colour for the object |
|---|---|---|
| Power tools | light amber | indigo body, mustard grip and battery |
| Hand tools | light orange | coral hammer handle, steel-grey head; teal wrench |
| Garden | light lime | teal wheelbarrow tub, mustard handles, sage seedling |
| Kitchen | light rose | teal stand mixer, cream bowl |
| Camping | light emerald | coral tent with mustard seams |
| Automotive | light sky blue | coral car with navy tyres and mustard hubcaps |
| Cleaning | light teal | mustard bucket, indigo mop, coral spray bottle |
| Household | light yellow | indigo ladder with steel-grey rails and coral treads |

Put the object's line from this table into [MAIN COLOUR] in the anchor.

## How to generate them so they match

1. **Make one anchor picture first**: the drill (prompt 1 below). Regenerate
   until you love it. It sets the look for everything else.
2. **Give the anchor as a style reference for every other prompt.** In
   ChatGPT, attach it and add: "Match the style, camera angle, lighting,
   materials and palette of the attached image exactly." In Midjourney, use
   `--sref <anchor url> --sw 200 --ar 1:1 --style raw`. In Ideogram or
   Firefly, use the style-reference upload.
3. **Do one family per session**: all 8 categories, then all 6 spots, and so
   on. If a picture drifts, regenerate it with the anchor attached again
   instead of fixing it by hand.
4. **Cut out and frame**:
   - Remove the grey background (Photoshop "Remove background", remove.bg or
     Figma's remove-background plugin).
   - Trim to the object, then place it centred on a transparent **square**
     canvas, with the object's longest side at 84% of the canvas.
   - Export WebP (quality 85) at the size in the tables below, keeping the
     same filename.

   The square canvas with equal padding is what makes the category row look
   even.
5. **Check before you replace**: put all of them side by side on white. Same
   angle? Same light direction? Same thickness of clay? Nothing on a base
   unless it's a scene?

## The pictures

### 1. Category objects: `public/art/categories/` (8)

Shown in the home page's category row (up to about 180 px), as the picture
for tools without a photo, and in Browse filters (28 px). Export **640×640**
WebP, transparent background.

Each one needs a different silhouette **and** a different main colour (see
the colour rules) so it still reads at 28 px.

| File | Subject (put in [SUBJECT]) |
|---|---|
| `power_tools.webp` | a chunky cordless drill with a short steel-grey drill bit, standing upright on its battery, facing left (**the anchor**) |
| `hand_tools.webp` | a claw hammer and an adjustable wrench crossed in an X |
| `garden.webp` | a small wheelbarrow with a sage-green seedling in a terracotta pot and a little trowel resting in the tub |
| `kitchen.webp` | a stand mixer with a whisk attachment and a small dollop of cream batter in the bowl |
| `camping.webp` | a dome tent with its front door rolled open showing a cream sleeping bag inside, two small pegs |
| `automotive.webp` | a small rounded hatchback car with a cream-tinted windscreen, seen from the front-left |
| `cleaning.webp` | a bucket with a mop leaning in it and a spray bottle beside it, a few cream soap bubbles |
| `household.webp` | a folding step ladder with three steps, slightly open as if standing |

### 2. Spot pictures: `public/art/spots/` (6)

Shown beside page titles (about 56 px), in empty states and on the loan page
(about 80 px). Export **640×640** WebP, transparent background.

| File | Where it's used | Subject |
|---|---|---|
| `helper.webp` | Help button and chat avatar, listing-form preview | a friendly indigo toolbox character with a mustard handle, two dot eyes and a small smile on its front, a cream speech bubble with three dots floating at its top right |
| `calendar.webp` | My requests, "awaiting a decision" | a chunky desk calendar page with two indigo rings at the top, a grid of cream squares, one square filled mustard with a sage tick |
| `handoff.webp` | Incoming requests, listing form, "on loan" | two clay hands from the left and right passing a small indigo-and-mustard drill between them, navy and periwinkle sleeves |
| `pickup.webp` | pickup area on a tool page | a small cream cottage with an indigo roof and a mustard door, a big indigo map pin with a mustard dot floating above the roof (no grass base) |
| `reminder.webp` | "overdue" loans | an indigo envelope with a mustard bell tilting out of its top right corner, two small motion arcs beside the bell |
| `shield.webp` | Admin page | an indigo shield with a thick mustard rim and a mustard star in the middle, standing upright |

### 3. Safety icons: `public/art/trust/` (4)

Shown in a row on the home page at 56–64 px. Export **512×512** WebP,
transparent background. They must not repeat a spot picture: these four are
**badges**, all on the same round warm-cream clay disc with a thin navy rim so they read as a
family.

| File | Subject |
|---|---|
| `owners.webp` | a round warm-cream clay disc badge with a thin navy rim with a raised indigo hand giving a thumbs-up on it |
| `private.webp` | the same cream disc badge with a raised mustard padlock on it, an indigo keyhole |
| `trusted.webp` | the same cream disc badge with a raised indigo rosette ribbon and a mustard tick in its centre |
| `reminders.webp` | the same cream disc badge with a raised mustard alarm clock on it, indigo hands pointing to ten past two |

### 4. Scenes on a base: `public/art/scenes/` (3)

Shown in empty states (about 140 px tall), on the not-found and error pages
(about 220 px), and as the map in the lenders banner (up to 580 px wide).
These are the only pictures with a ground base, and every base is the **same
round sage-green clay disc**. Add "standing on a thick round sage-green clay
base, like a tabletop diorama" to the anchor. Export **1024×1024** (map
**1600×1100**), transparent background.

| File | Subject |
|---|---|
| `empty-shed.webp` | a small wooden garden shed with an indigo roof and its door wide open, the inside empty except for an empty pegboard and a few hooks, a tiny mustard lantern hanging at the door |
| `signpost.webp` | a wooden signpost with two mustard arrow boards pointing in opposite directions (no text), an indigo wheelbarrow parked at its foot |
| `neighborhood-map.webp` | an isometric clay diorama of four tiny streets with eight cottages (cream walls, indigo roofs) and round sage trees; six indigo map pins with mustard tops float above some houses, each with a tiny icon (drill, ladder, tent, mixer, wheelbarrow, toolbox); the base is a rounded square instead of a disc; wide 3:2 frame |

### 5. How-it-works steps: `public/art/steps/` (3)

Shown as the top of three cards (about 480 px wide). These keep a background:
**solid flat peach #FDEEE3, full-bleed, no vignette**. Use the people
description above. Wide **3:2, 1536×1024**, export **1200×800** WebP.

| File | Subject |
|---|---|
| `find.webp` | Sam sitting on a front step looking at his phone; floating beside him, three rounded cream cards, each holding a small clay drill, ladder and tent, joined to the phone by a dotted line |
| `ask.webp` | Sam and Maya talking over a low cream picket fence, Sam holding his phone, two empty speech bubbles above them (one periwinkle, one cream) |
| `return.webp` | Maya handing a mustard-and-indigo step ladder back to Sam on his doorstep; Sam holds a small plate of cookies; both smiling |

### Keep as they are

- `public/art/hero.webp` and `hero-winter.webp`: the street scene, which the
  people above are based on.
- `public/art/brand/loop.webp` and `mark.webp`: the logo.

## Quick checklist

- [ ] Same 3/4 camera angle and top-left light on every object
- [ ] Square canvas, object at 84% of the longest side, transparent background
- [ ] Only the three scenes stand on a base, and it's the same sage disc
- [ ] Only the three steps keep a background, and it's flat peach #FDEEE3
- [ ] Colours from the palette only, no text anywhere
- [ ] Each category has its own main colour, darker than its background tint
- [ ] Each category has a clearly different silhouette at 28 px
- [ ] Same filenames, WebP, sizes from the tables
