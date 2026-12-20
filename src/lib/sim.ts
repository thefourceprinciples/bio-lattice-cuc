import {
  evaluateRuneBasis,
  type ActiveRuneState,
} from "./runes";

export type ScenarioId = "sheet" | "wound" | "domains" | "memory" | "atp_collapse";

export type CustodyState =
  | "Q0_HYPOTHESIS"
  | "Q1_PARSED"
  | "Q2_WITNESSED"
  | "Q3_CONSENSUS"
  | "Q4_AUDITED"
  | "Q5_SEALED"
  | "Q_QUARANTINE";

export type HekaPreset =
  | "NONE"
  | "MAAT_SUSTAIN_PUMP"
  | "REN_RESONANT_LOCK"
  | "KNOT_SEVER_QUARANTINE";

export type HekaStage = "IDLE" | "SIA_SENSING" | "HU_COMMAND" | "HEKA_ACTUATION";

export type PeerSeamSide = "left" | "right";

export type LatticeParams = {
  alpha: number;
  beta: number;
  mu: number;
  nu: number;
  gamma: number;
  kappa: number;
  tauV: number;
  tauM: number;
  h0: number;
  gMax: number;
  deltaVc: number;
  gateK: number;
  amp: number;
  omega: number;
  noiseV: number;
  noiseM: number;
  driftGate: number;
  tauRec: number;
  autoQuarantineClamp: boolean;
  peerQuarantineSync: boolean;
};

export const DEFAULT_PARAMS: LatticeParams = {
  alpha: 1.0,
  beta: 1.0,
  mu: 0.8,
  nu: 0.8,
  gamma: 0.45,
  kappa: 0.45,
  tauV: 1.0,
  tauM: 22.0,
  h0: -0.22,
  gMax: 0.42,
  deltaVc: 0.6,
  gateK: 12.5,
  amp: 0.36,
  omega: 0.52,
  noiseV: 0.14,
  noiseM: 0.03,
  driftGate: 0.15,
  tauRec: 0.5,
  autoQuarantineClamp: false,
  peerQuarantineSync: true,
};

export const COLS = 18;
export const ROWS = 12;
export const N = COLS * ROWS;
export const FIXED_DT = 1 / 60;

export type Telemetry = {
  t: number;
  frame: number;
  drift: number;
  lambda2: number;
  lambda2Crit: number;
  hCrit: number;
  atpMargin: number;
  invariantLockOk: boolean;
  cvm: number;
  holoCoherence: number;
  recoverability: number;
  signedRecoverability: number;
  horizonRatio: number;
  barrierPlus: number;
  dNoise: number;
  dOpt: number;
  tauEsc: number;
  srEfficiency: number;
  mError: number;
  mPeakError: number;
  tHalfLife: number | null;
  restorationProgress: number;
  atpPowerNow: number;
  atpEnergySpent: number;
  coherenceScore: number;
  openFrac: number;
  sealed: number;
  meanV: number;
  meanM: number;
  phase: number;
  custody: CustodyState;
  capsuleHash: string | null;
  tripped: boolean;
  reason: string;
  activeRunes: Array<ActiveRuneState>;
  merkstaveCount: number;
  merkstavePenalty: number;
  activePreset: HekaPreset;
  presetRemaining: number;
  hekaStage: HekaStage;
  quarantinedCount: number;
  peerConnected: boolean;
};

type RNG = () => number;

