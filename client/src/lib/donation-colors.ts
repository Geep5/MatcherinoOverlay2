/**
 * 10 color tiers for donation amounts, scaling up to $50,000.
 * Each tier defines a hex color and an rgba for glow/particle effects.
 */

export interface DonationTier {
  /** Min amount (inclusive) */
  min: number;
  /** Display label */
  label: string;
  /** Primary hex color */
  hex: string;
  /** CSS rgba for glows at 0.8 opacity */
  rgba: string;
  /** CSS rgba for particle burst */
  rgbaParticle: string;
}

const TIERS: DonationTier[] = [
  { min: 0,     label: "Bronze",    hex: "#a0785a", rgba: "rgba(160,120,90,0.8)",  rgbaParticle: "rgba(160,120,90,0.5)" },
  { min: 10,    label: "Silver",    hex: "#94a3b8", rgba: "rgba(148,163,184,0.8)", rgbaParticle: "rgba(148,163,184,0.5)" },
  { min: 25,    label: "Gold",      hex: "#eab308", rgba: "rgba(234,179,8,0.8)",   rgbaParticle: "rgba(234,179,8,0.5)" },
  { min: 50,    label: "Emerald",   hex: "#10b981", rgba: "rgba(16,185,129,0.8)",  rgbaParticle: "rgba(16,185,129,0.5)" },
  { min: 100,   label: "Sapphire",  hex: "#3b82f6", rgba: "rgba(59,130,246,0.8)",  rgbaParticle: "rgba(59,130,246,0.5)" },
  { min: 250,   label: "Amethyst",  hex: "#8b5cf6", rgba: "rgba(139,92,246,0.8)",  rgbaParticle: "rgba(139,92,246,0.5)" },
  { min: 500,   label: "Ruby",      hex: "#ef3a42", rgba: "rgba(239,58,66,0.8)",   rgbaParticle: "rgba(239,58,66,0.5)" },
  { min: 1000,  label: "Diamond",   hex: "#06b6d4", rgba: "rgba(6,182,212,0.8)",   rgbaParticle: "rgba(6,182,212,0.5)" },
  { min: 5000,  label: "Champion",  hex: "#f97316", rgba: "rgba(249,115,22,0.8)",  rgbaParticle: "rgba(249,115,22,0.5)" },
  { min: 10000, label: "Legendary", hex: "#ec4899", rgba: "rgba(236,72,153,0.8)",  rgbaParticle: "rgba(236,72,153,0.5)" },
];

/**
 * Returns the color tier for a given donation amount.
 * Tiers: $0, $10, $25, $50, $100, $250, $500, $1000, $5000, $10000+
 */
export function getDonationTier(amount: number): DonationTier {
  let matched = TIERS[0];
  for (const tier of TIERS) {
    if (amount >= tier.min) {
      matched = tier;
    } else {
      break;
    }
  }
  return matched;
}
