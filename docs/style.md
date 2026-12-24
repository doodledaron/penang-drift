# Penang Drift style guide
One miniature world: vinyl toys on a George Town diorama table, lit like supper time. If a new thing looks like it came out of the same toy box, it is right.

## Palette
| Use | Colour |
|---|---|
| "You" and plastic stools: tomato | `#e8402c` |
| UI yellow, one phrase only | `#FFC93C` |
| Cream (type, roofs, trim) | `#fff3dc` / `#fbf7ec` |
| Teal, green, sign blue | `#2a9d8f`, `#1f8a55`, `#2b6fb0` |
| Rubber and dark parts (never pure black) | `#2a262c`, `#4a4650` |
| Steel | `#c9ccd2` |
| Shadow tint (plum, never grey) | `#1c0f22` |
| Skin, five tones, always mixed | `#f3cda6 #e3ae80 #cf9164 #a96c45 #7d4c32` |

Tomato red cars are reserved for the player. Traffic is never red, orange or yellow (except the taxi), so lamps stand out. Purple is the "gas" driver. Amber = indicator, red = brake, white = reverse.

## Material and light
- `paintMat` for every 3D prop: matte vertex colour, broad soft highlight, thin warm rim, slightly darker near the ground.
- Custom materials go through `bendy()`, or `toy()` if they need the vinyl finish.
- Everything touching the ground gets a soft blob: `builder.shadow(x, z, radius)`, then `builder.mesh()` (adds the shadow as a child) or `buildShadow()` with `shadowMat()`.
- Edges are rounded. `box` softens prop-sized boxes by itself, `rbox` is properly round, `cap` is for limbs and pipes, `orb` for soft blobs, `loft` for hulls.
- Depth on painted walls comes from soft light and shadow (`ledge`, `drop`), never from lines.

## People
- 1.45 m tall at scale 1, head 0.72 m, no neck. ry = 0 faces +z.
- Eyes: thin dark dashes, half asleep. Brows: dashes. Tiny nose and mouth. Same calm face in every situation; the joke is the situation.
- `y` is the ground. For pose `ride` it is the seat. Pose `sit` needs a 0.42 m stool.
- Pass `back: true` for anyone only seen from behind (saves about 250 triangles).
- Affectionate, never a caricature. No style belongs to one skin tone or one job.

## Vehicles
- Built to `DIM`, fat tyres, thin pillars, big windows, big heads near the rear glass.
- Black plate, cream characters. No badges, no real brands on food boxes or gas tanks.
- Each type has its own outline from behind: motorbike = round helmet, bicycle = tall and thin with a basket, trishaw = parasol and flowers, lorry = durian pile, bus = three heads in a row, taxi = yellow roof with TEKSI box.
- Variants: moto `rider delivery family uncle gas`, bicycle `uncle tourist student`, trishaw `tourists empty`.

## Type
- UI captions: Nunito 900, white, soft dark shadow, one phrase in yellow.
- Shop lightboxes: Nunito 900 with the Chinese name first, on red, green, blue or yellow faces in a steel frame.
- Road signs: Barlow Semi Condensed 600.

## Lens (look.js)
- Tilt-shift only above 79% and below 15% of the screen. The traffic zone stays sharp, always.
- Bloom is for lamps and lit signs, stronger after dark. Vignette is felt, not seen.
- Quality 2: MSAA + soft copy + composite. 1: grade and vignette. 0: plain.

## Do / don't
- Do keep the middle of the road quiet so tells read at 40 m.
- Do put one funny detail per prop, not five.
- Don't use black outlines, flat shading, pure black, pure white walls or grey shadows.
- Don't copy real George Town murals, real shop names, or anything from the reference game except its general finish.

## Motion
- The sim decides where a driver goes and where the nose points. `VehiclePool` only adds springs on top: roll, dip, sway, wheels, heads. It never changes x or yaw.
- Every vehicle and person is one skinned mesh with rigid parts, so moving parts cost no draw calls. New parts: `Builder.tag(part, pivot, fn)`.
- Everything starts with a small wind-up, goes a touch too far, then settles. Nothing snaps.
- Feet: turn distance into walk phase with `userData.step`, so the planted foot stays put.
- `motion.calm` (reduced motion) cuts movement to about a fifth and stops the final spin's suitcase.
