export type RuneKind = "signed_vector" | "invariant";

export type RunePolarity = 1 | 0 | -1;

export type RuneSpec = {
  id: number;
  glyph: string;
  name: string;
  kind: RuneKind;
  domain: string;
};

export type ActiveRuneState = RuneSpec & {
  polarity: RunePolarity;
  weight: number;
  faultInjected: boolean;
};

/**
 * Complete 32-rune finite basis for Lumen-Hoshi-CUC-32:
 * - IDs 0..18 (19 runes): signed_vector runes (c_k in [-1, +1]; -1 = Merkstave fault)
 * - IDs 19..31 (13 runes): invariant runes (c_k in [0, +1]; non-invertible locks)
 */
export const CUC_32_BASIS: ReadonlyArray<RuneSpec> = [
  // 19 Signed Vector Runes
  { id: 0, glyph: "ᚠ", name: "Fehu", kind: "signed_vector", domain: "Metabolic flux & ATP currency" },
  { id: 1, glyph: "ᚢ", name: "Uruz", kind: "signed_vector", domain: "Membrane electromotive drive" },
  { id: 2, glyph: "ᚦ", name: "Thurisaz", kind: "signed_vector", domain: "Voltage-gated threshold barrier" },
  { id: 3, glyph: "ᚨ", name: "Ansuz", kind: "signed_vector", domain: "Bioelectric signaling & Hu utterance" },
  { id: 4, glyph: "ᚱ", name: "Raidho", kind: "signed_vector", domain: "Circadian phase trajectory" },
  { id: 5, glyph: "ᚲ", name: "Kenaz", kind: "signed_vector", domain: "Ion-channel conductance clarity" },
  { id: 6, glyph: "ᚹ", name: "Wunjo", kind: "signed_vector", domain: "Cross-layer V-M harmonic resonance" },
  { id: 7, glyph: "ᚾ", name: "Nauthiz", kind: "signed_vector", domain: "Constraint tension & thermodynamic cost" },
  { id: 8, glyph: "ᛈ", name: "Perthro", kind: "signed_vector", domain: "Stochastic resonance noise channel" },
  { id: 9, glyph: "ᛉ", name: "Algiz", kind: "signed_vector", domain: "Boundary defense & quarantine shield" },
  { id: 10, glyph: "ᛏ", name: "Tiwaz", kind: "signed_vector", domain: "Anatomical polarity alignment" },
  { id: 11, glyph: "ᛒ", name: "Berkano", kind: "signed_vector", domain: "Morphogenetic regeneration & growth" },
  { id: 12, glyph: "ᛖ", name: "Ehwaz", kind: "signed_vector", domain: "Gap-junction peer coupling" },
  { id: 13, glyph: "ᛗ", name: "Mannaz", kind: "signed_vector", domain: "Self-audit & Sia diagnostic sensing" },
  { id: 14, glyph: "ᛚ", name: "Laguz", kind: "signed_vector", domain: "Diffusive electrotonic flow" },
  { id: 15, glyph: "ᛟ", name: "Othala", kind: "signed_vector", domain: "Chromatin epigenetic memory" },
  { id: 16, glyph: "ᚪ", name: "Ac", kind: "signed_vector", domain: "Structural scaffold anchoring" },
  { id: 17, glyph: "ᚬ", name: "Energa", kind: "signed_vector", domain: "Mitochondrial free-energy margin" },
  { id: 18, glyph: "ᛠ", name: "Ear", kind: "signed_vector", domain: "Entropic dissipation aperture" },

  // 13 Invariant Lock Runes (non-invertible: polarity in {0, +1})
  { id: 19, glyph: "ᚷ", name: "Gebo", kind: "invariant", domain: "Bidirectional V-M reciprocity lock" },
  { id: 20, glyph: "ᚺ", name: "Hagalaz", kind: "invariant", domain: "Disruptive shock & lesion boundary" },
  { id: 21, glyph: "ᛁ", name: "Isa", kind: "invariant", domain: "Cryogenic stasis & quarantine clamp" },
  { id: 22, glyph: "ᛃ", name: "Jera", kind: "invariant", domain: "24h circadian periodicity invariant" },
  { id: 23, glyph: "ᛇ", name: "Eihwaz", kind: "invariant", domain: "Bistable double-well axis" },
  { id: 24, glyph: "ᛊ", name: "Sowilo", kind: "invariant", domain: "Ma'at solar carrier phase lock" },
  { id: 25, glyph: "ᛜ", name: "Ingwaz", kind: "invariant", domain: "Compartment internal coherence" },
  { id: 26, glyph: "ᛞ", name: "Dagaz", kind: "invariant", domain: "Bifurcation saddle-node threshold" },
  { id: 27, glyph: "ᛯ", name: "Harmonia", kind: "invariant", domain: "Harmonic lock gate (H >= 0.850)" },
  { id: 28, glyph: "ᛡ", name: "Nexus", kind: "invariant", domain: "QECC witness consensus (R >= 0.500)" },
  { id: 29, glyph: "ᛰ", name: "Tenebris", kind: "invariant", domain: "Drift & Bekenstein horizon gate" },
  { id: 30, glyph: "ᛪ", name: "Sigillum", kind: "invariant", domain: "Web Crypto SHA-256 provenance seal" },
  { id: 31, glyph: "᛫", name: "Speculum", kind: "invariant", domain: "Fiedler eigenmode reflection" },
];

