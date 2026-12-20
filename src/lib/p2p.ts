import { ROWS, type CustodyState, type HekaPreset, type Telemetry } from "./sim";

export type PeerPacket = {
  kind: "STATE";
  senderId: string;
  sessionNonce: string;
  seq: number;
  scenario: string;
  custody: CustodyState;
  coherenceScore: number;
  drift: number;
  rightEdgeV: Array<number>;
  leftEdgeV: Array<number>;
  timestamp: number;
};

export type HekaCommandPacket = {
  kind: "HEKA_CMD";
  senderId: string;
  sessionNonce: string;
  seq: number;
  preset: Exclude<HekaPreset, "NONE">;
  durationSec: number;
  timestamp: number;
};

type MeshMessage = PeerPacket | HekaCommandPacket;

const VALID_CUSTODY_STATES = new Set<CustodyState>([
  "Q0_HYPOTHESIS",
  "Q1_PARSED",
  "Q2_WITNESSED",
  "Q3_CONSENSUS",
  "Q4_AUDITED",
  "Q5_SEALED",
  "Q_QUARANTINE",
]);

const VALID_HEKA_PRESETS = new Set<Exclude<HekaPreset, "NONE">>([
  "MAAT_SUSTAIN_PUMP",
  "REN_RESONANT_LOCK",
  "KNOT_SEVER_QUARANTINE",
]);

const MAX_PACKET_AGE_MS = 2500;
const MAX_CLOCK_SKEW_MS = 500;
const MIN_HEKA_DURATION_SEC = 0.5;
const MAX_HEKA_DURATION_SEC = 10.0;

function isValidSenderId(id: unknown): id is string {
  return typeof id === "string" && /^SHEET-[A-Z0-9]{4,12}$/.test(id);
}

function isValidNonce(nonce: unknown): nonce is string {
  return typeof nonce === "string" && /^[a-f0-9]{16,64}$/i.test(nonce);
}

function isValidTimestamp(ts: unknown): ts is number {
  if (typeof ts !== "number" || !Number.isFinite(ts)) return false;
  const now = Date.now();
  return ts >= now - MAX_PACKET_AGE_MS && ts <= now + MAX_CLOCK_SKEW_MS;
}

function isValidEdgeArray(arr: unknown): arr is Array<number> {
  if (!Array.isArray(arr) || arr.length !== ROWS) return false;
  for (let i = 0; i < arr.length; i++) {
    const v = arr[i];
    if (typeof v !== "number" || !Number.isFinite(v) || Math.abs(v) > 2.0) {
      return false;
    }
  }
  return true;
}

function generateSessionNonce(): string {
  if (typeof crypto !== "undefined" && typeof crypto.getRandomValues === "function") {
    const bytes = new Uint8Array(12);
    crypto.getRandomValues(bytes);
    return Array.from(bytes)
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
  }
  return (
    Math.random().toString(16).slice(2, 10) +
    Math.random().toString(16).slice(2, 10) +
    Math.random().toString(16).slice(2, 10)
  );
}
export class SheetMeshBridge {
  readonly nodeId: string;
  private readonly sessionNonce: string;
  private outboundSeq = 0;
  private channel: BroadcastChannel | null = null;
  private peers = new Map<string, PeerPacket>();
  private peerSessions = new Map<string, { nonce: string; lastSeq: number }>();
  private quarantinedSenders = new Set<string>();
  private rejectedPackets = 0;
  private onPeerUpdate: (peers: Array<PeerPacket>) => void;
  private onRemoteHeka?: (preset: Exclude<HekaPreset, "NONE">, durationSec: number) => void;

