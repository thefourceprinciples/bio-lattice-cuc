import type { CustodyState, HekaPreset, Telemetry } from "./sim";

export type PeerPacket = {
  kind?: "STATE";
  senderId: string;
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
  preset: Exclude<HekaPreset, "NONE">;
  durationSec: number;
  timestamp: number;
};

type MeshMessage = PeerPacket | HekaCommandPacket;

export type TimeSeriesRow = {
  t_hours: number;
  scenario: string;
  custody: CustodyState;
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

export class SheetMeshBridge {
  readonly nodeId: string;
  private channel: BroadcastChannel | null = null;
  private peers = new Map<string, PeerPacket>();
  private onPeerUpdate: (peers: Array<PeerPacket>) => void;
  private onRemoteHeka?: (preset: Exclude<HekaPreset, "NONE">, durationSec: number) => void;

  constructor(
    onPeerUpdate: (peers: Array<PeerPacket>) => void,
    onRemoteHeka?: (preset: Exclude<HekaPreset, "NONE">, durationSec: number) => void,
  ) {
    this.nodeId = `SHEET-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
    this.onPeerUpdate = onPeerUpdate;
    this.onRemoteHeka = onRemoteHeka;
    if (typeof window !== "undefined" && "BroadcastChannel" in window) {
      this.channel = new BroadcastChannel("bio-lattice-cuc-32");
      this.channel.onmessage = (ev: MessageEvent<MeshMessage>) => {
        const msg = ev.data;
        if (!msg || msg.senderId === this.nodeId) return;
        if (msg.kind === "HEKA_CMD") {
          this.onRemoteHeka?.(msg.preset, msg.durationSec);
          return;
        }
        this.peers.set(msg.senderId, msg);
        this.pruneStale();
      };
    }
  }

  broadcast(packet: Omit<PeerPacket, "kind" | "senderId" | "timestamp">): void {
    if (!this.channel) return;
    this.channel.postMessage({
      ...packet,
      kind: "STATE",
      senderId: this.nodeId,
      timestamp: Date.now(),
    });
    this.pruneStale();
  }

  broadcastHeka(preset: Exclude<HekaPreset, "NONE">, durationSec = 4.5): void {
    if (!this.channel) return;
    const cmd: HekaCommandPacket = {
      kind: "HEKA_CMD",
      senderId: this.nodeId,
      preset,
      durationSec,
      timestamp: Date.now(),
    };
    this.channel.postMessage(cmd);
  }

  getActivePeers(): Array<PeerPacket> {
    this.pruneStale();
    return Array.from(this.peers.values());
  }

  private pruneStale(): void {
    const cutoff = Date.now() - 2500;
    for (const [id, pkt] of this.peers.entries()) {
      if (pkt.timestamp < cutoff) {
        this.peers.delete(id);
      }
    }
    this.onPeerUpdate(Array.from(this.peers.values()));
  }

  close(): void {
    this.channel?.close();
  }
}

export class TimeSeriesRecorder {
  private rows = new Array<TimeSeriesRow>();
  private maxRows = 5000;

  push(tel: Telemetry, scenario: string, peerConnected: boolean): void {
    if (this.rows.length >= this.maxRows) {
      this.rows.shift();
    }
    this.rows.push({
      t_hours: Number(tel.t.toFixed(3)),
      scenario,
      custody: tel.custody,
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
      schema_version: "2.0.0",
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
