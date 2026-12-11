/**
 * Shared state between the DOM scenes (which own scroll) and the WebGL stage (which only draws).
 * Scenes write, acts read every frame. No three.js import here, so scenes stay light.
 * Every value is a pure function of the scroll position (or of a click), so everything reverses.
 */

/** the hero bean (act bean-to-cup · host hero) */
export const hero = {
  dir: 1 as 1 | -1,   // 1 = LTR · -1 = RTL: the bean stands on the end side                    (scenes/hero.ts)
  still: false,       // OS reduced motion: photoreal, no spin, no glitch                       (scenes/hero.ts)
  p: 0,               // 0…1 progress through the hero section (the graphics upgrade, then the fall) (scenes/hero.ts)
  mx: 0, my: 0,       // −1…1 the mouse (desktop)                                                (scenes/hero.ts)
};

/** the dessert select (act bean-to-cup · host desserts) */
export const desserts = {
  dir: 1 as 1 | -1,   // the waiting dessert stands on the end side                              (scenes/desserts.ts)
  still: false,       // OS reduced motion: switches cut with a cross-fade, dust and drips stand still (scenes/desserts.ts)
  selected: 0,        // 0 = cheesecake · 1 = tiramisu                                            (scenes/desserts.ts)
  flavour: 0,         // cheesecake sauce: 0 = strawberry · 1 = lotus                             (scenes/desserts.ts)
  enter: 0,           // 0…1 the section scrolling in: flat colour → pixels → photoreal           (scenes/desserts.ts)
  mx: 0, my: 0,       // −1…1 the mouse (desktop)                                                 (scenes/desserts.ts)
};

/** The act's frame for a still (dev only, `?poster=…`: scripts/shoot-stills.mjs) — no time, no pointer. */
export const poster = { on: false };