  constructor(
    onPeerUpdate: (peers: Array<PeerPacket>) => void,
    onRemoteHeka?: (preset: Exclude<HekaPreset, "NONE">, durationSec: number) => void,
  ) {
    this.nodeId = `SHEET-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
    this.sessionNonce = generateSessionNonce();
    this.onPeerUpdate = onPeerUpdate;
    this.onRemoteHeka = onRemoteHeka;
    if (typeof window !== "undefined" && "BroadcastChannel" in window) {
      this.channel = new BroadcastChannel("bio-lattice-cuc-32");
      this.channel.onmessage = (ev: MessageEvent<unknown>) => {
        this.handleMessage(ev.data);
      };
    }
  }

  private validateAndAdvanceReplayWindow(
    senderId: string,
    sessionNonce: string,
    seq: number,
  ): boolean {
    if (!Number.isInteger(seq) || seq <= 0) return false;
    const prior = this.peerSessions.get(senderId);
    if (!prior) {
      this.peerSessions.set(senderId, { nonce: sessionNonce, lastSeq: seq });
      return true;
    }
    if (prior.nonce !== sessionNonce || seq <= prior.lastSeq) {
      return false;
    }
    prior.lastSeq = seq;
    return true;
  }

    private quarantineSender(senderId: string): void {
    this.quarantinedSenders.add(senderId);
    this.peers.delete(senderId);
    this.peerSessions.delete(senderId);
    this.rejectedPackets++;
    this.pruneStale();
  }

  private handleMessage(raw: unknown): void {
    if (!raw || typeof raw !== "object") {
      this.rejectedPackets++;
      return;
    }
    const msg = raw as Partial<MeshMessage>;
    // Ignore malformed/unrecognized sender IDs before peer state or quarantine tracking
    if (!isValidSenderId(msg.senderId)) {
      this.rejectedPackets++;
      return;
    }
    if (msg.senderId === this.nodeId) return;

    if (this.quarantinedSenders.has(msg.senderId)) {
      this.rejectedPackets++;
      return;
    }

    if (!isValidNonce(msg.sessionNonce) || !isValidTimestamp(msg.timestamp) || typeof msg.seq !== "number") {
      this.quarantineSender(msg.senderId);
      return;
    }

    if (msg.kind === "HEKA_CMD") {
      const peerState = this.peers.get(msg.senderId);
      if (!peerState || peerState.custody === "Q_QUARANTINE") {
        this.quarantineSender(msg.senderId);
        return;
      }
      if (
        !msg.preset ||
        !VALID_HEKA_PRESETS.has(msg.preset) ||
        typeof msg.durationSec !== "number" ||
        !Number.isFinite(msg.durationSec)
      ) {
        this.quarantineSender(msg.senderId);
        return;
      }
      if (!this.validateAndAdvanceReplayWindow(msg.senderId, msg.sessionNonce, msg.seq)) {
        this.quarantineSender(msg.senderId);
        return;
      }
      const boundedDuration = Math.max(
        MIN_HEKA_DURATION_SEC,
        Math.min(MAX_HEKA_DURATION_SEC, msg.durationSec),
      );
      this.onRemoteHeka?.(msg.preset, boundedDuration);
      return;
    }

    if (msg.kind === "STATE") {
      if (
        typeof msg.scenario !== "string" ||
        msg.scenario.length === 0 ||
        msg.scenario.length > 32 ||
        !msg.custody ||
        !VALID_CUSTODY_STATES.has(msg.custody) ||
        typeof msg.coherenceScore !== "number" ||
        !Number.isFinite(msg.coherenceScore) ||
        msg.coherenceScore < 0 ||
        msg.coherenceScore > 1 ||
        typeof msg.drift !== "number" ||
        !Number.isFinite(msg.drift) ||
        msg.drift < 0 ||
        !isValidEdgeArray(msg.rightEdgeV) ||
        !isValidEdgeArray(msg.leftEdgeV)
      ) {
        this.quarantineSender(msg.senderId);
        return;
      }
      if (!this.validateAndAdvanceReplayWindow(msg.senderId, msg.sessionNonce, msg.seq)) {
        this.quarantineSender(msg.senderId);
        return;
      }
      if (msg.custody === "Q_QUARANTINE") {
        this.quarantineSender(msg.senderId);
        return;
      }
      this.peers.set(msg.senderId, msg as PeerPacket);
      this.pruneStale();
      return;
    }

    this.quarantineSender(msg.senderId);
  }
  broadcast(
    packet: Omit<PeerPacket, "kind" | "senderId" | "sessionNonce" | "seq" | "timestamp">,
  ): void {
    if (!this.channel) return;
    if (!isValidEdgeArray(packet.rightEdgeV) || !isValidEdgeArray(packet.leftEdgeV)) {
      return;
    }
    this.outboundSeq += 1;
    const msg: PeerPacket = {
      ...packet,
      kind: "STATE",
      senderId: this.nodeId,
      sessionNonce: this.sessionNonce,
      seq: this.outboundSeq,
      timestamp: Date.now(),
    };
    this.channel.postMessage(msg);
    this.pruneStale();
  }

  broadcastHeka(preset: Exclude<HekaPreset, "NONE">, durationSec = 4.5): void {
    if (!this.channel || !VALID_HEKA_PRESETS.has(preset)) return;
    const boundedDuration = Math.max(
      MIN_HEKA_DURATION_SEC,
      Math.min(MAX_HEKA_DURATION_SEC, Number.isFinite(durationSec) ? durationSec : 4.5),
    );
    this.outboundSeq += 1;
    const cmd: HekaCommandPacket = {
      kind: "HEKA_CMD",
      senderId: this.nodeId,
      sessionNonce: this.sessionNonce,
      seq: this.outboundSeq,
      preset,
      durationSec: boundedDuration,
      timestamp: Date.now(),
    };
    this.channel.postMessage(cmd);
  }

  getActivePeers(): Array<PeerPacket> {
    this.pruneStale();
    return Array.from(this.peers.values());
  }

  getRejectedPacketCount(): number {
    return this.rejectedPackets;
  }

  private pruneStale(): void {
    const cutoff = Date.now() - MAX_PACKET_AGE_MS;
    for (const [id, pkt] of this.peers.entries()) {
      if (pkt.timestamp < cutoff) {
        this.peers.delete(id);
        this.peerSessions.delete(id);
      }
    }
    this.onPeerUpdate(Array.from(this.peers.values()));
  }

  close(): void {
    this.channel?.close();
  }
}

export type TimeSeriesRow = {
  t_hours: number;
  frame: number;
  scenario: string;
  custody: CustodyState;
  invariant_lock_ok: boolean;
  drift_Dt: number;
  fiedler_lambda2: number;
  lambda2_crit: number;
  atp_margin: number;
  h_crit: number;
  phase_lock_cvm: number;
  holo_coherence_Cholo: number;
  qecc_recoverability: number;
  signed_recoverability_Rsigned: number;
  bekenstein_horizon_Ht: number;
  kramers_barrier_dE: number;
  noise_diffusion_D: number;
  optimal_noise_Dopt: number;
  kramers_escape_tauEsc: number;
  sr_efficiency: number;
  merkstave_faults: number;
  chromatin_error_M: number;
  restoration_half_life_h: number | string;
  atp_power_now: number;
  atp_energy_spent: number;
  coherence_C: number;
  mean_V: number;
  mean_M: number;
  peer_connected: boolean;
  sigillum_sha256: string;
};

export class TimeSeriesRecorder {
  private rows = new Array<TimeSeriesRow>();
  private maxRows = 5000;

  push(tel: Telemetry, scenario: string, peerConnected: boolean): void {
    if (this.rows.length >= this.maxRows) {
      this.rows.shift();
    }
    this.rows.push({
      t_hours: Number(tel.t.toFixed(3)),
      frame: tel.frame,
      scenario,
      custody: tel.custody,
      invariant_lock_ok: tel.invariantLockOk,
      drift_Dt: Number(tel.drift.toFixed(6)),
      fiedler_lambda2: Number(tel.lambda2.toFixed(6)),
      lambda2_crit: Number(tel.lambda2Crit.toFixed(6)),
      atp_margin: Number(tel.atpMargin.toFixed(6)),
      h_crit: Number(tel.hCrit.toFixed(6)),
      phase_lock_cvm: Number(tel.cvm.toFixed(6)),
      holo_coherence_Cholo: Number(tel.holoCoherence.toFixed(6)),
      qecc_recoverability: Number(tel.recoverability.toFixed(4)),
      signed_recoverability_Rsigned: Number(tel.signedRecoverability.toFixed(4)),
      bekenstein_horizon_Ht: Number(tel.horizonRatio.toFixed(6)),
      kramers_barrier_dE: Number(tel.barrierPlus.toFixed(6)),
      noise_diffusion_D: Number(tel.dNoise.toFixed(6)),
      optimal_noise_Dopt: Number(tel.dOpt.toFixed(6)),
      kramers_escape_tauEsc: Number(tel.tauEsc.toFixed(4)),
      sr_efficiency: Number(tel.srEfficiency.toFixed(6)),
      merkstave_faults: tel.merkstaveCount,
      chromatin_error_M: Number(tel.mError.toFixed(6)),
      restoration_half_life_h: tel.tHalfLife !== null ? Number(tel.tHalfLife.toFixed(3)) : "PENDING",
      atp_power_now: Number(tel.atpPowerNow.toFixed(6)),
      atp_energy_spent: Number(tel.atpEnergySpent.toFixed(4)),
      coherence_C: Number(tel.coherenceScore.toFixed(6)),
      mean_V: Number(tel.meanV.toFixed(6)),
      mean_M: Number(tel.meanM.toFixed(6)),
      peer_connected: peerConnected,
      sigillum_sha256: tel.capsuleHash ?? "UNSEALED",
    });
  }

  count(): number {
    return this.rows.length;
  }

  clear(): void {
    this.rows = new Array<TimeSeriesRow>();
  }

  downloadJSON(): void {
    const payload = {
      schema_version: "2.1.0",
      kernel: "Lumen-Hoshi-CUC-32",
      exported_at: new Date().toISOString(),
      sample_count: this.rows.length,
      records: this.rows,
    };
    triggerDownload(
      JSON.stringify(payload, null, 2),
      `bio-lattice-cuc32-${Date.now()}.json`,
      "application/json",
    );
  }

  downloadCSV(): void {
    if (this.rows.length === 0) return;
    const headers = Object.keys(this.rows[0]) as Array<keyof TimeSeriesRow>;
    const lines = new Array<string>();
    lines.push(headers.join(","));
    for (const row of this.rows) {
      lines.push(headers.map((k) => String(row[k])).join(","));
    }
    triggerDownload(
      lines.join("\n"),
      `bio-lattice-cuc32-${Date.now()}.csv`,
      "text/csv;charset=utf-8;",
    );
  }
}

function triggerDownload(content: string, filename: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
