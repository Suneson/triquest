---
name: Sprint Ville
description: A tactile 3D sports game where real training builds your village.
colors:
  club-navy: "#16264D"
  moske-blue: "#0C4CAE"
  sky-blue: "#6EA8FF"
  locker-cream: "#E6D7BD"
  locker-cream-hi: "#F4EAD6"
  locker-cream-edge: "#B9A684"
  paper-cream: "#F1ECE1"
  kit-tan: "#CFC4AE"
  bottle-ink: "#0A2715"
  earned-gold: "#F2C14E"
  backdrop-blue: "#557BA8"
  swim-ribbon: "#4EA8DE"
  bike-ribbon: "#0C4CAE"
  run-ribbon: "#39A672"
  gym-ribbon: "#E0A92E"
  alert-red: "#D9443B"
  chalk-white: "#F2F5FC"
typography:
  display:
    fontFamily: "'MOSKE Display', 'Arial Black', sans-serif"
    fontSize: "24px"
    fontWeight: 900
    lineHeight: 1
  headline:
    fontFamily: "'MOSKE Display', 'Arial Black', sans-serif"
    fontSize: "20px"
    fontWeight: 900
    lineHeight: 1.1
  title:
    fontFamily: "'MOSKE Display', 'Arial Black', sans-serif"
    fontSize: "17px"
    fontWeight: 900
    lineHeight: 1.2
  body:
    fontFamily: "'MOSKE Sans', system-ui, sans-serif"
    fontSize: "17px"
    fontWeight: 500
    lineHeight: 1.4
  label:
    fontFamily: "'MOSKE Sans', system-ui, sans-serif"
    fontSize: "13px"
    fontWeight: 600
    lineHeight: 1.1
rounded:
  ribbon: "3px"
  tab: "14px"
  card: "16px"
  pill: "9999px"
spacing:
  sp-1: "4px"
  sp-2: "8px"
  sp-3: "12px"
  sp-4: "16px"
  sp-5: "24px"
  sp-6: "32px"
  sp-7: "48px"
components:
  game-card:
    backgroundColor: "{colors.locker-cream}"
    textColor: "{colors.bottle-ink}"
    rounded: "{rounded.card}"
    padding: "12px 14px 14px"
  game-tab:
    backgroundColor: "{colors.locker-cream}"
    textColor: "{colors.bottle-ink}"
    rounded: "{rounded.tab}"
    height: "72px"
  game-tab-active:
    backgroundColor: "{colors.sky-blue}"
    textColor: "{colors.chalk-white}"
    rounded: "{rounded.tab}"
  button-painted:
    textColor: "{colors.chalk-white}"
    typography: "{typography.headline}"
    height: "52px"
  day-ribbon:
    backgroundColor: "{colors.swim-ribbon}"
    textColor: "{colors.chalk-white}"
    rounded: "{rounded.ribbon}"
    height: "44px"
  pop-button:
    backgroundColor: "{colors.moske-blue}"
    textColor: "{colors.chalk-white}"
    rounded: "{rounded.card}"
    padding: "8px 18px"
    height: "44px"
---

# Design System: Sprint Ville

## Overview

**Creative North Star: "The Clubhouse Locker"**

Sprint Ville looks like a sports club's kit room come to life:
- painted game art;
- warm cream cards;
- glossy, bevelled buttons that press down under the thumb;
- the 3D village and its athletes always behind or around them.

It is a tactile mobile game, not a flat app. Every control should feel like a physical piece you can press, earn or collect.

The art leads. Custom painted icons, rank emblems, chests, the bottom-dock pictures, the button plates and the 3D scenes all carry the identity. The CSS frames that art: cream plates, navy text and sport-coloured ribbons. It never replaces the art with flat icons or plain rectangles. New art follows docs/ART-DIRECTION.md.

Density is game-like, not dashboard-like: big targets, one clear next action, details folded behind an "i" or a film. The look is deliberately its own sports-club world, not a recreation of Clash Royale or any other game. The quilted backdrop is one of the borrowed parts and is due to be swapped.

