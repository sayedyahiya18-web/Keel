# Virality model — audit & redesign

This document (1) records the **pre-redesign formulas** and the systematic biases
they produced, and (2) specifies the **layered replacement**. The calibration
surface is `lib/simulation/estimation/calibration-constants.ts`; the validation
harness is `lib/simulation/estimation/calibration.ts` (`evaluateDataset()`).

---

## 1. Audit of the original engine

The original engine was a Monte-Carlo agent simulation over a **small synthetic
social graph** (default 100 personas, hard cap 900). Every reported "metric" was
computed **relative to that sample**, which is the root of the mislabelling.

### 1.1 Original formulas

| Metric | Formula | What it actually measured |
|---|---|---|
| `totalReachPct` | `reachedCount / populationSize` | fraction of the **simulated persona sample** exposed — not projected views |
| `shareRatePct` | `totalShares / totalInteractions` | shares ÷ **personas who reacted** — not shares ÷ views. ~38% because ~40% of reactors shared. |
| `engagementRatePct` | `engagedPersonas / populationSize` | fraction of the **sample** that ended in an engaged state — reported ~45%; nothing like per-view engagement |
| `virality` (coefficient) | `Σ newlyExposed(r+1) / Σ shares(r)` | new **sample** personas first-exposed per share; **hard-bounded by `avgOutDegree · outboundReach`** and collapses toward 0 as the finite network saturates |
| `seedAmplification` | `(reachedCount − seedCount) / seedCount` | saturation-bounded ratio of the finite sample (max `(pop − seeds)/seeds`) |
| `cascadeDepth` | `# rounds with ≥1 interaction` | a round counter, capped at `config.rounds` (default 4); a fast-saturating viral piece hits the "90% saturation" stop and reports **low** depth |
| Verdict | `broadReach ≥ 0.5 && virality ≥ 1 && outShare ≥ 0.35 → BROAD REACH` | the `virality ≥ 1` gate is nearly unreachable given the bound above; `outShare ≥ 0.35` fails for any tightly-targeted audience config → **systematic false negatives** |
| `confidence` | `0.5 + cascadeDepth·0.07 + \|broadReach − 0.5\|·0.4` | certainty about the **internal sim state**, rising with cascade depth and extreme reach — the wrong signals; a high-confidence misclassification is possible |

### 1.2 Systematic biases and their sources

| Bias | Magnitude | Source |
|---|---|---|
| **Comments over-predicted** | 15–22× | `decide()` comment weight `= ap.comment · score · (0.4 + emotion·0.5 + skepticism·0.35) · commentProbability · 3`. The `·3` scalar + archetype comment propensities (0.3–0.6) made comments comparable to likes. Comments were a **generic emotion function**, not controversy/discussion-gated. |
| **Saves over-predicted** | 2–3× | save weight `= ap.save · score · (0.35 + contentUtility)` — no gate on utility being genuinely high, no `saveProbability` scaling. Meme content got `utility ≈ gaussian(0.55)`. |
| **Likes under-predicted** | ~0.6× | `watch` competed heavily (`ap.watch` 0.5–0.85) and stole personas who, in reality, would have liked. Positive engagement was split too evenly across watch/like/save/comment. |
| **Shares not content-calibrated** | — | share weight used a single global `config.shareProbability` (0.18); no content-derived shareability. Two clips with a 3.6× real send-rate difference were treated identically. |
| **No recommendation layer** | structural | the entire model was a friend-graph cascade over ≤900 nodes. Nothing represented "the algorithm showed it to 5M non-followers because retention was high" — the dominant mechanism for a Reel at 1.7% send rate reaching 14.5M views. |
| **Small-network / persona-centric** | structural | `totalReachPct = reached / 900`; no mapping from cohort behaviour → distribution multiplier → projected views. |
| **Target too binary** | structural | `isTarget` boolean; cross-community spread only via 3 random cross-cluster edges. No modelled adjacent-audience discovery. |

### 1.3 Ground-truth validation cases

Two real Instagram Reels, both >13M views, both previously classified WEAK
SIGNAL / NICHE HIT. Normalised rates per 10k views:

