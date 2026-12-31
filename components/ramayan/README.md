# Ramayan characters

Every character is one **spec file** (plain data) rendered by one shared
component, `Character.tsx`. Adding a character that fits the format is a config
job, not new 3D code. 16 characters exist today; see `characters/index.ts`.

```
spec.ts                  the format (CharacterSpec type, field docs, defaults)
characters/<id>.ts       one file per character
characters/_template.ts  starting point the script copies
characters/index.ts      registry: /lab and /lab/<id> read from here
Character.tsx            builds the 3D character from a spec
CharacterViewer.tsx      lab page: backdrop, camera, Poora / Chehra buttons
```

Shared parts used by `Character.tsx`:

| File | What it makes |
| --- | --- |
| `bodyForms.ts` | body plans (male, female, vanara): torso profiles, chest/bust shape, arm sizes, `surface()` |
| `faceTexture.ts` | anime face decal: 6 eye styles, 4 mouths, moustache, wrinkles, tilak, vanara mask, bridal jewellery; muzzle texture |
| `bodyTexture.ts` | chest and abs decal plus the pec/abs geometry bulge |
| `detailTextures.ts` | fabric (folds, weave, zari, butis), arm/leg/neck/back muscle lines |
| `hairTexture.ts` | strand, crown and bump maps from one hair colour; `rand(seed)` |
| `ornaments.ts` | painted gold: mukut tiers and gems, crest, kavach scales |
| `clothGeo.ts` | `ribbon` (draped strips), `wrapBand` (cloth round the body), `taperedTube`, `tube` |
| `Dhoti.tsx` | dhoti with pleats and kaccha, kamarbandh with knot and tassels |
| `Saree.tsx` | nivi saree: skirt, pleats, gold belt, pallu over the left shoulder |
| `Headgear.tsx` | `Mukut`, `Beard`, `Braid` (with gajra), vanara `Muzzle` |
| `Weapons.tsx` | `Bow`, `Gada`, `Sword`, all held in the same fist |
| `Hand.tsx` | jointed hand; `curl` 1.4 = fist, 0.38 = relaxed, ~0 = open palm |
| `ink.tsx` | outline material, `Inked` wrapper, `latheUp()` helper |
| `ForestBackdrop.tsx` | forest, cliff, waterfall, light shafts |

## Add a character

```bash
npm run new-character bharat "Bharat"
```

This creates `characters/bharat.ts` from the template and registers it in
`characters/index.ts`. The id must be lowercase letters and digits, starting
with a letter. Existing files are never overwritten.

Then:

1. `npm run dev`, open `/lab/bharat`.
2. Edit `characters/bharat.ts`. The page hot-reloads on save.
3. Start from the closest finished spec: `ram`/`lakshman` (prince), `dashrath`
   (king), `vashishtha` (rishi), `sita` (woman), `hanuman` (vanara), `ravan`
   (many heads).
4. Run the review checklist below.
5. `npx tsc --noEmit` before committing.

To remove a character: delete its file and its two lines in `index.ts`.

## Spec fields

Fields marked *opt* can be left out; the default is Shri Ram's look.

