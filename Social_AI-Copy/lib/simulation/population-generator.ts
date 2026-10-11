import type {
  AudienceConfig,
  Persona,
  PersonaAction,
  PersonaArchetypeKey,
  SimulationConfig,
} from "@/types";
import { clamp } from "@/lib/utils";
import {
  ARCHETYPES,
  ARCHETYPE_LIST,
  TARGET_ARCHETYPES,
  type PersonaArchetypeSpec,
} from "./archetypes";
import {
  FIRST_NAMES,
  INTERESTS_CORE,
  INTERESTS_WIDE,
  LAST_NAMES,
  LOCATIONS_CORE,
  LOCATIONS_WIDE,
  PROFESSIONS_CORE,
  PROFESSIONS_WIDE,
} from "./constants";
import { deriveSeed, Rng } from "./prng";

const ACTION_KEYS: PersonaAction[] = [
  "adopt",
  "praise",
  "critique",
  "report_issue",
  "abandon",
  "churn",
  "pass",
  "like",
  "comment",
  "share",
  "ignore",
  "watch",
  "save",
  "follow",
];

const ARCHETYPE_BY_PROFESSION: Partial<Record<PersonaArchetypeKey, string[]>> = {
  power_user: ["Software Engineer", "Product Manager", "Operations Lead", "Data Scientist"],
  first_time_user: ["Retail Shopper", "Student / Casual User", "Freelance Designer"],
  skeptic_customer: ["Security & IT Admin", "Compliance Officer", "Financial Analyst"],
  price_sensitive: ["E-commerce Store Owner", "Accountant", "Retail Shopper", "Startup Founder"],
  busy_executive: ["Executive VP", "Startup Founder", "Operations Lead"],
  mobile_first: ["Retail Shopper", "Customer Success Manager", "Sales Representative"],
  developer_admin: ["DevOps Engineer", "Software Engineer", "Engineering Manager"],
  churn_risk: ["Retail Shopper", "Customer Success Manager", "Accountant"],
  casual_buyer: ["Retail Shopper", "Student / Casual User"],
  enterprise_buyer: ["Security & IT Admin", "Compliance Officer", "Billing Administrator"],
  early_adopter: ["UX Designer", "Product Manager", "Growth Marketer"],
};

function extractAudienceSignals(description: string) {
  const text = description.toLowerCase();
  const archetypeBoost: Partial<Record<PersonaArchetypeKey, number>> = {};
  const bump = (k: PersonaArchetypeKey, v: number) => {
    archetypeBoost[k] = (archetypeBoost[k] ?? 0) + v;
  };

  if (/power|pro|expert|advanced|frequent/.test(text)) bump("power_user", 2.5);
  if (/new|first|onboard|beginner|novice/.test(text)) bump("first_time_user", 2.5);
  if (/security|privacy|compliance|ciso|skeptic/.test(text)) bump("skeptic_customer", 2.5);
  if (/price|cost|budget|discount|shopper|consumer/.test(text)) bump("price_sensitive", 2.5);
  if (/executive|founder|leader|manager|director/.test(text)) bump("busy_executive", 2.0);
  if (/mobile|ios|android|phone|app/.test(text)) bump("mobile_first", 2.5);
  if (/developer|admin|api|devops|engineer|tech/.test(text)) bump("developer_admin", 2.5);
  if (/churn|at-risk|frustrated|complaint|support/.test(text)) bump("churn_risk", 2.0);
  if (/enterprise|b2b|corporate|procurement/.test(text)) bump("enterprise_buyer", 2.2);
  if (/beta|early|tester|adopter|feedback/.test(text)) bump("early_adopter", 2.2);

  const matchedInterests = INTERESTS_CORE.filter((i) =>
    text.includes(i.toLowerCase().split(" ")[0] ?? i),
  );
  const technical = /developer|admin|api|engineer|technical|sso|security/.test(text);

  return {
    archetypeBoost,
    interests: matchedInterests.length ? matchedInterests : INTERESTS_CORE.slice(0, 6),
    technical,
  };
}

function pickArchetype(
  rng: Rng,
  boost: Partial<Record<PersonaArchetypeKey, number>>,
  targetPull: number,
): PersonaArchetypeKey {
  const entries = ARCHETYPE_LIST.map((a) => {
    const base = a.prevalence;
    const boosted = base * (1 + (boost[a.key] ?? 0));
    const targeted = TARGET_ARCHETYPES.includes(a.key)
      ? boosted * (1 + targetPull * 1.4)
      : boosted * (1 - targetPull * 0.5);
    return [a.key, Math.max(0.001, targeted)] as const;
  });
  return rng.weighted(entries);
}

function weightedDimension(rng: Rng, weight: number, anchorMean: number): number {
  const spread = 0.1 + (1 - weight) * 0.35;
  const mean = 0.5 + (anchorMean - 0.5) * weight;
  return clamp(rng.gaussian(mean, spread));
}

function resolveActionPropensities(
  rng: Rng,
  spec: PersonaArchetypeSpec,
  socialActivity: number,
): Record<PersonaAction, number> {
  const out = {} as Record<PersonaAction, number>;
  for (const key of ACTION_KEYS) {
    const base = spec.actions[key] ?? 0.2;
    const social = key === "pass" || key === "abandon"
      ? 1 - socialActivity * 0.3
      : 0.6 + socialActivity * 0.6;
    out[key] = clamp(rng.gaussian(base, 0.1) * social);
  }
  return out;
}

