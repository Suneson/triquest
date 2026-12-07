# Walls

Clash of Clans-style walls on the base (the plot, platform included) and in the club room.

## Playing

- `js/app/wall-edit.js`. Tap a wall: a ghost wall shows on each free side (tap it to build there) with an arrow to drag a whole line out. Drag the wall itself to move it; it turns red where it can't go.
- The bar at the bottom: **Select row**, **Style**, **Undo**, **Remove**. A selected row moves, restyles and goes as one.
- With no wall up yet, the edit button (bottom right) has one to start from. On the base a wall is 2 x 2 tiles (the plot is 48 tiles a side); in the club room, 1 tile. Walls side by side join up by themselves.
- Styles: base brick, glass, hedge; club room club panel (wood and green leather), glass, brick. Wood stays in the club room.

## Budget

- 5 walls at level 1, 5 more each level, 50 at most (`walls.js budget`).
- The base's level is the locker room's (account level); the club room's is the club house's (4 for now, so 20).
- Restyling a wall that's already there costs nothing. When the budget is used up the count turns red and shakes.

## Data and drawing

- Saved in settings as `walls: { [geom]: { 'u,v': style } }` (`plot-48`, `club-32`), synced with the account like the floor paint. `clean()` drops unknown styles, blocked tiles and anything over the budget.
- `floor-paint-view.js` writes the list (`u,v,style,e,s;...`) on a hidden `.dg-walls` in the room's picture; `base-gl.js buildWalls()` turns it into lit 3D boxes on the tile grid, so they sort in depth with the items and the athlete. Textures are drawn on a canvas (no pictures to load).
- Without three.js (`?three=0`, or the boot guard's tier 2 after crashed starts) `diorama-view.js` draws them flat: SVG isometric boxes in `.dg-items`, stacked by the world y of their front corner like the items (`onFlatWalls` hook in floor-paint-view.js). Before this, a phone that had fallen back off 3D saw the counter go up but no walls.

## Not done yet

- Items can stand on a wall's tile; walls don't block placement or walking yet.
- Wall-mounted items (frames, trophies, TV, shelves snapping to a wall face).
- Painted art per style (the canvas textures stand in); the old divider items still exist.