| | Likes | Comments | Sends | Reposts | Saves |
|---|---|---|---|---|---|
| Case 1 (13.15M) | 602 | 3.47 | 614 | 44.2 | 52.5 |
| Case 2 (14.54M) | 756.5 | 2.35 | 170.6 | 27.2 | 44.4 |

Both are massively viral. Case 1 does it on high like rate **and** high send
rate; Case 2 does it on an **exceptional like rate + retention + the
recommendation engine**, at only 1.7% send rate. The model must reproduce both
without special-casing.

---

## 2. Redesigned architecture

The persona Monte-Carlo is **kept** — it is the behavioural sample and drives the
graph, the event stream and persona inspection. A **7-layer estimation stack**
now sits on top of it and produces the platform-level numbers.
`lib/simulation/estimation/`:

### Layer 1 — Content analysis · `content-signals.ts`
Derives 18 behavioural signals (0..1) from the base `ContentProfile`:
`hookStrength, novelty, visualClarity, humor, emotionalIntensity, surprise,
relatability, replayability, utility, controversy, socialCurrency,
**shareability**, **commentability**, **saveability**, absurdity,
identitySignaling, visualImmediacy, **broadAppeal**`. `shareability` and
`broadAppeal` are composites. Any signal can be pinned via
`SimulationConfig.contentSignalOverrides` (the calibration path) or by an LLM
analyzer.

### Layer 2 — Audience matching · `audience-model.ts`
Four concentric tiers (primary → adjacent → general-entertainment →
recommendation-driven). Each tier has a reachable size and an **affinity** that
decays outward; broad-appeal content decays slowly. Cross-tier transition
probability is carried by `shareability + relatability + surprise + humor` and
suppressed by audience nicheness. `effectiveAffinity` blends primary-tier
affinity (niche content) with the broad blend (content that escapes).

### Layer 3 — Initial response · `response-model.ts`
`P(action | exposure)` for like / comment / save / send / repost / follow:

```
rate = clamp( base · affinity^k · (1 + Σ elasticity_i · signal_i) · attentionGate , 0 , ceiling )
```

Bases are per-view, anchored to public Reels benchmarks. Key calibration choices
(all in `calibration-constants.ts`):

- `comment.base` is ~90× smaller than `like.base` and lifts **only** on
  `commentability` (×8) and `controversy` (×7).
- `save` lifts only on `saveability` (×7.5) and `utility` (×5).
- `like` is the dominant low-friction action; `attentionGate` (from watch-through
  + hook strength) crushes every action for content nobody watches.
- `send` is **dominated** by `shareability` (×12); secondary terms are small, so
  two equally-viral clips can differ 3–4× on send rate.

`per10kFromRates()` converts these to the per-10k-views prediction.

### Layer 5 — Platform amplification · `recommendation-model.ts`
> A behavioural approximation, **not** Instagram's real ranker.

`recommendationScore ∈ [0,1] = logistic(Σ wᵢ · (signalᵢ − baselineᵢ) − bias)` over
retention, engagement velocity (ranker-weighted: comment ×22, repost ×16, send
×14, save ×9, like ×1), share velocity, satisfaction, breadth, novelty.

`algorithmicMultiplier = 1 + (maxMult − 1) · score^γ` with `maxMult ≈ 2200`,
`γ ≈ 3.6` — a deliberately heavy tail: mediocre content gets ~5–20×, strong
content ~100–300×, exceptional ~1000–1500×.

### Layers 2/4/6/7 — Diffusion · `diffusion-model.ts`
Discrete **Bass diffusion**:
`Δadopters(t) = [p + q·F(t−1)] · (M − adopters(t−1))`

- `p` (innovation) = **algorithmic push**, `= pBase · recScore²`
- `q` (imitation) = **friend sharing**, from `send·recipientsPerSend + repost·…`
- `M` (market potential) = **addressable audience** = `min + (max−min)·broadAppeal^2.4`,
  8–3200× the cohort
- `p` and `q` **decay** 10%/period (staleness); Bass provides saturation.