**Key Characteristics:**
- Painted, image-generated art for every icon, badge, button plate and nav tab.
- Warm cream game cards with a darker bottom edge, floating on a blue backdrop.
- Glossy, bevelled buttons that sink 2px when pressed.
- Sport-coloured ribbons under the Journal's day strip.
- Springy, physical motion that answers every touch.

## Colors

A navy-and-cream sports-club palette, lit by sky blue, with each sport keeping its own colour and gold reserved for what you earned.

### Primary
- **Club Navy** (#16264D): the house ink. Headings and text on cream, the screen headers' plate, and shadows under panels. This is the colour of the MOSKE kit.
- **MOSKE Blue** (#0C4CAE): the brand blue. Primary pop buttons, XP numbers on cards and the bike ribbon.

### Secondary
- **Sky Blue** (#6EA8FF): what's open or active. The open tab's glossy gradient and highlights on blue surfaces.
- **Earned Gold** (#F2C14E): coins, trophies and earned rewards only, and the AI plan button. Never trim, rims or decoration.

### Tertiary
- **The sport ribbons:** swim (#4EA8DE), bike (#0C4CAE), run (#39A672) and gym (#E0A92E). They mark which sport a day or session belongs to.
- **Alert Red** (#D9443B): badges, counts, full storage and errors.

### Neutral
- **Locker Cream** (#E6D7BD): the face of game cards, tabs and panels.
  - Its top highlight is Locker Cream Hi (#F4EAD6).
  - Its pressed-in bottom edge is Locker Cream Edge (#B9A684).
- **Paper Cream** (#F1ECE1) and **Kit Tan** (#CFC4AE): lighter sheets and their borders.
- **Bottle Ink** (#0A2715): dark text on cream cards, a near-black green rather than pure black.
- **Backdrop Blue** (#557BA8): the screen colour behind the Journal, Chat, Battle and Ranks, under the backdrop picture.
- **Chalk White** (#F2F5FC): text on blue, navy and painted buttons.

### Named Rules
**The Earned Gold Rule.** Gold appears only on what the player earned or spends: coins, trophies, chests, rewards. If it isn't a reward, it isn't gold.

**The One Sport, One Colour Rule.** A sport's ribbon colour means that sport everywhere. Never reuse swim, bike, run or gym colours for decoration.

## Typography

**Display Font:** MOSKE Display, self-hosted Libre Franklin held at 800–900 (its @font-face weight range clamps the axis, so it can never render light)
**Body Font:** MOSKE Sans, self-hosted Figtree (variable 300–900), at 500 for sentences and 600 for labels

**Character:** a sturdy, sporty grotesque, always heavy, for anything you read at a glance (titles, buttons, badges, numbers), next to a clean, friendly sans for anything you read through. Both are served from `fonts/`, so iPhone, Android and Windows draw the same letters.

### Scale
Seven steps (`--fs-xs` to `--fs-3xl`): 11, 13, 15, 17, 20, 24 and 30px. Nothing in between. The only exceptions are text painted onto sign art and the parcel badge, which are scaled with their pictures.

### Hierarchy
- **Display** (Display 900, 24–30px, line-height 1): the Close plate, screen titles, hero numbers and level-ups.
- **Headline** (Display 900, 20px, 1.1): section heads, sheet titles and painted-button labels (button labels run about 16px).
- **Title** (Display 900, 17px, 1.2): game-card titles.
- **Body** (Sans 500, 17px, 1.5): sentences, notes, descriptions and form text. 700 for bold words. Keep lines under about 65 characters on wide screens.
- **Label** (Sans 600 or Display, 13px, 1.1): tab captions, chips and stat labels, in sentence case. Only short badges and tags (one or two words) stay in capitals.
- **Numbers:** coins, carbs, stamina, timers, km, trophies and XP use tabular figures.

### Named Rules
**The Same Letters Everywhere Rule.** No installed font comes first in any stack. Every face is self-hosted and named MOSKE Display or MOSKE Sans.

**The Read Lighter Rule.** Sentences are set in the sans at 500, never the heavy display face. Heavy is for glance-reading only.

**The No Axis Lock Rule.** Never set `font-variation-settings: 'wght'` on `html`, `body` or a whole screen. It overrides every `font-weight` below it. Use `font-weight` and the `--fw-*` tokens.

## Layout

The app is a phone-first single column at the width of the phone.
- **Dock:** five painted tab pictures in one 80px tray, floating just above the home indicator.
- **Full screens:** close with a fixed Close plate at the bottom, over a navy fade (the foot bar).
- **Sheets and pop-ups:** rise from the bottom.
- **Base view:** the 3D village fills the screen edge to edge, with the HUD (currencies, profile, side buttons) floating over it.

**Spacing** uses a 4px base step: 4, 8, 12, 16, 24, 32, 48.
- Cards are 12–16px inside.
- Panels are 20px inside.
- Sections are 32px apart.
- Days in the Journal are 40px apart.

**Safe areas** are respected top and bottom (`--safe-t`, `--safe-b`).

### Named Rules
**The Nothing Overlaps Rule.** Floating art never covers a control or text:
- HUD bars, side buttons and chest floats;
- the coach and tutorial cards;
- badges and the Close plate.

Collisions are fixed by layout and a single, documented z-index order, not by raising z-index or adding `!important`.

## Elevation & Depth

Depth is real and layered. The backdrop reads as far away. Cards and panels float forward on deep, soft navy shadows. Buttons sit on a solid bottom edge, so a press visibly sinks them. Painted art carries its own lighting, and CSS shadows only place it on the page.

### Shadow Vocabulary
- **Deep** (`0 10px 18px rgba(8,25,60,.42), 0 24px 44px rgba(8,25,60,.26)`): a card or panel far off the backdrop.
- **Lift** (`0 6px 12px rgba(8,25,60,.38), 0 14px 26px rgba(8,25,60,.22)`): a button or chip over the backdrop.
- **Bevel edge** (`inset 0 -3px 0 #B9A684`): the pressed-in bottom of every cream card and tab.
- **Solid base** (`0 4px 0 <darker shade>`): the pop button's base that it presses into.
- **Art drop** (`drop-shadow(0 2px 1px rgba(0,0,0,.35))`): seats painted icons on a plate.

### Named Rules
**The Press Sinks Rule.** Anything tappable has a visible bottom edge and moves down 2px when pressed. A tappable thing with no depth is a bug.

## Shapes

The form language is soft and chunky.
- Cards: gently rounded corners (16px).
- Tabs: 14px.
- Counts, pills and gauges: fully round.
- Painted button plates: their own silhouette from the artwork, set as a 9-slice image so the ends never stretch.
- Day ribbons: a banner tail cut by a clip-path (a V notch at the bottom).
- Rank emblems: beveled metal hexes.
- Arenas and chests: painted objects, never CSS shapes.

## Components

### Buttons
Tactile and confident: each one is a painted plate you press.
- **Painted button** (52px tall): the main action button. Its face is a painted image (`icons/UI/buttons/btn-*.webp`) stretched as a 9-slice border image.
  - Variants: primary blue, confirm green, cream secondary, dark, danger red, battle-pass gold.
  - Label: white 16px heavy text with a 1px dark drop.
  - Press: sinks 2px and dims slightly.
  - Disabled: greyed, not hidden.
  - Focus: 3px sky-blue ring.
- **Pop button** (44px min): a smaller glossy button for secondary actions.
  - A vertical gradient face, a white inner top highlight, and a solid 4px darker base.
  - Colour variants: blue, gold, green.
- **Close plate:** a painted plate fixed at the bottom centre of full screens, with "Close" in 23px heavy white. A pressed-plate image swaps in on press.
- **Action colours (Journal):** gold for AI plan, coral for Calendar, green for Add a session. Baby blue marks only the open tab.

### Cards / Containers
- **Game card:**
  - Corners: 16px.
  - Face: a cream gradient (Locker Cream Hi → Locker Cream).
  - Edge and shadow: a 3px pressed-in bottom edge (Locker Cream Edge), floating on the Deep shadow.
  - Padding: 12px 14px 14px.
  - Press: sinks 2px.
  - Used for Journal sessions, duel facts and shop items.
- **Workout panel:** white sections inside the workout sheet (16px corners, 14px padding) for the session's tiles, the blue XP reward card and Strava's real numbers.

### Navigation
- **The dock:** five painted pictures (Journal, Battle, Home, Chat, Ranks) with small labels.
  - The open tab's picture hops on tap and gently breathes.
  - Locked tabs are greyed with a small lock.
  - Red count badges nudge now and then.
- **Game tabs (inside screens):**
  - Cream plates with a painted icon and a 12px label, 72px tall.
  - The open tab turns glossy sky blue, rises 2px, and its white label gets a dark outline.

### Day Ribbon (signature)
Each day in the Journal's week strip hangs a sport-coloured ribbon (44px, a V-notched tail) with a white sport glyph.
- Two sports on one day share a wider ribbon.
- The selected day lifts its ribbon 2px.

### HUD Gauges (base)
Glossy round gauges for coins (gold), carbs (blue) and stamina (yellow): a fill over a dark track with a painted icon.

## Design Anchor (locked 17 Dec 2026)

Journal and Chat are the reference screens. Every other screen is brought towards them, never the other way.

**North star:** a warm athletic field journal with tactile bevelled game surfaces, plus crisp sports-broadcast race telemetry (scorebug, timeline, lead lines) on race screens. Take the material quality of those surfaces, not another game's layouts.

**Keep, do not redesign:**
- **Journal:** the speckled navy backdrop, warm cream card stock, the sky-blue double-bevelled hero frame, the cream day cards, and the floating bottom dock.
- **Chat:** the layout, with the General / Direct / Club tabs and the club banner pinned together.
- **The 2D Spectate mini-track** on the club race: its concept stays. Only polish the frame and stop the avatar badges from overlapping.
- **The four tactical card paintings** (Banana, Gel, Poker face, Sealed envelope). New cards copy their framing, lighting and cartoon-athletic style.

**Banned in game UI:**
- Raw system emoji.
- Flat unstyled white or dark-blue boxes next to bevelled cards.
- Flat vector icons next to glossy 3D icons.
- Wireframe `[?]` placeholders.
- More than one row of filter bars stacked on top of each other.

**Stacking:** the floating dock and the top bar always paint above screen content. Each screen's content lives in its own stacking context (`main.view` is isolated), so a z-index inside a screen can never climb over the dock.

## Do's and Don'ts

### Do:
- **Do** keep every custom image-generated icon, badge, emblem, chest, 3D scene, bottom-dock picture and painted button plate.
- **Do** keep the warm cream game cards, the ribbon day strip and the glossy, bevelled feel.
- **Do** keep to these kinds of UI refinement:
  - layout collisions, spacing and alignment;
  - z-index and CSS cleanup;
  - fonts that render the same on every device;
  - background swaps (the quilt is being replaced; track and brick backgrounds are the candidates).
- **Do** give every tappable thing a bottom edge and a 2px press.
- **Do** use the motion tokens:
  - presses finish in 100–300ms;
  - arrivals ease out (`cubic-bezier(0.16, 1, 0.3, 1)`, sheets 300ms);
  - exits ease in (`cubic-bezier(0.7, 0, 0.84, 0)`, 160–180ms);
  - pops use the spring (`--spring-pop`, 270ms).
- **Do** honour reduced motion and keep targets at least 44px.
- **Do** write labels in sentence case, in plain words, in English and Spanish.

### Don't:
- **Don't** flatten buttons into plain rectangles or swap painted art for flat or library icons.
- **Don't** redesign the visual world. Changes are refinements inside this system.
- **Don't** add new gold to trims, rims, lamps or decoration.
- **Don't** fix overlaps by stacking more z-index or `!important`. Fix the layout.
- **Don't** set sentences in the heavy display weight.
- **Don't** use pure black. Use Club Navy or Bottle Ink.
- **Don't** recreate Clash Royale or any other specific game, or add more of its patterns.
- **Don't** put a different bird than the exact MOSKE logo on kit, signs or the store.