export type RuneEvaluationInput = {
  drift: number;
  driftGate: number;
  lambda2: number;
  lambda2Crit: number;
  atpMargin: number;
  cvm: number;
  recoverability: number;
  tauRec: number;
  horizonRatio: number;
  holoCoherence: number;
  srEfficiency: number;
  custodyQuarantined: boolean;
  capsuleSealed: boolean;
  peerConnected: boolean;
  injectedFaults: ReadonlySet<number>;
};

export type RuneEvaluationResult = {
  runes: Array<ActiveRuneState>;
  vector: Float64Array;
  merkstaveFaults: Array<ActiveRuneState>;
  merkstavePenalty: number;
  invariantLockOk: boolean;
};

/**
 * Bounded composition operator (r_a (+) r_b = Pi_K(r_a + r_b)) over [-1, +1]^32,
 * clamping signed_vector runes to [-1, +1] and invariant runes to [0, +1].
 */
export function composeRuneVectors(a: Float64Array, b: Float64Array): Float64Array {
  const out = new Float64Array(32);
  for (let i = 0; i < 32; i++) {
    const spec = CUC_32_BASIS[i];
    const sum = (a[i] ?? 0) + (b[i] ?? 0);
    const lo = spec.kind === "invariant" ? 0 : -1;
    out[i] = sum < lo ? lo : sum > 1 ? 1 : sum;
  }
  return out;
}