| Field | Values | Notes |
| --- | --- | --- |
| `body.height` | metres | 1.85 = Ram. Whole model scales uniformly; the camera follows. |
| `body.build` | 0 … 1 | Muscle bulge and line strength. 1 = Ram, 0.35 = old king, 0 = woman. |
| `body.skin` | hex | Fur colour for a vanara. |
| `body.form` *opt* | `male` `female` `vanara` | Female: slimmer torso, bust, saree. Vanara: muzzle, tail, big ears. |
| `body.faceSkin` *opt* | hex | Vanara only: the lighter face and muzzle. |
| `body.heads` *opt* | 1 … 10 | Extra heads fan out to both sides (Ravan: 10). |
| `face.iris` | hex | Shader adds the dark top and warm bottom. |
| `face.browWeight` | ~0.8 … 1.4 | Higher = heavier, sterner brows. |
| `face.tilak` | `flame` `urdhva` `tripundra` `bindi` `none` | |
| `face.tilakColor` | hex | Flame, urdhva centre line, tripundra dot, bindi. |
| `face.eyes` *opt* | `calm` `sharp` `gentle` `fierce` `old` `vanara` `intense` `soft` `bright` | Gentle has lashes; old has heavy lids; intense = wide open under heavy brows (Lakshman); soft = lowered (Bharat); bright = round, young (Shatrughan). |
| `face.shape` *opt* | `oval` `round` `square` `long` | Jaw and cheeks. Give every new man a different mix of shape, eyes, nose and hairline, or they all look alike. |
| `face.nose` *opt* | `straight` `strong` `broad` `hooked` | |
| `face.stubble` *opt* | boolean | Beard shadow. |
| `face.mouth` *opt* | `smile` `firm` `lips` `snarl` | `lips` = coloured lips; `snarl` + moustache = curled handlebar. |
| `face.moustache` *opt* | hex or `null` | Drawn on the face; joins a beard if there is one. |
| `face.wrinkles` *opt* | boolean | Forehead, smile lines, crow's feet. |
| `hair.hairline` *opt* | `locks` `back` `parted` `curls` | Hair over the forehead. |
| `hair.headband` *opt* | hex or `null` | String of beads across the forehead, with red stones. |
| `hair.color` | hex | All hair shades derive from this; grey/white gets a silver shine. Brows follow light hair. |
| `hair.bun` | boolean | Jata top-knot. Hidden by a crown. |
| `hair.bunHeight` *opt* | 1 … 2.2 | Above 1.4 the jata is coiled (rishis). |
| `hair.bunBand` | hex or `null` | Gold band round the bun. |
| `hair.ribbon` | hex or `null` | Cloth ribbon from the bun, animated. |
| `hair.backLength` | 0 … 1 | Long hair down the back. 0 = none. |
| `hair.sideLocks` *opt* | boolean | Two strands in front of the shoulders. Default true. |
| `hair.loose` *opt* | boolean | The long hair is one soft sheet over the shoulders instead of separate locks. For someone mostly seen from behind (the reader's avatar). |
| `hair.braid` *opt* | boolean | Plait down the back with gajra and gold jhabba. |
| `hair.beard` *opt* | `{ color, length }` or `null` | length 0.3 short … 1 to the chest. |
| `hair.crown` *opt* | `mukut` or `null` | Tall gem-set crown with crest; gives kundal earrings. |
| `outfit.dhoti` | `[r,g,b]` | The saree colour for a woman. |
| `outfit.sash` | `[r,g,b]` | Kamarbandh, knot and hanging ends (not used by the saree). |
| `outfit.angavastram` | `[r,g,b]` or `null` | Shoulder cloth (men). |
| `outfit.upper` *opt* | `bare` `robe` `armour` `choli` | Robe = rishi's uttariya across the chest; armour = kavach with shoulder plates. |
| `outfit.upperColor` *opt* | `[r,g,b]` | Robe or choli colour (armour is always gold). |
| `accessories.malas` | 0, 1, 2 | Rudraksha malas; pendant sits on the lowest. |
| `accessories.earrings` | boolean | Ram's drops, a king's kundal, or a woman's jhumka. |
| `accessories.armbands` | `rudraksha` `gold` `null` | Upper arm and wrists; three bangles per wrist for a woman. |
| `accessories.quiver` | boolean | Quiver plus its strap. |
| `accessories.janeu` *opt* | boolean | Sacred thread, left shoulder to right hip. |
| `accessories.necklace` *opt* | boolean | Gold choker with a ruby pendant, plus a long haar if there are no malas. |
| `accessories.bridal` *opt* | boolean | Maang tikka and nath. |
| `pose.rightHand` | `bow` `gada` `sword` `blessing` `relaxed` | Blessing = abhaya mudra. |

## Characters in a story

The lab shows a character standing still. In an episode the same spec is
driven by a skeleton:

| File | What it does |
| --- | --- |
| `rig.ts` | the skeleton and `POSES` (namaste, kneel, throne, weep, plead ...). Arms are set by rotation (`fk`) or by "wrist here, fingers there" (`reach`, two-bone IK), so one pose fits every body plan |
| `Actor.tsx` | plays a page's cue: walking, facing, head look, pose and expression blending |
| `characters/costumes.ts` | the same people in other clothes (Ram as prince, Ram in valkal) and supporting roles (Sumantra) |

`Character.tsx` without a `rig` prop renders the lab pose, so `/lab` does not
depend on any of this.

### Add an episode

1. Copy the shape of `content/stories/vanvas.ts`: `cast` maps an id to a spec,
   each page sets `world`, `mood`, `characters` (cues) and `camera`.
2. New place? Add a component under `components/book3d/world/` and register it
   in `world/worlds.tsx` plus `WorldId` in `story/types.ts`. Existing:
   `sabha`, `kaksh`, `nagar` (Ayodhya) and `baarish`.
3. New pose? Add it to `Pose` in `story/types.ts` and to `POSES` in `rig.ts`.
4. Add the book to `content/books.ts` with a 960x720 cover in `public/covers/`.
5. Background people: `<Crowd people={...} watch={[ids]} />` from
   `world/ayodhya/Crowd.tsx`. Each person has a kind (man, woman, child), two
   gestures they drift between, and optionally a walk.
6. Voice-over: write `content/voices/<slug>.script.json` (who speaks, in
   Devanagari), run `scripts/voice/make_voices.py` (setup is in its header),
   then set `voice` on the story. Without `voice` the page is silent. The
   script also writes `<slug>.timing.json`, which highlights the line being
   spoken: every sentence and every new speaker is one line, in the page's text
   and in the script alike, so both need the same number of lines
   (`story/lines.ts`).
7. Check every page at desktop size and at 390x844, before and after its tap.
   If people stand far apart, give the camera shot `portrait: 1.3`. Then again
   in walking mode: the scene must show beside the avatar.

When measuring FPS, bring the browser window to the front first: a covered
window is throttled to about 1 FPS.

## Walking in the story

A story with a `map` can be read in two ways: "Kahani dekho" (the page's camera
and text) and "Kahani mein utro" (the reader's own avatar walks through the
scene). Pages, cues, taps and voice are the same data in both.

| File (`components/book3d/`) | What it does |
| --- | --- |
| `world/ayodhya/map.ts` | where each place lies in the city, floor height, what blocks the way, where the visitor starts, the chariot's seat |
| `world/ayodhya/Ayodhya.tsx` | draws the whole city: the page's own place plus palace, bazaar, gate, forest and river around it |
| `explore/map.ts` | `WorldMap`, and walking: slides along walls, climbs steps, keeps the camera out of walls |
| `explore/Visitor.tsx` | the avatar and the camera behind it; boarding the chariot; "wapas chalo" |
| `explore/avatar.ts`, `AvatarPicker.tsx` | the choices (form, skin, hair, clothes), turned into a `CharacterSpec` and kept in the browser |
| `explore/ExploreHud.tsx`, `input.ts` | joystick, keys, subtitles, compass; what they ask for is read by `Visitor.tsx` every frame |

- The page's place always sits at the origin, so cues keep working: scene
  position = map position − `places[world]`.
- A cue with `ride: true` stands on the chariot. The chariot waits until the
  visitor is aboard and stops when they step down (`runtime.rath`).
- People turn to a visitor who does namaste nearby, are not walked through, and
  are not drawn when they stand right in front of the camera (`inFrontOfLens`).
- New story: write a map like `world/ayodhya/map.ts`, register it in
  `world/maps.ts` and `MapId`, set `map` on the story. The map must contain
  every `world` its pages use. Start the visitor where nothing is within 4.5 m
  behind them, or the camera is pushed into their back.
- Speed: this mode draws about 1.3 times as many parts as the other one. With
  the CPU slowed 4 times (a middling phone) the limit is the number of draw
  calls, not pixels or shadows; two thirds of them are the 50 to 100 parts of
  each main character. Merging a character's parts per bone is the first thing
  to try if phones struggle.

## Review checklist

Check every new character from these angles before calling it done. In dev,
`window.__ramCam([x,y,z], [tx,ty,tz])` moves the camera, which is what the
Playwright screenshots use (scale y by height / 1.85).

| Shot | Look for |
| --- | --- |
| Front (Poora button) | silhouette, colours, nothing floating or clipping |
| Face (Chehra button) | eyes, brows, tilak, moustache and beard, jewellery |
| Three-quarter | saree pallu, beard over the chest, raised hand, tail |
| Chest | mala, necklace, angavastram, robe not hiding or cutting the body |
| Hands | fingers not crossing the weapon or each other |
| Back | hair length, braid, quiver strap, pallu end, back muscle lines |
| Dhoti/saree close-up | pleats, kaccha tuck, sash knot, zari borders |
| Feet | toes attached, hem above the ankles (dhoti) |

The page must show 0 console errors. The `THREE.Clock` deprecation warning
comes from react-three-fiber and is expected.

## Needs new parts

These characters still can't be described by a spec:

| Character | Missing parts |
| --- | --- |
| Jatayu, Sampati | bird body, wings, beak |
| Jambavan | bear face and fur body |
| Kumbhkaran | giant proportions (beyond uniform height scaling), heavier face |
| Rishis with a kamandal | left-hand props |
| Battle scenes | fighting poses in `rig.ts`; drawing a bow |

When one of these is built, add it to `Character.tsx` (or a new part file)
behind a new optional spec field, give the field a default in `withDefaults`
that keeps existing characters unchanged, and update this README.