function mulberry32(seed: number): RNG {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function gauss(rng: RNG): number {
  const u = Math.max(1e-9, rng());
  const v = rng();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

function idx(x: number, y: number): number {
  return y * COLS + x;
}

function canonicalizeValue(value: unknown): unknown {
  if (value === null || typeof value !== "object") {
    if (typeof value === "number" && !Number.isFinite(value)) {
      throw new Error("Non-finite numeric value cannot be sealed in sigillum");
    }
    return value;
  }
  if (Array.isArray(value)) {
    return value.map(canonicalizeValue);
  }
  const record = value as Record<string, unknown>;
  const sorted: Record<string, unknown> = {};
  for (const key of Object.keys(record).sort()) {
    sorted[key] = canonicalizeValue(record[key]);
  }
  return sorted;
}

export async function computeSigillumSha256(
  payload: Record<string, unknown>,
): Promise<string> {
  const canonical = JSON.stringify(canonicalizeValue(payload));
  const bytes = new TextEncoder().encode(canonical);
  const hashBuffer = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(hashBuffer))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export class LatticeSim {
  readonly V = new Float64Array(N);
  readonly M = new Float64Array(N);
  readonly target = new Float64Array(N);
  readonly quarantined = new Uint8Array(N);
  readonly eigenAddress = new Float64Array(N);
  readonly injectedRuneFaults = new Set<number>();

  params: LatticeParams;
  t = 0;
  scenario: ScenarioId = "wound";
  custody: CustodyState = "Q0_HYPOTHESIS";
  capsuleHash: string | null = null;
  activePreset: HekaPreset = "NONE";
  presetRemaining = 0;

  private lesionStartTime = 0;
  private mPeakError = 0;
  private tHalfLife: number | null = null;
  private atpEnergySpent = 0;
  private atpPowerNow = 0;

  private peerEdgeV: Array<number> | null = null;
  private peerSide: PeerSeamSide = "right";
  private peerQuarantined = false;
  private presetDuration = 0;
  private sealingInFlight = false;
  private rng: RNG = mulberry32(1);
  private lambda2 = 0.08;
  private frame = 0;
  private lastSampledFrame = -1;
  private stepAccumulator = 0;
  private coherentStreak = 0;

  constructor(params: LatticeParams = DEFAULT_PARAMS) {
    this.params = { ...params };
    for (let y = 0; y < ROWS; y++) {
      for (let x = 0; x < COLS; x++) {
        this.eigenAddress[idx(x, y)] =
          Math.cos((Math.PI * (x + 0.5)) / COLS) *
          Math.cos((Math.PI * (y + 0.5)) / ROWS);
      }
    }
    this.load("wound");
  }
  private measureChromatinError(): number {
    let err = 0;
    for (let i = 0; i < N; i++) {
      err += Math.abs(this.M[i] - this.target[i]);
    }
    return err / N;
  }

  private resetRestorationClock(): void {
    this.lesionStartTime = this.t;
    this.mPeakError = this.measureChromatinError();
    this.tHalfLife = null;
  }

  load(id: ScenarioId, seed = 7): void {
    this.scenario = id;
    this.rng = mulberry32(seed);
    this.t = 0;
    this.frame = 0;
    this.lastSampledFrame = -1;
    this.stepAccumulator = 0;
    this.coherentStreak = 0;
    this.custody = "Q0_HYPOTHESIS";
    this.capsuleHash = null;
    this.sealingInFlight = false;
    this.activePreset = "NONE";
    this.presetRemaining = 0;
    this.presetDuration = 0;
    this.quarantined.fill(0);
    this.atpEnergySpent = 0;
    this.atpPowerNow = 0;

    if (id === "atp_collapse") {
      this.params = { ...this.params, h0: -0.05, amp: 0.04 };
    } else if (this.params.h0 > -0.1) {
      this.params = { ...this.params, h0: DEFAULT_PARAMS.h0, amp: DEFAULT_PARAMS.amp };
    }

    const rng = this.rng;
    for (let y = 0; y < ROWS; y++) {
      for (let x = 0; x < COLS; x++) {
        const i = idx(x, y);
        const star = id === "domains" ? (x < COLS * 0.5 ? -0.95 : 0.95) : -0.95;
        this.target[i] = star;
        const j = gauss(rng) * 0.04;
        this.V[i] = star + j;
        this.M[i] = star + j * 0.35;
      }
    }

    if (id === "wound") {
      this.lesionDisk(COLS / 2 - 0.5, ROWS / 2 - 0.5, 3.2, 0.92, 0.85);
    }
    if (id === "memory") {
      this.lesionDisk(5.0, 4.0, 2.5, 0.65, 0.92);
    }
    this.resetRestorationClock();
    this.lambda2 = this.measureLambda();
  }

  toggleRuneFault(runeId: number): void {
    if (runeId < 0 || runeId >= 19) return;
    if (this.injectedRuneFaults.has(runeId)) {
      this.injectedRuneFaults.delete(runeId);
    } else {
      this.injectedRuneFaults.add(runeId);
    }
  }

  clearInjectedRuneFaults(): void {
    this.injectedRuneFaults.clear();
  }

  setPeerBoundary(
    edgeV: Array<number> | null,
    side: PeerSeamSide = "right",
    peerQuarantined = false,
  ): void {
    if (!edgeV || edgeV.length !== ROWS) {
      this.peerEdgeV = null;
      this.peerQuarantined = false;
      return;
    }
    this.peerEdgeV = edgeV;
    this.peerSide = side;
    this.peerQuarantined = peerQuarantined;
  }

  getLeftEdgeV(): Array<number> {
    const out = new Array<number>(ROWS);
    for (let y = 0; y < ROWS; y++) {
      out[y] = this.V[idx(0, y)];
    }
    return out;
  }

  getRightEdgeV(): Array<number> {
    const out = new Array<number>(ROWS);
    for (let y = 0; y < ROWS; y++) {
      out[y] = this.V[idx(COLS - 1, y)];
    }
    return out;
  }

  triggerHekaPreset(preset: Exclude<HekaPreset, "NONE">, durationSec = 4.5): void {
    this.activePreset = preset;
    this.presetDuration = durationSec;
    this.presetRemaining = durationSec;

    if (preset === "KNOT_SEVER_QUARANTINE") {
      this.applyKnotSevering();
    } else if (preset === "MAAT_SUSTAIN_PUMP") {
      for (let i = 0; i < N; i++) {
        if (this.quarantined[i] && Math.abs(this.V[i] - this.target[i]) < 0.45) {
          this.quarantined[i] = 0;
        }
      }
    }
  }

  private applyKnotSevering(): void {
    for (let i = 0; i < N; i++) {
      const ev = (this.V[i] - this.target[i]) * 0.5;
      const em = (this.M[i] - this.target[i]) * 0.5;
      const cellDrift = 0.65 * ev * ev + 0.35 * em * em;
      if (
        cellDrift > this.params.driftGate * 1.35 ||
        Math.sign(this.V[i]) !== Math.sign(this.target[i])
      ) {
        this.quarantined[i] = 1;
      }
    }
  }

  private resolveHekaStage(): HekaStage {
    if (this.activePreset === "NONE" || this.presetDuration <= 0) return "IDLE";
    const ratio = 1 - this.presetRemaining / this.presetDuration;
    if (ratio < 0.2) return "SIA_SENSING";
    if (ratio < 0.45) return "HU_COMMAND";
    return "HEKA_ACTUATION";
  }

  lesionDisk(cx: number, cy: number, radius: number, v = 0.95, m = 0.85): void {
    const r2 = radius * radius;
    for (let y = 0; y < ROWS; y++) {
      for (let x = 0; x < COLS; x++) {
        const dx = x - cx;
        const dy = y - cy;
        if (dx * dx + dy * dy <= r2) {
          const i = idx(x, y);
          this.V[i] = v;
          this.M[i] = m;
        }
      }
    }
    this.resetRestorationClock();
  }

  paintTarget(x: number, y: number, value: number, radius = 1.25): void {
    const r2 = radius * radius;
    for (let yy = 0; yy < ROWS; yy++) {
      for (let xx = 0; xx < COLS; xx++) {
        const dx = xx - x;
        const dy = yy - y;
        if (dx * dx + dy * dy <= r2) {
          this.target[idx(xx, yy)] = value;
        }
      }
    }
    this.resetRestorationClock();
  }

  computeBifurcations(): {
    hCrit: number;
    lambda2Crit: number;
    atpMargin: number;
    barrierPlus: number;
    dNoise: number;
    dOpt: number;
    tauEsc: number;
    srEfficiency: number;
  } {
    const p = this.params;
    const absAm = Math.max(0.1, Math.abs(p.mu - 3 * p.nu * 1.0));
    const alphaEff = Math.max(0.01, p.alpha + (p.gamma * p.kappa) / absAm);
    const hCrit =
      -(2 / (3 * Math.sqrt(3 * Math.max(0.05, p.beta)))) * Math.pow(alphaEff, 1.5);

    let meanV = 0;
    for (let i = 0; i < N; i++) meanV += this.V[i];
    meanV /= N;
    const aV = p.alpha - 3 * p.beta * (meanV * meanV);
    const lambda2Crit = Math.max(0.005, aV + (p.gamma * p.kappa) / absAm);
    const atpMargin = Math.abs(p.h0) - Math.abs(hCrit);

    const vStar = Math.sqrt(alphaEff / Math.max(0.05, p.beta));
    const wellDepth = (alphaEff * alphaEff) / (4 * Math.max(0.05, p.beta));
    const hPeak = Math.abs(p.h0) + p.amp;
    const barrierPlus = Math.max(0.012, wellDepth - 0.65 * hPeak * vStar);

    const dNoise = Math.max(1e-5, (p.noiseV * p.noiseV) / (2 * Math.max(0.1, p.tauV)));
    const tau0 = Math.max(0.15, p.tauV / (Math.SQRT2 * alphaEff));
    const halfPeriod = Math.PI / Math.max(0.05, p.omega);
    const logFactor = Math.max(0.35, Math.log(Math.max(1.42, halfPeriod / tau0)));
    const dOpt = barrierPlus / logFactor;

    const exponent = Math.min(18, barrierPlus / dNoise);
    const tauEsc = tau0 * Math.exp(exponent);

    const logRatio = Math.log(dNoise / Math.max(1e-4, dOpt));
    const srEfficiency = Math.exp(-0.5 * (logRatio / 0.85) * (logRatio / 0.85));

    return {
      hCrit,
      lambda2Crit,
      atpMargin,
      barrierPlus,
      dNoise,
      dOpt,
      tauEsc,
      srEfficiency,
    };
  }

    private computeSelectedCutCoherence(): number {
    const p = this.params;
    const gNorm = Math.max(0.001, p.gMax);
    let minCutRatio = 1.0;

    for (let x = 2; x < COLS - 3; x++) {
      let disruptedWeight = 0;
      for (let y = 0; y < ROWS; y++) {
        const i = idx(x, y);
        const j = idx(x + 1, y);
        if (Math.sign(this.target[i]) !== Math.sign(this.target[j])) continue;
        const gActual = this.conductance(i, j) / gNorm;
        disruptedWeight += Math.max(0, 1 - gActual);
      }
      const ratio = disruptedWeight / ROWS;
      if (ratio < minCutRatio) minCutRatio = ratio;
    }

    for (let y = 2; y < ROWS - 3; y++) {
      let disruptedWeight = 0;
      for (let x = 0; x < COLS; x++) {
        const i = idx(x, y);
        const j = idx(x, y + 1);
        if (Math.sign(this.target[i]) !== Math.sign(this.target[j])) continue;
        const gActual = this.conductance(i, j) / gNorm;
        disruptedWeight += Math.max(0, 1 - gActual);
      }
      const ratio = disruptedWeight / COLS;
      if (ratio < minCutRatio) minCutRatio = ratio;
    }

    return clamp(1 - minCutRatio, 0, 1);
  }

  advance(elapsedSec: number): number {
    const safeElapsed = Math.max(0, Math.min(0.25, Number.isFinite(elapsedSec) ? elapsedSec : 0));
    this.stepAccumulator += safeElapsed;
    let stepsTaken = 0;
    while (this.stepAccumulator >= FIXED_DT && stepsTaken < 16) {
      this.step(FIXED_DT);
      this.stepAccumulator -= FIXED_DT;
      stepsTaken++;
    }
    return stepsTaken;
  }

  step(dt: number = FIXED_DT): void {
    const safeDt = Number.isFinite(dt) && dt > 0 ? Math.min(0.05, dt) : FIXED_DT;
    const p = this.params;
    const { V, M, target, quarantined } = this;
    const nextV = new Float64Array(N);
    const nextM = new Float64Array(N);
    const phase = p.omega * this.t;
    const hCircadian = p.h0 + p.amp * Math.cos(phase);
    const sqDt = Math.sqrt(safeDt);

    if (this.presetRemaining > 0) {
      this.presetRemaining = Math.max(0, this.presetRemaining - safeDt);
      if (this.presetRemaining === 0) {
        this.activePreset = "NONE";
      }
    }

    if (this.activePreset === "KNOT_SEVER_QUARANTINE") {
      this.applyKnotSevering();
    }

    const quarantineBoost =
      p.autoQuarantineClamp && this.custody === "Q_QUARANTINE" ? 0.35 : 0.0;
    const maatBoost = this.activePreset === "MAAT_SUSTAIN_PUMP" ? 0.28 : 0.0;
    const couplingScale = this.activePreset === "MAAT_SUSTAIN_PUMP" ? 1.3 : 1.0;

    const peerActive =
      this.peerEdgeV !== null && !(p.peerQuarantineSync && this.peerQuarantined);

    let stepPumpWork = 0;

    for (let y = 0; y < ROWS; y++) {
      for (let x = 0; x < COLS; x++) {
        const i = idx(x, y);
        let couple = 0;
        const xi = x > 0 ? idx(x - 1, y) : -1;
        const xo = x + 1 < COLS ? idx(x + 1, y) : -1;
        const yi = y > 0 ? idx(x, y - 1) : -1;
        const yo = y + 1 < ROWS ? idx(x, y + 1) : -1;

        for (const j of [xi, xo, yi, yo]) {
          if (j < 0 || quarantined[i] || quarantined[j]) continue;
          const g = gap(V[i], V[j], p) * couplingScale;
          couple += g * (V[j] - V[i]);
        }

        if (peerActive && this.peerEdgeV && !quarantined[i]) {
          const onSeam =
            (this.peerSide === "right" && x === COLS - 1) ||
            (this.peerSide === "left" && x === 0);
          if (onSeam) {
            const peerV = this.peerEdgeV[y];
            const gPeer = gap(V[i], peerV, p) * couplingScale;
            couple += gPeer * (peerV - V[i]);
          }
        }

        let uHeka = 0;
        if (this.activePreset === "REN_RESONANT_LOCK" && !quarantined[i]) {
          const eigenHarmonic =
            0.35 *
            Math.abs(this.eigenAddress[i]) *
            Math.cos(phase + this.eigenAddress[i] * Math.PI);
          const attractorPull = 0.65 * (target[i] - V[i]);
          uHeka = eigenHarmonic + attractorPull;
        } else if (this.activePreset === "MAAT_SUSTAIN_PUMP" && !quarantined[i]) {
          uHeka = 0.22 * (target[i] - V[i]);
        }

        const localDrive =
          target[i] < 0
            ? hCircadian - quarantineBoost - maatBoost
            : -hCircadian + quarantineBoost + maatBoost;

        stepPumpWork += Math.abs(localDrive) + 1.5 * Math.abs(uHeka);

        const dv =
          (p.alpha * V[i] -
            p.beta * V[i] * V[i] * V[i] +
            localDrive +
            p.gamma * M[i] +
            couple +
            uHeka) /
          Math.max(0.1, p.tauV);

        const dm =
          (p.mu * M[i] - p.nu * M[i] * M[i] * M[i] + p.kappa * V[i]) /
          Math.max(1.0, p.tauM);

        nextV[i] = clamp(
          V[i] + safeDt * dv + (p.noiseV / Math.max(0.1, p.tauV)) * sqDt * gauss(this.rng),
          -1.6,
          1.6,
        );
        nextM[i] = clamp(
          M[i] + safeDt * dm + (p.noiseM / Math.max(1.0, p.tauM)) * sqDt * gauss(this.rng),
          -1.6,
          1.6,
        );
      }
    }

    V.set(nextV);
    M.set(nextM);
    this.t += safeDt;

    this.atpPowerNow = stepPumpWork / N;
    this.atpEnergySpent += this.atpPowerNow * safeDt;

    if (this.tHalfLife === null && this.mPeakError > 0.08) {
      const currentMError = this.measureChromatinError();
      if (currentMError <= this.mPeakError * 0.5) {
        this.tHalfLife = Math.max(0.01, this.t - this.lesionStartTime);
      }
    }

    this.frame++;
    if (this.frame % 6 === 0) {
      this.lambda2 = this.measureLambda();
    }
  }

  sample(): Telemetry {
    const p = this.params;
    const {
      hCrit,
      lambda2Crit,
      atpMargin,
      barrierPlus,
      dNoise,
      dOpt,
      tauEsc,
      srEfficiency,
    } = this.computeBifurcations();

    let drift = 0;
    let meanV = 0;
    let meanM = 0;
    let mErrorSum = 0;
    let alignedCount = 0;
    let quarantinedCount = 0;
    let shannonEntropy = 0;

    const quadDrift = new Float64Array(4);
    const quadCount = new Float64Array(4);

    for (let y = 0; y < ROWS; y++) {
      for (let x = 0; x < COLS; x++) {
        const i = idx(x, y);
        if (this.quarantined[i]) quarantinedCount++;
        const ev = (this.V[i] - this.target[i]) * 0.5;
        const em = (this.M[i] - this.target[i]) * 0.5;
        const cellDrift = 0.65 * ev * ev + 0.35 * em * em;
        drift += cellDrift;
        meanV += this.V[i];
        meanM += this.M[i];
        mErrorSum += Math.abs(this.M[i] - this.target[i]);

        const prob = clamp((this.V[i] + 1.6) / 3.2, 1e-4, 1 - 1e-4);
        shannonEntropy += -(prob * Math.log(prob) + (1 - prob) * Math.log(1 - prob));

        if (Math.sign(this.V[i]) === Math.sign(this.M[i])) {
          alignedCount++;
        }

        const qIdx = (y < ROWS / 2 ? 0 : 2) + (x < COLS / 2 ? 0 : 1);
        quadDrift[qIdx] += cellDrift;
        quadCount[qIdx]++;
      }
    }

    drift /= N;
    meanV /= N;
    meanM /= N;
    const mError = mErrorSum / N;
    const cvm = (2 * alignedCount) / N - 1;

    const restorationProgress =
      this.mPeakError > 0.08
        ? clamp(1 - mError / this.mPeakError, 0, 1)
        : 1.0;

    let validWitnesses = 0;
    for (let q = 0; q < 4; q++) {
      const qd = quadCount[q] > 0 ? quadDrift[q] / quadCount[q] : 1.0;
      if (qd <= p.driftGate) validWitnesses++;
    }
    const recoverability = validWitnesses / 4;
    const holoCoherence = this.computeSelectedCutCoherence();

    const kappaW = N * Math.LN2;
    const eTok = Math.max(1.35, 2.71828 + atpMargin * 2.0);
    const horizonCap = kappaW * Math.log(eTok);
    const horizonRatio = (shannonEntropy / horizonCap) * Math.pow(drift / p.driftGate, 2);

    const runeEval = evaluateRuneBasis({
      drift,
      driftGate: p.driftGate,
      lambda2: this.lambda2,
      lambda2Crit,
      atpMargin,
      cvm,
      recoverability,
      tauRec: p.tauRec,
      horizonRatio,
      holoCoherence,
      srEfficiency,
      custodyQuarantined: this.custody === "Q_QUARANTINE",
      capsuleSealed: this.capsuleHash !== null,
      peerConnected: this.peerEdgeV !== null,
      injectedFaults: this.injectedRuneFaults,
    });
    const signedRecoverability = clamp(recoverability - runeEval.merkstavePenalty, 0, 1);
    const { openFrac, sealed } = this.edgeStats();

    const O = clamp((1 - drift) * (0.5 + 0.5 * holoCoherence), 0, 1);
    const E = clamp(atpMargin > 0 ? 1.0 : 0.45, 0, 1);
    const H = clamp((cvm + 1) * 0.5, 0, 1);
    const X = signedRecoverability;
    const coherenceScore = O * E * H * X;

    // CUC-02: Enforce ATP reserve safety invariant and rune invariantLockOk directly in custody gate
    const nonFiniteDetected =
      !Number.isFinite(drift) ||
      !Number.isFinite(this.lambda2) ||
      !Number.isFinite(atpMargin) ||
      !Number.isFinite(horizonRatio) ||
      !Number.isFinite(signedRecoverability);
    const atpBreached = !Number.isFinite(atpMargin) || atpMargin < 0;
    const invariantLockBreached = !runeEval.invariantLockOk;
    const driftBreached = drift > p.driftGate;
    const horizonBreached = horizonRatio > 1.0;
    const couplingBreached = this.lambda2 < lambda2Crit && this.scenario !== "domains";
    const recoverabilityBreached = signedRecoverability < p.tauRec;
    const peerBlastTripped =
      this.peerEdgeV !== null && p.peerQuarantineSync && this.peerQuarantined;

    const tripped =
      nonFiniteDetected ||
      atpBreached ||
      invariantLockBreached ||
      driftBreached ||
      horizonBreached ||
      couplingBreached ||
      recoverabilityBreached ||
      peerBlastTripped;

    // CUC-04: Advance custody streak only when new simulation frames have executed
    const hasAdvancedFrame = this.frame > this.lastSampledFrame;
    this.lastSampledFrame = this.frame;

    if (tripped) {
      this.coherentStreak = 0;
      this.custody = "Q_QUARANTINE";
      this.capsuleHash = null;
    } else if (hasAdvancedFrame) {
      this.coherentStreak++;
      if (this.coherentStreak < 4) this.custody = "Q1_PARSED";
      else if (this.coherentStreak < 10) this.custody = "Q2_WITNESSED";
      else if (this.coherentStreak < 18) this.custody = "Q3_CONSENSUS";
      else if (this.coherentStreak < 28) this.custody = "Q4_AUDITED";
      else {
        this.custody = "Q5_SEALED";
        if (
          !this.capsuleHash &&
          !this.sealingInFlight &&
          typeof crypto !== "undefined" &&
          crypto.subtle
        ) {
          this.sealingInFlight = true;
          void computeSigillumSha256({
            schemaVersion: "CUC-SIGILLUM-V2",
            kernel: "Lumen-Hoshi-CUC-32",
            scenario: this.scenario,
            activePreset: this.activePreset,
            peerConnected: this.peerEdgeV !== null,
            frame: this.frame,
            t: Number(this.t.toFixed(4)),
            drift: Number(drift.toFixed(6)),
            lambda2: Number(this.lambda2.toFixed(6)),
            atpMargin: Number(atpMargin.toFixed(6)),
            cvm: Number(cvm.toFixed(6)),
            holoCoherence: Number(holoCoherence.toFixed(6)),
            signedRecoverability: Number(signedRecoverability.toFixed(6)),
            horizonRatio: Number(horizonRatio.toFixed(6)),
            dOpt: Number(dOpt.toFixed(6)),
            tHalfLife: this.tHalfLife !== null ? Number(this.tHalfLife.toFixed(3)) : null,
            atpEnergySpent: Number(this.atpEnergySpent.toFixed(4)),
            coherenceScore: Number(coherenceScore.toFixed(6)),
            meanV: Number(meanV.toFixed(6)),
            meanM: Number(meanM.toFixed(6)),
          })
            .then((digest) => {
              if (this.custody === "Q5_SEALED") {
                this.capsuleHash = digest;
              }
            })
            .finally(() => {
              this.sealingInFlight = false;
            });
        }
      }
    }

    let reason = "Within CUC bounds";
    if (nonFiniteDetected) reason = "OBS-NUMERIC: -ᛉ Algiz Merkstave — non-finite state";
    else if (peerBlastTripped) reason = "Peer sheet Q_QUARANTINE blast-radius clamp";
    else if (atpBreached) reason = "Metabolic ATP margin < 0 (h₀ inside h_crit)";
    else if (invariantLockBreached) reason = "CUC-32 invariant rune lock breach";
    else if (horizonBreached) reason = "Bekenstein Horizon H(t) > 1.00";
    else if (driftBreached && couplingBreached) reason = "Tenebris D(t) & λ₂ collapse";
    else if (driftBreached) reason = "Tenebris D(t) > 0.150";
    else if (couplingBreached) reason = "Gap-junction λ₂ < λ₂,crit";
    else if (recoverabilityBreached) reason = "Signed QECC R_signed(q) < 0.50";

    return {
      t: this.t,
      frame: this.frame,
      drift,
      lambda2: this.lambda2,
      lambda2Crit,
      hCrit,
      atpMargin,
      invariantLockOk: runeEval.invariantLockOk,
      cvm,
      holoCoherence,
      recoverability,
      signedRecoverability,
      horizonRatio,
      barrierPlus,
      dNoise,
      dOpt,
      tauEsc,
      srEfficiency,
      mError,
      mPeakError: this.mPeakError,
      tHalfLife: this.tHalfLife,
      restorationProgress,
      atpPowerNow: this.atpPowerNow,
      atpEnergySpent: this.atpEnergySpent,
      coherenceScore,
      openFrac,
      sealed,
      meanV,
      meanM,
      phase: (p.omega * this.t) % (Math.PI * 2),
      custody: this.custody,
      capsuleHash: this.capsuleHash,
      tripped,
      reason,
      activeRunes: runeEval.runes,
      merkstaveCount: runeEval.merkstaveFaults.length,
      merkstavePenalty: runeEval.merkstavePenalty,
      activePreset: this.activePreset,
      presetRemaining: this.presetRemaining,
      hekaStage: this.resolveHekaStage(),
      quarantinedCount,
      peerConnected: this.peerEdgeV !== null,
    };
  }

  conductance(i: number, j: number): number {
    if (this.quarantined[i] || this.quarantined[j]) return 0;
    return gap(this.V[i], this.V[j], this.params);
  }

  private edgeStats(): { openFrac: number; sealed: number } {
    let open = 0;
    let edges = 0;
    const thr = this.params.gMax * 0.45;
    for (let y = 0; y < ROWS; y++) {
      for (let x = 0; x < COLS; x++) {
        const i = idx(x, y);
        if (x + 1 < COLS) {
          edges++;
          if (this.conductance(i, idx(x + 1, y)) > thr) open++;
        }
        if (y + 1 < ROWS) {
          edges++;
          if (this.conductance(i, idx(x, y + 1)) > thr) open++;
        }
      }
    }
    const sealed = edges - open;
    return { openFrac: edges ? open / edges : 0, sealed };
  }

  private measureLambda(): number {
    const n = N;
    const x = new Float64Array(n);
    const y = new Float64Array(n);
    const z = new Float64Array(n);
    let seed = 0x9e3779b9 + this.frame;
    for (let i = 0; i < n; i++) {
      seed = (Math.imul(seed, 1664525) + 1013904223) | 0;
      x[i] = (seed >>> 0) / 4294967296 - 0.5;
    }
    normalize(x);
    let lmax = 1;
    for (let k = 0; k < 24; k++) {
      applyL(x, y, this);
      lmax = Math.max(1e-4, rayleigh(x, y));
      normalize(y);
      x.set(y);
    }
    for (let i = 0; i < n; i++) x[i] = (i % 7) - 3 + ((i * 3) % 5);
    center(x);
    normalize(x);
    let prevEst = 0;
    for (let k = 0; k < 48; k++) {
      applyL(x, y, this);
      const est = Math.max(0, rayleigh(x, y));
      if (k > 8 && Math.abs(est - prevEst) < 1e-6) {
        return est;
      }
      prevEst = est;
      for (let i = 0; i < n; i++) z[i] = lmax * x[i] - y[i];
      center(z);
      normalize(z);
      x.set(z);
    }
    applyL(x, y, this);
    return Math.max(0, rayleigh(x, y));
  }
}

function gap(a: number, b: number, p: LatticeParams): number {
  const d = Math.abs(a - b);
  const s = 1 / (1 + Math.exp(p.gateK * (d - p.deltaVc)));
  return p.gMax * s;
}

function applyL(x: Float64Array, out: Float64Array, sim: LatticeSim): void {
  const V = sim.V;
  const p = sim.params;
  for (let y = 0; y < ROWS; y++) {
    for (let xx = 0; xx < COLS; xx++) {
      const i = idx(xx, y);
      let acc = 0;
      const nbs = new Array<number>();
      if (xx > 0) nbs.push(idx(xx - 1, y));
      if (xx + 1 < COLS) nbs.push(idx(xx + 1, y));
      if (y > 0) nbs.push(idx(xx, y - 1));
      if (y + 1 < ROWS) nbs.push(idx(xx, y + 1));
      for (const j of nbs) {
        if (sim.quarantined[i] || sim.quarantined[j]) continue;
        acc += gap(V[i], V[j], p) * (x[i] - x[j]);
      }
      out[i] = acc;
    }
  }
}

function center(v: Float64Array): void {
  let m = 0;
  for (let i = 0; i < v.length; i++) m += v[i];
  m /= v.length;
  for (let i = 0; i < v.length; i++) v[i] -= m;
}

function normalize(v: Float64Array): void {
  let s = 0;
  for (let i = 0; i < v.length; i++) s += v[i] * v[i];
  const n = Math.sqrt(s) || 1;
  for (let i = 0; i < v.length; i++) v[i] /= n;
}

function rayleigh(x: Float64Array, Lx: Float64Array): number {
  let num = 0;
  let den = 0;
  for (let i = 0; i < x.length; i++) {
    num += x[i] * Lx[i];
    den += x[i] * x[i];
  }
  return den > 0 ? num / den : 0;
}

function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}

export function cellAt(
  px: number,
  py: number,
  w: number,
  h: number,
): { x: number; y: number } | null {
  const pad = 18;
  const gw = w - pad * 2;
  const gh = h - pad * 2;
  if (px < pad || py < pad || px > w - pad || py > h - pad) return null;
  const x = Math.floor(((px - pad) / gw) * COLS);
  const y = Math.floor(((py - pad) / gh) * ROWS);
  if (x < 0 || y < 0 || x >= COLS || y >= ROWS) return null;
  return { x, y };
}