export function evaluateRuneBasis(input: RuneEvaluationInput): RuneEvaluationResult {
  const vector = new Float64Array(32);
  const runes = new Array<ActiveRuneState>(32);
  const merkstaveFaults = new Array<ActiveRuneState>();

  const driftOk = input.drift <= input.driftGate && input.horizonRatio <= 1.0;
  const couplingOk = input.lambda2 >= input.lambda2Crit;
  const atpOk = input.atpMargin >= 0;
  const harmoniaOk = (input.cvm + 1) * 0.5 >= 0.85;
  const nexusOk = input.recoverability >= input.tauRec;
  const srOk = input.srEfficiency >= 0.45;

  for (let i = 0; i < 32; i++) {
    const spec = CUC_32_BASIS[i];
    const faultInjected = spec.kind === "signed_vector" && input.injectedFaults.has(spec.id);

    let polarity: RunePolarity = 1;
    let weight = 0.85;

    if (spec.kind === "signed_vector") {
      let healthy = true;
      switch (spec.id) {
        case 0: // Fehu
        case 17: // Energa
          healthy = atpOk;
          weight = Math.max(0.2, Math.min(1, 0.75 + input.atpMargin));
          break;
        case 1: // Uruz
        case 5: // Kenaz
        case 12: // Ehwaz
        case 14: // Laguz
          healthy = couplingOk;
          weight = Math.max(0.2, Math.min(1, input.lambda2 / Math.max(0.02, input.lambda2Crit * 2)));
          break;
        case 2: // Thurisaz
        case 7: // Nauthiz
        case 18: // Ear
          healthy = input.horizonRatio <= 1.0;
          weight = Math.max(0.15, Math.min(1, 1 - input.horizonRatio * 0.5));
          break;
        case 3: // Ansuz
        case 10: // Tiwaz
        case 11: // Berkano
        case 16: // Ac
          healthy = driftOk;
          weight = Math.max(0.15, Math.min(1, 1 - input.drift / Math.max(0.05, input.driftGate * 2)));
          break;
        case 4: // Raidho
        case 8: // Perthro
          healthy = srOk;
          weight = Math.max(0.2, Math.min(1, input.srEfficiency));
          break;
        case 6: // Wunjo
        case 15: // Othala
          healthy = harmoniaOk;
          weight = Math.max(0.15, Math.min(1, (input.cvm + 1) * 0.5));
          break;
        case 9: // Algiz
          healthy = !input.custodyQuarantined;
          weight = input.custodyQuarantined ? 1.0 : 0.9;
          break;
        case 13: // Mannaz
          healthy = input.holoCoherence >= 0.5;
          weight = Math.max(0.2, Math.min(1, input.holoCoherence));
          break;
      }

      if (faultInjected) {
        polarity = -1;
        weight = 1.0;
      } else {
        polarity = healthy ? 1 : -1;
      }
      vector[i] = polarity * weight;
    } else {
      // Invariant lock runes: strictly non-invertible (0 = unlocked/tripped, +1 = locked)
      let locked = true;
      switch (spec.id) {
        case 19: // Gebo
        case 27: // Harmonia
          locked = harmoniaOk;
          break;
        case 20: // Hagalaz
        case 21: // Isa
          locked = !input.custodyQuarantined;
          break;
        case 22: // Jera
        case 24: // Sowilo
          locked = srOk;
          break;
        case 23: // Eihwaz
        case 26: // Dagaz
          locked = atpOk && couplingOk;
          break;
        case 25: // Ingwaz
        case 31: // Speculum
          locked = input.holoCoherence >= 0.5;
          break;
        case 28: // Nexus
          locked = nexusOk;
          break;
        case 29: // Tenebris
          locked = driftOk;
          break;
        case 30: // Sigillum
          locked = input.capsuleSealed;
          break;
      }
      polarity = locked ? 1 : 0;
      weight = locked ? 1.0 : 0.0;
      vector[i] = weight;
    }

    const state: ActiveRuneState = {
      ...spec,
      polarity,
      weight,
      faultInjected,
    };
    runes[i] = state;
    if (polarity === -1) {
      merkstaveFaults.push(state);
    }
  }

  // Automatic Merkstave fault penalty (-ᚨ, -ᛉ, -ᚪ, -ᚬ carry extra quarantine weight)
  const criticalFaultIds = new Set([3, 9, 16, 17]);
  let rawPenalty = 0;
  for (const f of merkstaveFaults) {
    rawPenalty += criticalFaultIds.has(f.id) ? 0.12 : 0.04;
  }
  const merkstavePenalty = Math.min(0.65, rawPenalty);

  const invariantLockOk =
    runes[27].polarity === 1 && // Harmonia
    runes[28].polarity === 1 && // Nexus
    runes[29].polarity === 1; // Tenebris

  return {
    runes,
    vector,
    merkstaveFaults,
    merkstavePenalty,
    invariantLockOk,
  };
}