### Layer 7 — Projection & classification · `virality-projection.ts`
240-trial Monte-Carlo (log-normal noise on p, q, M) → `ReachEstimate`
(`p10 / median / expected / p90` projected views), a **probability distribution**
over `{weak, niche, breakout, viral}`, `breakoutProbability`, `viralProbability`,
cross-audience penetration, cascade generations, saturation period.

Class thresholds (projected views): weak < 25k · niche < 600k · breakout < 6M ·
viral ≥ 6M · "FAILED TO SPREAD" if median < 10k and P(weak) > 0.7.

**Calibrated confidence** = `distributionConcentration · ciPenalty ·
HISTORICAL_CALIBRATION_FACTOR`, capped at **0.85**. A peaked class distribution
and a narrow CI raise it; the historical factor (0.8) reflects the tiny
validation set. The class distribution and the p10–p90 interval carry the real
uncertainty — the point estimate never claims certainty.

---

## 3. Calibration & validation

`evaluateDataset()` runs the model against `GROUND_TRUTH` (2 real Reels +
3 synthetic anchors — clearly labelled; **the Reels are never fitted**) and
reports MAE / MAPE / RMSE per per-10k metric, classification
precision / recall / F1 / confusion matrix, and the false-negative rate for
content that actually exceeded 1M and 10M views.

Current result:

| | Case 1 | Case 2 | Niche anchor | Failed anchor | Breakout anchor |
|---|---|---|---|---|---|
| actual class | viral | viral | niche | weak | breakout |
| **predicted** | **viral** | **viral** | **niche** | **weak** | **breakout** |
| actual views | 13.2M | 14.5M | 45k | 900 | 2.4M |
| predicted (median) | ~16M | ~11M | ~30k | ~10k | ~4M |

- **class accuracy 1.0**, precision/recall 1.0 on all four classes
- **false-negative rate: 0** for >1M and for >10M
- per-10k MAPE: likes 0.12 · comments 0.35 · saves 0.51 · sends ~2 · reposts ~1.2
  (the comment 15–22× and save 2–3× biases are eliminated; sends are now
  content-dependent — Case 1 predicted > Case 2, matching reality)

The two Reels classify **viral because the mechanics support it**: strong
retention + broad appeal give the recommendation layer a high score → large
`p` and `M` in the Bass model → the diffusion carries the reach even at Case 2's
modest send rate. There is no `if (case === …)` anywhere.

### To recalibrate against your own data
1. Add measured cases to `GROUND_TRUTH` in `calibration.ts` (set `kind` to
   `"validation"`, fill `per10k`, `views`, `actualClass`, and the content
   `signals` an analyst would assign).
2. Run `evaluateDataset()` and read the per-metric errors.
3. Adjust **only** `calibration-constants.ts` — base rates, elasticities,
   recommendation weights/bias/tail, Bass coefficients, class thresholds.
4. Re-run. Do not tune to make a specific video return "viral".

---

## 4. Metric terminology (the rename)

| UI label (new) | Field | Meaning |
|---|---|---|
| Projected views (median, p10–p90) | `projection.projectedViews` | platform reach estimate |
| Predicted likes/comments/sends/saves/reposts per 10k | `projection.per10k` | Layer-3 output |
| Recommendation score / algorithmic multiplier | `projection.recommendation` | Layer 5 |
| Breakout / viral probability | `projection.breakoutProbability` … | Layer 7 |
| Outcome distribution | `verdict.classDistribution` | probabilistic classification |
| Sample reach | `metrics.totalReachPct` | fraction of the **persona sample** exposed |
| Simulation action rate | `metrics.sampleActionRatePct` | personas that acted ÷ sample — **not** per-view engagement |
| Sample share of reactors | `metrics.sampleShareOfReactorsPct` | shares ÷ personas who reacted |
| Secondary exposures / share (sample) | `metrics.secondaryExposuresPerShare` | the old "virality coefficient", explicitly sample-scoped |

Deprecated (kept for back-compat): `shareRatePct`, `engagementRatePct`,
`virality`.
