// Gear from the harbor shop: 12 rods that set how deep the line reaches and how hard it can be
// pulled, and 24 shop baits. Shop baits are mostly tier 0 (they feed link-1 fish); every fish you
// land joins the bucket as live bait of its own tier, which is how the chain climbs.

export const RODS = [
  { name: 'Willow Switch', depth: 60, strength: 0.9, reel: 0.9, price: 0 },
  { name: 'Reed Runner', depth: 120, strength: 1.0, reel: 1.0, price: 120 },
  { name: 'Cove Caster', depth: 180, strength: 1.08, reel: 1.05, price: 300 },
  { name: 'Kelp Whip', depth: 250, strength: 1.15, reel: 1.1, price: 600 },
  { name: 'Gullwing', depth: 330, strength: 1.22, reel: 1.15, price: 1000 },
  { name: 'Coral Spine', depth: 420, strength: 1.3, reel: 1.2, price: 1600 },
  { name: 'Orchard Oak', depth: 500, strength: 1.38, reel: 1.25, price: 2400 },
  { name: 'Bluefall', depth: 600, strength: 1.46, reel: 1.3, price: 3400 },
  { name: 'Whalebone', depth: 700, strength: 1.55, reel: 1.36, price: 4600 },
  { name: 'Twilight Reach', depth: 800, strength: 1.64, reel: 1.42, price: 6000 },
  { name: 'Basalt Heart', depth: 900, strength: 1.74, reel: 1.5, price: 7800 },
  { name: "Lord's Line", depth: 1000, strength: 1.86, reel: 1.6, price: 10000 },
];

// sink: how fast it falls (x the base rate); scent: bite chance; glow: helps below 400 m;
// dawn: extra bites at dawn and dusk.
export const BAITS = [
  { name: 'Red Worm', tier: 0, sink: 1, scent: 1, glow: 0, dawn: 0, price: 0, pack: 99 },
  { name: 'Bread Ball', tier: 0, sink: 0.8, scent: 0.9, glow: 0, dawn: 0, price: 5, pack: 10 },
  { name: 'Cricket', tier: 0, sink: 0.9, scent: 1.15, glow: 0, dawn: 0.3, price: 8, pack: 10 },
  { name: 'Sweet Corn', tier: 0, sink: 1, scent: 1.05, glow: 0, dawn: 0, price: 6, pack: 10 },
  { name: 'Maggot Pot', tier: 0, sink: 0.9, scent: 1.25, glow: 0, dawn: 0, price: 12, pack: 10 },
  { name: 'Sandworm', tier: 0, sink: 1.2, scent: 1.2, glow: 0, dawn: 0.2, price: 15, pack: 10 },
  { name: 'Mayfly', tier: 0, sink: 0.7, scent: 1.1, glow: 0, dawn: 0.5, price: 10, pack: 10 },
  { name: 'Cheese Cube', tier: 0, sink: 1, scent: 1.3, glow: 0, dawn: 0, price: 18, pack: 10 },
  { name: 'Lead Worm', tier: 0, sink: 1.8, scent: 1, glow: 0, dawn: 0, price: 25, pack: 10 },
  { name: 'Glow Worm', tier: 0, sink: 1.1, scent: 1.1, glow: 1, dawn: 0, price: 40, pack: 10 },
  { name: 'Dawn Fly', tier: 0, sink: 0.8, scent: 1.15, glow: 0, dawn: 1, price: 30, pack: 10 },
  { name: 'Clam Strip', tier: 0, sink: 1.3, scent: 1.4, glow: 0, dawn: 0, price: 35, pack: 10 },
  { name: 'Grass Shrimp', tier: 1, sink: 1, scent: 1.1, glow: 0, dawn: 0, price: 60, pack: 5 },
  { name: 'Spoon Lure', tier: 1, sink: 1.5, scent: 0.9, glow: 0.4, dawn: 0, price: 90, pack: 3 },
  { name: 'Feather Jig', tier: 1, sink: 1.6, scent: 1, glow: 0, dawn: 0.6, price: 110, pack: 3 },
  { name: 'Crab Claw', tier: 1, sink: 1.4, scent: 1.3, glow: 0, dawn: 0, price: 130, pack: 3 },
  { name: 'Squid Strip', tier: 2, sink: 1.4, scent: 1.2, glow: 0.2, dawn: 0, price: 220, pack: 3 },
  { name: 'Silver Spinner', tier: 2, sink: 1.8, scent: 0.9, glow: 0.6, dawn: 0, price: 260, pack: 2 },
  { name: 'Octopus Leg', tier: 2, sink: 1.5, scent: 1.4, glow: 0, dawn: 0, price: 300, pack: 2 },
  { name: 'Glow Squid', tier: 2, sink: 1.6, scent: 1.2, glow: 1, dawn: 0, price: 380, pack: 2 },
  { name: 'Deep Lead Jig', tier: 2, sink: 2.4, scent: 1, glow: 0.5, dawn: 0, price: 420, pack: 2 },
  { name: 'Dusk Plug', tier: 2, sink: 1.3, scent: 1.1, glow: 0.3, dawn: 1, price: 350, pack: 2 },
  { name: 'Mirror Minnow', tier: 2, sink: 1.7, scent: 1.3, glow: 0.8, dawn: 0.4, price: 520, pack: 2 },
  { name: 'Golden Grub', tier: 2, sink: 2, scent: 1.6, glow: 1, dawn: 0.5, price: 800, pack: 1 },
];

/** Live bait made from a landed fish: its tier is the fish's tier, so it feeds the next link. */
export function liveBaitFrom(species, lengthCm) {
  return {
    name: `Live ${species.name}`,
    tier: species.tier,
    sink: 1.2 + species.tier * 0.12,
    scent: 1.35,
    glow: species.colors.glow ? 0.7 : 0,
    dawn: 0,
    live: true,
    speciesId: species.id,
    length: lengthCm,
  };
}
