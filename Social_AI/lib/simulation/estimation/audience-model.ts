import type { AudienceConfig, ContentSignalsExtended } from "@/types";
import { clamp } from "@/lib/utils";
import { AUDIENCE_TIERS, type AudienceTierKey } from "./calibration-constants";

/**
 * LAYER 2 — audience matching.
 *
 * A viral Reel crosses concentric audience tiers even when the seeded target is
 * narrow. We model four tiers, each with a relative reachable size and an
 * affinity (mean P(this tier likes/keeps it)). Affinity decays as the frontier
 * moves outward; broadly-appealing content decays slowly.
 */

export interface AudienceTier {
  key: AudienceTierKey;
  label: string;
  /** relative size of the reachable pool */
  size: number;
  /** mean audience affinity for content that reaches this tier (0..1) */
  affinity: number;
  /** probability the cascade crosses INTO this tier from the previous one */
  crossInProbability: number;
}

export interface AudienceModel {
  tiers: AudienceTier[];
  /** how tightly the seeded audience is defined (0 = platform-wide, 1 = narrow niche) */
  nichenessScore: number;
  /** blended affinity of a typical *reached* viewer once the algo is involved */
  effectiveAffinity: number;
}

function nicheness(audience: AudienceConfig): number {
  const w = audience.dimensionWeights;
  const anchored = (w.interests + w.profession + w.technicalSophistication) / 3;
  const sizeFactor = 1 - Math.min(1, audience.audienceSize / 10_000);
  return clamp(anchored * 0.7 + sizeFactor * 0.3);
}

export function buildAudienceModel(
  audience: AudienceConfig,
  signals: ContentSignalsExtended,
): AudienceModel {
  const niche = nicheness(audience);
  const breadth = signals.broadAppeal;

  // primary affinity is high; each outward tier loses affinity, but broad-appeal
  // content loses much less.
  const decay = 0.55 - breadth * 0.4; // 0.15 (very broad) .. 0.55 (very niche)
  const primaryAffinity = clamp(0.62 + breadth * 0.2);

  const tiers: AudienceTier[] = AUDIENCE_TIERS.map((t, i) => {
    const affinity = clamp(primaryAffinity * Math.pow(1 - decay, i));
    // crossing outward requires the content to travel: shareability + surprise +
    // relatability carry it; a narrow niche makes the first crossing harder.
    const carry = clamp(
      signals.shareability * 0.4 +
        signals.relatability * 0.25 +
        signals.surprise * 0.15 +
        signals.humor * 0.2,
    );
    const crossInProbability =
      i === 0 ? 1 : clamp(carry * (1 - niche * 0.35) * Math.pow(0.82, i - 1));
    return {
      key: t.key,
      label: t.label,
      size: t.reach,
      affinity,
      crossInProbability,
    };
  });

  // How far the content actually escapes the primary tier (0 = stays niche,
  // 1 = travels the whole tier stack).
  let escape = 0;
  let cum = 1;
  for (let i = 1; i < tiers.length; i++) {
    cum *= tiers[i]!.crossInProbability;
    escape += cum * tiers[i]!.size;
  }
  escape = clamp(escape / 1.4);

  // A niche piece is judged at its primary-tier affinity; a piece that escapes
  // is judged at a lower blended affinity (it's shown to colder audiences).
  const broadBlend = clamp(
    tiers.reduce((s, t) => s + t.affinity * t.size, 0) /
      tiers.reduce((s, t) => s + t.size, 0),
  );
  const effectiveAffinity = clamp(
    primaryAffinity * (1 - escape) + broadBlend * escape,
    0.15,
    0.9,
  );

  return { tiers, nichenessScore: niche, effectiveAffinity };
}