export interface GeneratePopulationInput {
  audience: AudienceConfig;
  config: SimulationConfig;
  count: number;
}

export class PopulationGenerator {
  generate({ audience, config, count }: GeneratePopulationInput): Persona[] {
    const rootSeed = deriveSeed(config.randomSeed, "population");
    const signals = extractAudienceSignals(audience.targetDescription);
    const w = audience.dimensionWeights;
    const targetPull = clamp((w.interests + w.profession + w.productAffinity) / 3);

    const n = Math.max(1, Math.min(count, audience.audienceSize));
    const personas: Persona[] = [];

    for (let i = 0; i < n; i++) {
      const pr = new Rng(deriveSeed(rootSeed, `persona-${i}`));
      const archetypeKey = pickArchetype(pr, signals.archetypeBoost, targetPull);
      const spec = ARCHETYPES[archetypeKey] ?? ARCHETYPES.power_user;
      const isTarget = TARGET_ARCHETYPES.includes(archetypeKey) && pr.bool(0.6 + targetPull * 0.35);

      const technicalLevel = weightedDimension(
        pr,
        w.technicalSophistication,
        spec.utilityBias * 0.5 + (signals.technical ? 0.35 : 0.15),
      );
      const socialActivity = clamp(
        weightedDimension(pr, w.socialActivity, spec.socialActivity),
      );
      const purchasingPower = weightedDimension(pr, w.purchasingPower, isTarget ? 0.65 : 0.45);
      const productAffinity = weightedDimension(
        pr,
        w.productAffinity,
        isTarget ? 0.75 : 0.4,
      );
      const riskTolerance = weightedDimension(
        pr,
        w.riskTolerance,
        clamp(spec.noveltyBias * 0.8 + 0.1),
      );

      const skepticism = clamp(
        pr.gaussian(spec.skepticism, 0.12) +
          (1 - productAffinity) * 0.1 -
          technicalLevel * 0.05,
      );

      const influenceScore = clamp(
        pr.gaussian(spec.influence, 0.12) * 0.7 +
          socialActivity * 0.25 +
          (pr.bool(0.08) ? 0.25 : 0),
      );

      const interestPool = isTarget
        ? [...spec.topicAffinity, ...signals.interests, ...INTERESTS_WIDE.slice(0, 2)]
        : [...INTERESTS_WIDE, ...signals.interests.slice(0, 2)];
      const interests = dedupePick(pr, interestPool.length ? interestPool : INTERESTS_WIDE, pr.int(2, 4));

      const audienceFit = clamp(
        0.15 +
          (isTarget ? 0.25 : 0) +
          productAffinity * 0.25 +
          technicalLevel * (signals.technical ? 0.15 : 0.08) +
          riskTolerance * 0.1 +
          interestOverlap(interests, signals.interests) * 0.15 +
          purchasingPower * 0.05,
      );

      const contentAffinity = clamp(
        audienceFit * 0.6 + pr.gaussian(spec.engagement, 0.14) * 0.4,
      );

      const behaviorProfile = {
        noveltySeeking: clamp(pr.gaussian(spec.noveltyBias, 0.14)),
        loyalty: clamp(pr.gaussian(0.55, 0.18)),
        attentionSpan: clamp(pr.gaussian(0.5 + spec.utilityBias * 0.2, 0.16)),
      };

      const professionPool =
        ARCHETYPE_BY_PROFESSION[archetypeKey] ??
        (isTarget ? PROFESSIONS_CORE : PROFESSIONS_WIDE);
      const locationPool = pr.bool(w.location) ? LOCATIONS_CORE : LOCATIONS_WIDE;

      personas.push({
        id: `p-${i}`,
        name: `${pr.pick(FIRST_NAMES)} ${pr.pick(LAST_NAMES)}`,
        age: Math.round(clamp(pr.gaussian(isTarget ? 0.4 : 0.48, 0.16)) * 45 + 21),
        location: pr.pick(locationPool),
        profession: pr.pick(professionPool),
        interests,
        archetype: archetypeKey,
        behaviorProfile,
        technicalLevel,
        socialActivity,
        influenceScore,
        audienceFit,
        contentAffinity,
        skepticism,
        actionPropensities: resolveActionPropensities(pr, spec, socialActivity),
        networkConnections: [],
        isTarget,
        isSeed: false,
        currentState: isTarget ? "target" : "neutral",
        exposureCount: 0,
        engagementHistory: [],
      });
    }

    return personas;
  }
}

function dedupePick(rng: Rng, pool: string[], n: number): string[] {
  return rng.sample(Array.from(new Set(pool)), n);
}

function interestOverlap(a: string[], b: string[]): number {
  if (b.length === 0) return 0.4;
  const hits = a.filter((x) => b.some((y) => x.toLowerCase().includes(y.toLowerCase()))).length;
  return clamp(hits / Math.max(1, Math.min(a.length, b.length)));
}

export function populationBreakdown(personas: Persona[]) {
  const byArchetype = {} as Record<PersonaArchetypeKey, number>;
  for (const p of personas) byArchetype[p.archetype] = (byArchetype[p.archetype] ?? 0) + 1;
  return {
    byArchetype,
    target: personas.filter((p) => p.isTarget).length,
    outOfTarget: personas.filter((p) => !p.isTarget).length,
  };
}
