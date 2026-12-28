// The yellow corners round the aimed object (0.5.144) are gone since 0.5.311 (Julian): the key hints name the object.
// 0.5.273: size of the ring at the aimed spot: D = distance to your eyes, f = how squarely you look at the ground (1 = straight, 0 = along it)
export const ringScale = (D, f) => Math.max(0.2, Math.min(1, (D - 0.2) / 1.8)) * Math.max(0.35, Math.min(1, f * 1.8));
