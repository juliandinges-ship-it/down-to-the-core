// Measures of the two drop pits in the coordinates of the buyer's hall (front looks to +z). Pure numbers, also used by the building rules.
// 0.5.289: the shaft stands 4 m further out, a short belt at its bottom runs underground to the hall; a second shaft (mine carts) lies beside the hall.
// end = where the trench of the hall belt goes under the ground
export const SHAFT = { x: 3.6, z: 13.0, in: 1.42, out: 2.1, top: 0.12, deep: -2.1, slot: 0.6, trench: 4.9, end: 7.58, floor: -1.05, belt: -0.92 };
export const SHAFTS = [{ x: SHAFT.x, z: SHAFT.z }, { x: -10.4, z: 9.0 }];
export const GANTRY = { half: 2.45, dz: -2.75, w: 0.09 }; // posts of the sign on the hall's side of a shaft
