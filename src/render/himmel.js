// How much open sky there is above a point (0.5.234): 1 = open field, 0 = tunnel. Only looks: a wide open pit gets daylight, a shaft does not.
const DIRS = [[0, 1, 0]]; for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; DIRS.push([Math.sin(a) * 0.707, 0.707, Math.cos(a) * 0.707]); }
export function openSky(grid, x, y, z) { let n = 0; for (const [a, b, c] of DIRS) if (!grid.raycast(x, y, z, a, b, c, 60, 0.25)) n++; return n / DIRS.length; }
// how underground it feels: depth 0…1 as before, but under open sky most of the darkening is taken back
// is it dark enough to need the head lamp? At night, or deep in a shaft or tunnel – not in an open pit by day (0.5.311)
export const needsLamp = (under, day) => under > 0.5 || day < 0.35;
export const underground = (depth01, open) => depth01 * (1 - 0.7 * Math.max(0, Math.min(1, (open - 0.15) / 0.6)));
