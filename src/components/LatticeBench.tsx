import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  Activity,
  Check,
  CircleDot,
  Copy,
  Download,
  Pause,
  Play,
  Radio,
  RotateCcw,
  Scissors,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Spline,
  Sun,
} from "lucide-react";
import {
  COLS,
  DEFAULT_PARAMS,
  LatticeSim,
  ROWS,
  cellAt,
  type HekaPreset,
  type LatticeParams,
  type PeerSeamSide,
  type ScenarioId,
  type Telemetry,
} from "../lib/sim";
import {
  SheetMeshBridge,
  TimeSeriesRecorder,
  type PeerPacket,
} from "../lib/p2p";

type Tool = "lesion" | "structural" | "regen";

const SCENES: Array<{ id: ScenarioId; label: string; hint: string }> = [
  { id: "sheet", label: "Quiet sheet", hint: "Uniform hyperpolarized target (-0.95). Seals Q5 SHA-256 capsule." },
  { id: "wound", label: "Lesion ratchet", hint: "Central depolarized lesion. 24h circadian stochastic resonance ratchets V & M home." },
  { id: "domains", label: "Two domains", hint: "Structural (-0.95) and regenerative (+0.95) domains separated by voltage-gated connexins." },
  { id: "memory", label: "Epigenetic lag", hint: "Slow chromatin M (+0.92) stays drifted after V* is healthy; bidirectional coupling rewrites M." },
  { id: "atp_collapse", label: "ATP collapse", hint: "Mitochondrial pump |h0| < |h_crit| triggers saddle-node collapse into depolarized drift." },
];

const HEKA_ACTIONS: Array<{
  id: Exclude<HekaPreset, "NONE">;
  label: string;
  sub: string;
  icon: "sun" | "sparkles" | "scissors";
}> = [
  { id: "MAAT_SUSTAIN_PUMP", label: "Ma'at Sustain Pump", sub: "Solar metabolic bias + coupling boost", icon: "sun" },
  { id: "REN_RESONANT_LOCK", label: "Ren Resonant Lock", sub: "Fiedler eigenmode harmonic phase-lock", icon: "sparkles" },
  { id: "KNOT_SEVER_QUARANTINE", label: "Knot-Sever Quarantine", sub: "Prune connexin bonds on drifted cells", icon: "scissors" },
];

const EMPTY: Telemetry = {
  t: 0,
  frame: 0,
  drift: 0,
  lambda2: 0,
  lambda2Crit: 0.045,
  hCrit: -0.18,
  atpMargin: 0.04,
  invariantLockOk: true,
  cvm: 1,
  holoCoherence: 1,
  recoverability: 1,
  signedRecoverability: 1,
  horizonRatio: 0,
  barrierPlus: 0.12,
  dNoise: 0.01,
  dOpt: 0.025,
  tauEsc: 6.0,
  srEfficiency: 0.85,
  mError: 0,
  mPeakError: 0,
  tHalfLife: null,
  restorationProgress: 1,
  atpPowerNow: 0.22,
  atpEnergySpent: 0,
  coherenceScore: 1,
  openFrac: 1,
  sealed: 0,
  meanV: -0.95,
  meanM: -0.95,
  phase: 0,
  custody: "Q0_HYPOTHESIS",
  capsuleHash: null,
  tripped: false,
  reason: "Within CUC bounds",
  activeRunes: [],
  merkstaveCount: 0,
  merkstavePenalty: 0,
  activePreset: "NONE",
  presetRemaining: 0,
  hekaStage: "IDLE",
  quarantinedCount: 0,
  peerConnected: false,
};

export function LatticeBench() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const simRef = useRef<LatticeSim | null>(null);
  const paramsRef = useRef<LatticeParams>({ ...DEFAULT_PARAMS });
  const runningRef = useRef(true);
  const toolRef = useRef<Tool>("lesion");
  const sceneRef = useRef<ScenarioId>("wound");
  const recordingRef = useRef(true);
  const meshEnabledRef = useRef(true);
  const broadcastHekaRef = useRef(false);
  const meshRef = useRef<SheetMeshBridge | null>(null);
  const seamSideRef = useRef<PeerSeamSide | null>(null);
  const recorderRef = useRef<TimeSeriesRecorder>(new TimeSeriesRecorder());
  const hist = useRef<Array<{ d: number; l: number }>>([]);

  const [params, setParams] = useState<LatticeParams>({ ...DEFAULT_PARAMS });
  const [running, setRunning] = useState(true);
  const [tool, setTool] = useState<Tool>("lesion");
  const [scene, setScene] = useState<ScenarioId>("wound");
  const [tel, setTel] = useState<Telemetry>(EMPTY);
  const [copied, setCopied] = useState(false);
  const [peers, setPeers] = useState<Array<PeerPacket>>([]);
  const [seamSide, setSeamSide] = useState<PeerSeamSide | null>(null);
  const [meshEnabled, setMeshEnabled] = useState(true);
  const [broadcastHeka, setBroadcastHeka] = useState(false);
  const [recording, setRecording] = useState(true);
  const [sampleCount, setSampleCount] = useState(0);
  const [showAllRunes, setShowAllRunes] = useState(false);
  const sparkRef = useRef<HTMLCanvasElement | null>(null);
  const phaseRef = useRef<HTMLCanvasElement | null>(null);
  useEffect(() => {
    paramsRef.current = params;
    if (simRef.current) simRef.current.params = params;
  }, [params]);

  useEffect(() => { runningRef.current = running; }, [running]);
  useEffect(() => { toolRef.current = tool; }, [tool]);
  useEffect(() => { sceneRef.current = scene; }, [scene]);
  useEffect(() => { recordingRef.current = recording; }, [recording]);
  useEffect(() => { broadcastHekaRef.current = broadcastHeka; }, [broadcastHeka]);

  useEffect(() => {
    meshEnabledRef.current = meshEnabled;
    if (!meshEnabled && simRef.current) {
      simRef.current.setPeerBoundary(null);
      seamSideRef.current = null;
      setSeamSide(null);
    }
  }, [meshEnabled]);

  useEffect(() => {
    const sim = new LatticeSim(paramsRef.current);
    sim.load("wound");
    simRef.current = sim;
    setTel(sim.sample());

    const bridge = new SheetMeshBridge(
      (activePeers) => {
        setPeers(activePeers);
        if (!meshEnabledRef.current || activePeers.length === 0) {
          sim.setPeerBoundary(null);
          seamSideRef.current = null;
          setSeamSide(null);
          return;
        }
        const primary = activePeers[0];
        const side: PeerSeamSide = bridge.nodeId < primary.senderId ? "right" : "left";
        const edgeV = side === "right" ? primary.leftEdgeV : primary.rightEdgeV;
        sim.setPeerBoundary(edgeV, side, primary.custody === "Q_QUARANTINE");
        seamSideRef.current = side;
        setSeamSide(side);
      },
      (remotePreset, durationSec) => {
        if (!meshEnabledRef.current || !broadcastHekaRef.current) return;
        sim.triggerHekaPreset(remotePreset, durationSec);
        setTel(sim.sample());
      },
    );
    meshRef.current = bridge;

    let raf = 0;
    let last = performance.now();
    let ui = 0;

    const draw = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      const w = Math.max(1, rect.width);
      const h = Math.max(1, rect.height);
      if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) {
        canvas.width = Math.floor(w * dpr);
        canvas.height = Math.floor(h * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      paint(ctx, sim, w, h, seamSideRef.current);
    };

    const frame = (now: number) => {
      const elapsedSec = Math.max(0, (now - last) / 1000);
      const dt = Math.min(0.05, elapsedSec);
      last = now;
      if (runningRef.current) sim.advance(elapsedSec);
      draw();
      ui += dt;
      if (ui > 0.12) {
        ui = 0;
        const sample = sim.sample();
        hist.current.push({ d: sample.drift, l: sample.lambda2 });
        if (hist.current.length > 160) hist.current.shift();
        setTel(sample);
        paintSpark(sparkRef.current, hist.current, paramsRef.current);
        paintPhase(phaseRef.current, sample, paramsRef.current);

        if (meshEnabledRef.current && meshRef.current) {
          meshRef.current.broadcast({
            scenario: sceneRef.current,
            custody: sample.custody,
            coherenceScore: sample.coherenceScore,
            drift: sample.drift,
            rightEdgeV: sim.getRightEdgeV(),
            leftEdgeV: sim.getLeftEdgeV(),
          });
        }
        if (recordingRef.current && runningRef.current) {
          recorderRef.current.push(sample, sceneRef.current, sample.peerConnected);
          setSampleCount(recorderRef.current.count());
        }
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      bridge.close();
    };
  }, []);

  const applyScene = (id: ScenarioId) => {
    setScene(id);
    if (simRef.current) {
      simRef.current.load(id);
      setParams({ ...simRef.current.params });
      setTel(simRef.current.sample());
    }
    hist.current = [];
  };

  const triggerHeka = (preset: Exclude<HekaPreset, "NONE">) => {
    if (!simRef.current) return;
    simRef.current.triggerHekaPreset(preset, 4.5);
    setTel(simRef.current.sample());
    if (meshEnabledRef.current && broadcastHekaRef.current && meshRef.current) {
      meshRef.current.broadcastHeka(preset, 4.5);
    }
  };

  const toggleRune = (runeId: number) => {
    if (!simRef.current) return;
    simRef.current.toggleRuneFault(runeId);
    setTel(simRef.current.sample());
  };

  const clearRuneFaults = () => {
    if (!simRef.current) return;
    simRef.current.clearInjectedRuneFaults();
    setTel(simRef.current.sample());
  };

  const poke = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    const sim = simRef.current;
    if (!canvas || !sim) return;
    const rect = canvas.getBoundingClientRect();
    const hit = cellAt(clientX - rect.left, clientY - rect.top, rect.width, rect.height);
    if (!hit) return;
    const mode = toolRef.current;
    if (mode === "lesion") sim.lesionDisk(hit.x, hit.y, 1.45, 0.98, 0.85);
    else if (mode === "structural") sim.paintTarget(hit.x, hit.y, -0.95, 1.3);
    else sim.paintTarget(hit.x, hit.y, 0.95, 1.3);
  };

  const globalQcuc =
    peers.length > 0
      ? (tel.coherenceScore + peers.reduce((acc, p) => acc + p.coherenceScore, 0)) / (peers.length + 1)
      : tel.coherenceScore;

  const exportLedgerPacket = () => {
    const packet = {
      schema_version: "2.0.0",
      kernel: "Lumen-Hoshi-CUC-32",
      rig_id: meshRef.current?.nodeId ?? "BIO-LATTICE-WEB-V2",
      scenario: scene,
      custody_state: tel.custody,
      sigillum_sha256: tel.capsuleHash,
      p2p_mesh: {
        enabled: meshEnabled,
        seam_side: seamSide,
        peer_count: peers.length,
        peer_connected: tel.peerConnected,
        global_q_cuc: Number(globalQcuc.toFixed(6)),
        cooperative_quarantine_sync: params.peerQuarantineSync,
        mesh_broadcast_heka: broadcastHeka,
      },
      telemetry: {
        t_hours: Number(tel.t.toFixed(2)),
        drift_score: Number(tel.drift.toFixed(6)),
        fiedler_lambda2: Number(tel.lambda2.toFixed(6)),
        lambda2_crit: Number(tel.lambda2Crit.toFixed(6)),
        h_crit: Number(tel.hCrit.toFixed(6)),
        atp_margin: Number(tel.atpMargin.toFixed(6)),
        cross_layer_cvm: Number(tel.cvm.toFixed(6)),
        holo_coherence_Cholo: Number(tel.holoCoherence.toFixed(6)),
        signed_recoverability_Rsigned: Number(tel.signedRecoverability.toFixed(6)),
        bekenstein_horizon_Ht: Number(tel.horizonRatio.toFixed(6)),
        optimal_noise_Dopt: Number(tel.dOpt.toFixed(6)),
        kramers_escape_tauEsc: Number(tel.tauEsc.toFixed(4)),
        chromatin_error_M: Number(tel.mError.toFixed(6)),
        restoration_half_life_h: tel.tHalfLife !== null ? Number(tel.tHalfLife.toFixed(3)) : null,
        atp_power_now: Number(tel.atpPowerNow.toFixed(6)),
        atp_energy_spent: Number(tel.atpEnergySpent.toFixed(4)),
        coherence_score: Number(tel.coherenceScore.toFixed(6)),
      },
      cuc_32_basis: {
        merkstave_fault_count: tel.merkstaveCount,
        merkstave_penalty: tel.merkstavePenalty,
        runes: tel.activeRunes,
      },
    };
    navigator.clipboard.writeText(JSON.stringify(packet, null, 2));
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const clearLog = () => {
    recorderRef.current.clear();
    setSampleCount(0);
  };

  const tripped = tel.tripped;
  const visibleRunes = showAllRunes
    ? tel.activeRunes
    : tel.activeRunes.filter((r) => [29, 27, 28, 9, 17, 30].includes(r.id) || r.polarity === -1);
  return (
    <div className="mx-auto flex w-full max-w-[1280px] flex-col gap-4 px-4 py-4 sm:px-6 sm:py-6">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-mono text-xs tracking-[0.22em] text-accent">
            COHERENCE UNDER CONSTRAINT · MORPHOGENETIC CIRCUIT
          </p>
          <h1 className="mt-1 text-2xl font-medium tracking-tight text-fg sm:text-3xl">
            BIO-LATTICE // CUC-32
          </h1>
          <p className="mt-1 max-w-2xl text-sm leading-relaxed text-muted">
            Fast-slow bistable bioelectric–epigenetic tissue lattice (Vᵢ, Mᵢ) governed by Langer–Kramers
            circadian ratchets, Ryu–Takayanagi min-cut bounds, and the 32-rune signed basis.
          </p>
        </div>
        <div className="flex flex-col items-end gap-2">
          <div className="flex flex-wrap items-center justify-end gap-1.5">
            <button
              type="button"
              onClick={() => setShowAllRunes((v) => !v)}
              className="rounded-lg border border-line bg-surface px-2.5 py-1.5 font-mono text-xs text-accent hover:border-accent"
            >
              {showAllRunes ? "Collapse CUC-32" : `CUC-32 Matrix (32 · ${tel.merkstaveCount} Faults)`}
            </button>
            {tel.merkstaveCount > 0 && (
              <button
                type="button"
                onClick={clearRuneFaults}
                className="rounded-lg border border-danger/50 bg-danger/15 px-2.5 py-1.5 font-mono text-xs text-danger hover:bg-danger/25"
              >
                Clear Faults
              </button>
            )}
          </div>
          <div className="flex flex-wrap items-center justify-end gap-1.5">
            <button
              type="button"
              onClick={() => setRecording((v) => !v)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 font-mono text-xs ${
                recording ? "border-accent/50 bg-accent/15 text-accent" : "border-line bg-surface text-muted"
              }`}
            >
              <span className={`size-2 rounded-full ${recording ? "animate-pulse bg-accent" : "bg-muted"}`} />
              {recording ? `REC (${sampleCount})` : `PAUSED (${sampleCount})`}
            </button>
            <button
              type="button"
              onClick={() => recorderRef.current.downloadCSV()}
              disabled={sampleCount === 0}
              className="inline-flex items-center gap-1 rounded-lg border border-line bg-surface px-2.5 py-1.5 font-mono text-xs text-fg hover:border-accent disabled:opacity-40"
            >
              <Download className="size-3.5 text-accent" />
              CSV
            </button>
            <button
              type="button"
              onClick={() => recorderRef.current.downloadJSON()}
              disabled={sampleCount === 0}
              className="inline-flex items-center gap-1 rounded-lg border border-line bg-surface px-2.5 py-1.5 font-mono text-xs text-fg hover:border-accent disabled:opacity-40"
            >
              <Download className="size-3.5 text-accent" />
              JSON
            </button>
            <button
              type="button"
              onClick={clearLog}
              disabled={sampleCount === 0}
              className="inline-flex items-center gap-1 rounded-lg border border-line bg-surface px-2 py-1.5 font-mono text-xs text-muted hover:text-fg disabled:opacity-40"
            >
              Clear
            </button>
            <button
              type="button"
              onClick={exportLedgerPacket}
              className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-surface px-3 py-1.5 font-mono text-xs text-fg hover:border-accent"
            >
              {copied ? <Check className="size-3.5 text-accent" /> : <Copy className="size-3.5 text-muted" />}
              {copied ? "Copied JSON" : "Copy ClaimLedger"}
            </button>
          </div>
        </div>
      </header>

      <section className="rounded-panel border border-line bg-surface px-3 py-2.5">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] text-muted">
          <span>
            LUMEN-HOSHI-CUC-32 BASIS · Click any <span className="text-fg">Signed Vector (0–18)</span> to toggle Merkstave (-1) fault ·{" "}
            <span className="text-accent">Invariants (19–31)</span> are non-invertible locks
          </span>
          <span>
            R_signed(q) = {tel.signedRecoverability.toFixed(2)} (penalty -{tel.merkstavePenalty.toFixed(2)})
          </span>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {visibleRunes.map((r) => {
            const invertible = r.kind === "signed_vector";
            return (
              <button
                key={r.id}
                type="button"
                disabled={!invertible}
                onClick={() => toggleRune(r.id)}
                title={`${r.id}: ${r.name} [${r.kind}] — ${r.domain}`}
                className={`inline-flex items-center gap-1 rounded px-2 py-0.5 font-mono text-xs transition-colors ${
                  r.polarity === -1
                    ? "border border-danger/50 bg-danger/20 text-danger"
                    : r.polarity === 1
                      ? "border border-accent/35 bg-accent/15 text-accent"
                      : "border border-line bg-surface-2 text-muted"
                } ${invertible ? "cursor-pointer hover:border-fg" : "cursor-default opacity-90"}`}
              >
                <span className="inline-block" style={{ transform: r.polarity === -1 ? "scaleY(-1)" : undefined }}>
                  {r.glyph}
                </span>
                <span>{r.name}</span>
              </button>
            );
          })}
        </div>
      </section>

      <div className="flex flex-wrap items-center justify-between gap-2 rounded-panel border border-line bg-surface px-3 py-2 font-mono text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <Radio className={`size-4 ${tel.peerConnected ? "text-accent" : "text-muted"}`} />
          <span className="text-accent">MULTI-SHEET P2P MESH:</span>
          <span className="text-fg">
            {!meshEnabled
              ? "ISOLATED (Mesh Disabled)"
              : peers.length > 0
                ? `COUPLED [${seamSide?.toUpperCase()} SEAM] · ${peers[0].senderId} (${peers[0].custody})`
                : "LISTENING (Open a 2nd side-by-side window to couple tissue sheets)"}
          </span>
          {peers.length > 0 && meshEnabled && (
            <span className="rounded border border-accent/40 bg-accent/15 px-2 py-0.5 text-[11px] text-accent">
              GLOBAL Q_CUC = {globalQcuc.toFixed(3)}
            </span>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setBroadcastHeka((v) => !v)}
            className={`rounded border px-2 py-0.5 text-[11px] ${
              broadcastHeka ? "border-accent/40 bg-accent/15 text-accent" : "border-line bg-surface-2 text-muted"
            }`}
          >
            Broadcast Heka: {broadcastHeka ? "ON" : "OFF"}
          </button>
          <button
            type="button"
            onClick={() => setParams({ ...params, peerQuarantineSync: !params.peerQuarantineSync })}
            className={`rounded border px-2 py-0.5 text-[11px] ${
              params.peerQuarantineSync ? "border-accent/40 bg-accent/15 text-accent" : "border-line bg-surface-2 text-muted"
            }`}
          >
            Co-op Quarantine: {params.peerQuarantineSync ? "ON" : "OFF"}
          </button>
          <button
            type="button"
            onClick={() => setMeshEnabled((v) => !v)}
            className={`rounded border px-2 py-0.5 text-[11px] ${
              meshEnabled ? "border-accent bg-accent text-accent-ink" : "border-line bg-surface-2 text-fg"
            }`}
          >
            {meshEnabled ? "Mesh Active" : "Mesh Off"}
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 rounded-panel border border-line bg-surface px-3 py-2 font-mono text-xs">
        <span className="inline-flex items-center gap-2 text-accent">
          <ShieldCheck className="size-4" />
          SIGILLUM (ᛪ) SHA-256 CAPSULE:
        </span>
        <span className="break-all text-fg">
          {tel.capsuleHash ? tel.capsuleHash : "UNSEALED — Awaiting Q5_SEALED coherence lock (D(t) ≤ 0.150)"}
        </span>
      </div>
      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="flex flex-col gap-4">
          <section className="overflow-hidden rounded-panel border border-line bg-surface">
            <div className="flex flex-wrap items-center gap-2 border-b border-line px-3 py-2">
              <span
                className={`inline-flex items-center gap-2 rounded-full px-3 py-1 font-mono text-xs ${
                  tripped ? "bg-danger text-fg" : "bg-accent text-accent-ink"
                }`}
              >
                <CircleDot className="size-3.5" aria-hidden />
                {tel.custody} · {tel.reason}
              </span>
              <span className="font-mono text-xs text-muted">
                C={tel.coherenceScore.toFixed(2)} · t {tel.t.toFixed(1)}h
              </span>
              <div className="ml-auto flex gap-2">
                <button
                  type="button"
                  onClick={() => setRunning((v) => !v)}
                  className="inline-flex h-10 items-center gap-2 rounded-lg bg-accent px-3 text-sm font-medium text-accent-ink"
                >
                  {running ? <Pause className="size-4" /> : <Play className="size-4" />}
                  {running ? "Pause" : "Run"}
                </button>
                <button
                  type="button"
                  onClick={() => applyScene(scene)}
                  className="inline-flex h-10 items-center gap-2 rounded-lg border border-line bg-surface-2 px-3 text-sm text-fg"
                >
                  <RotateCcw className="size-4" />
                  Reset
                </button>
              </div>
            </div>

            <canvas
              ref={canvasRef}
              className="block h-[min(64vh,580px)] w-full touch-none bg-bg"
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId);
                poke(e.clientX, e.clientY);
              }}
              onPointerMove={(e) => {
                if (e.buttons !== 1) return;
                poke(e.clientX, e.clientY);
              }}
              role="img"
              aria-label="Bioelectric-epigenetic lattice. Outer ring shows membrane voltage V_i; inner core shows slow epigenetic memory M_i."
            />

            <div className="flex flex-wrap items-center gap-3 border-t border-line px-3 py-2 text-xs text-muted">
              <Legend swatch="bg-accent" label="Hyperpolarized (-V / -M)" />
              <Legend swatch="bg-warn" label="Depolarized (+V / +M)" />
              <Legend swatch="bg-danger" label={`Severed (${tel.quarantinedCount})`} />
              <span className="font-mono">outer = Vᵢ · core = Mᵢ · edge = gᵢⱼ(ΔV)</span>
              <span className="ml-auto font-mono">
                {COLS}x{ROWS} · 4-neighbor
              </span>
            </div>
          </section>

          <Panel title="Bifurcation Stability Map (|h₀| vs λ₂) & Langer–Kramers Resonance">
            <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_290px]">
              <div>
                <canvas ref={phaseRef} className="h-40 w-full rounded-lg bg-bg" aria-hidden />
                <p className="mt-1.5 font-mono text-[11px] text-muted">
                  Dashed lines: |h_crit| ({Math.abs(tel.hCrit).toFixed(2)}) &amp; λ₂,crit ({tel.lambda2Crit.toFixed(3)}) · Teal dot: live tissue state
                </p>
              </div>
                            <div className="grid grid-cols-2 gap-2">
                <Readout
                  label="Kramers D / D_opt"
                  value={`${tel.dNoise.toFixed(3)} / ${tel.dOpt.toFixed(3)}`}
                  note={`SR ${(tel.srEfficiency * 100).toFixed(0)}% · τ_esc ${tel.tauEsc > 999 ? ">999h" : `${tel.tauEsc.toFixed(1)}h`}`}
                  hot={tel.srEfficiency < 0.35}
                />
                <Readout
                  label="Holographic C_holo"
                  value={`${tel.holoCoherence.toFixed(2)} · H=${tel.horizonRatio.toFixed(2)}`}
                  note={`R_signed ${tel.signedRecoverability.toFixed(2)}`}
                  hot={tel.horizonRatio > 1.0 || tel.signedRecoverability < params.tauRec}
                />
                <Readout
                  label="Restoration t½"
                  value={
                    tel.tHalfLife !== null
                      ? `${tel.tHalfLife.toFixed(2)}h`
                      : tel.mPeakError > 0.08
                        ? `${Math.round(tel.restorationProgress * 100)}%`
                        : "LOCKED"
                  }
                  note={`M_err ${tel.mError.toFixed(3)} / ${(tel.mPeakError * 0.5).toFixed(3)}`}
                  hot={tel.tHalfLife === null && tel.mPeakError > 0.08 && tel.t > 12}
                />
                <Readout
                  label="Cumulative ATP"
                  value={`${tel.atpEnergySpent.toFixed(2)} J*`}
                  note={`P_now ${tel.atpPowerNow.toFixed(3)} /h`}
                  hot={tel.atpMargin < 0}
                />
              </div>
            </div>
          </Panel>
        </div>

        <aside className="flex flex-col gap-3">
          <Panel title="CUC & Bifurcation Telemetry">
            <div className="grid grid-cols-2 gap-2">
              <Readout
                label="Spatial Drift D(t)"
                value={tel.drift.toFixed(3)}
                note={`gate <= ${params.driftGate.toFixed(2)}`}
                hot={tel.drift > params.driftGate}
              />
              <Readout
                label="Fiedler lambda2(L)"
                value={tel.lambda2.toFixed(3)}
                note={`crit ${tel.lambda2Crit.toFixed(3)}`}
                hot={tel.lambda2 < tel.lambda2Crit && scene !== "domains"}
              />
              <Readout
                label="ATP Margin"
                value={tel.atpMargin.toFixed(3)}
                note={`h_crit ${tel.hCrit.toFixed(2)}`}
                hot={tel.atpMargin < 0}
              />
              <Readout
                label="Phase Lock C_VM"
                value={tel.cvm.toFixed(2)}
                note={`QECC R(q) ${tel.recoverability.toFixed(2)}`}
                hot={tel.cvm < 0.5 || tel.signedRecoverability < params.tauRec}
              />
            </div>
            <canvas ref={sparkRef} className="mt-3 h-16 w-full" aria-hidden />
            <p className="mt-1 font-mono text-xs text-muted">teal D(t) · amber lambda2 · dashed D_gate</p>
            <Meter phase={tel.phase} amp={params.amp} />
          </Panel>

          <Panel title="Heka Actuation (Sia -> Hu -> Heka)">
            <div className="mb-2 flex items-center justify-between rounded-lg border border-line bg-bg px-2.5 py-1.5 font-mono text-[11px]">
              <span className="text-muted">STAGE:</span>
              <span className={tel.hekaStage === "IDLE" ? "text-muted" : "text-accent"}>
                {tel.hekaStage}
                {tel.presetRemaining > 0 ? ` (${tel.presetRemaining.toFixed(1)}s)` : ""}
              </span>
            </div>
            <div className="grid grid-cols-1 gap-1.5">
              {HEKA_ACTIONS.map((act) => {
                const active = tel.activePreset === act.id;
                return (
                  <button
                    key={act.id}
                    type="button"
                    onClick={() => triggerHeka(act.id)}
                    className={`flex items-center justify-between rounded-lg border px-3 py-2 text-left transition-colors ${
                      active
                        ? "border-accent bg-accent text-accent-ink"
                        : "border-line bg-surface-2 text-fg hover:border-accent"
                    }`}
                  >
                    <div>
                      <div className="flex items-center gap-1.5 text-xs font-medium">
                        {act.icon === "sun" && <Sun className="size-3.5" />}
                        {act.icon === "sparkles" && <Sparkles className="size-3.5" />}
                        {act.icon === "scissors" && <Scissors className="size-3.5" />}
                        <span>{act.label}</span>
                      </div>
                      <div className={`mt-0.5 text-[11px] ${active ? "text-accent-ink/85" : "text-muted"}`}>
                        {act.sub}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </Panel>

          <Panel title="Morphogenetic Scenarios">
            <div className="grid grid-cols-2 gap-2">
              {SCENES.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => applyScene(s.id)}
                  className={`h-10 rounded-lg border px-2 text-xs font-medium ${
                    scene === s.id
                      ? "border-accent bg-accent text-accent-ink"
                      : "border-line bg-surface-2 text-fg"
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>
            <p className="mt-2 text-xs leading-relaxed text-muted">
              {SCENES.find((s) => s.id === scene)?.hint}
            </p>
          </Panel>

          <Panel title="Interactive Pointer & Breaker">
            <div className="grid grid-cols-1 gap-1.5">
              <ToolButton
                active={tool === "lesion"}
                onClick={() => setTool("lesion")}
                icon={<Activity className="size-4" />}
                label="Lesion brush (depolarize V & M)"
              />
              <ToolButton
                active={tool === "structural"}
                onClick={() => setTool("structural")}
                icon={<Spline className="size-4" />}
                label="Paint structural target (V* = -0.95)"
              />
              <ToolButton
                active={tool === "regen"}
                onClick={() => setTool("regen")}
                icon={<Spline className="size-4" />}
                label="Paint regenerative target (V* = +0.95)"
              />
              <button
                type="button"
                onClick={() =>
                  setParams({ ...params, autoQuarantineClamp: !params.autoQuarantineClamp })
                }
                className={`mt-1 inline-flex h-10 items-center justify-between rounded-lg border px-3 font-mono text-xs ${
                  params.autoQuarantineClamp
                    ? "border-accent bg-accent/20 text-accent"
                    : "border-line bg-surface-2 text-muted"
                }`}
              >
                <span className="inline-flex items-center gap-2">
                  <ShieldAlert className="size-4" />
                  32-Rune Quarantine Clamp
                </span>
                <span>{params.autoQuarantineClamp ? "ARMED" : "OFF"}</span>
              </button>
            </div>
          </Panel>

          <Panel title="Biophysical Parameters">
            <Slider
              label="ATP Pump Bias h0"
              min={-0.5}
              max={0.0}
              step={0.01}
              value={params.h0}
              onChange={(h0) => setParams({ ...params, h0 })}
            />
            <Slider
              label="Circadian Amplitude A"
              min={0}
              max={0.6}
              step={0.01}
              value={params.amp}
              onChange={(amp) => setParams({ ...params, amp })}
            />
            <Slider
              label="Gap-Junction g_max"
              min={0}
              max={1.2}
              step={0.02}
              value={params.gMax}
              onChange={(gMax) => setParams({ ...params, gMax })}
            />
            <Slider
              label="Voltage Gate deltaVc"
              min={0.15}
              max={1.5}
              step={0.02}
              value={params.deltaVc}
              onChange={(deltaVc) => setParams({ ...params, deltaVc })}
            />
            <Slider
              label="Bioelectric Noise sigma_V"
              min={0}
              max={0.45}
              step={0.01}
              value={params.noiseV}
              onChange={(noiseV) => setParams({ ...params, noiseV })}
            />
          </Panel>
        </aside>
      </div>

      <section className="rounded-panel border border-line bg-surface px-4 py-3">
        <h2 className="font-mono text-xs tracking-wide text-accent">
          COUPLED FAST-SLOW EQUATIONS &amp; HOLOGRAPHIC / KRAMERS INVARIANTS (MODULES 9 &amp; 10)
        </h2>
        <p className="mt-2 font-mono text-xs leading-relaxed text-fg sm:text-sm">
          tau_V dV_i/dt = alpha V_i - beta V_i^3 + (h_0 + A cos(omega t)) + gamma M_i - sum L_ij(V)V_j + u_Heka + sigma_V eta_V
        </p>
        <p className="mt-1 font-mono text-xs leading-relaxed text-muted sm:text-sm">
          D_opt = Delta E_+ / ln(pi / (omega tau_0)) · C_holo(I|B) = 1 - min_gamma cut(gamma)/B_max · H(t) &lt;= 1.0
        </p>
      </section>
    </div>
  );
}

function Panel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="rounded-panel border border-line bg-surface px-3 py-3">
      <h2 className="mb-2 font-mono text-xs tracking-wide text-accent">{title}</h2>
      {children}
    </section>
  );
}

function Readout({
  label,
  value,
  note,
  hot,
}: {
  label: string;
  value: string;
  note: string;
  hot?: boolean;
}) {
  return (
    <div
      className={`rounded-lg border px-2 py-2 ${
        hot ? "border-danger bg-surface-2" : "border-line bg-bg"
      }`}
    >
      <div className="font-mono text-[11px] tracking-wide text-muted">{label}</div>
      <div className={`font-mono text-base font-medium ${hot ? "text-danger" : "text-fg"}`}>
        {value}
      </div>
      <div className="text-[11px] text-muted">{note}</div>
    </div>
  );
}

function Legend({ swatch, label }: { swatch: string; label: string }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className={`inline-block size-2.5 rounded-full ${swatch}`} />
      {label}
    </span>
  );
}

function ToolButton({
  active,
  onClick,
  icon,
  label,
}: {
  active: boolean;
  onClick: () => void;
  icon: ReactNode;
  label: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex h-10 items-center gap-2 rounded-lg border px-3 text-left text-xs ${
        active
          ? "border-accent bg-accent font-medium text-accent-ink"
          : "border-line bg-surface-2 text-fg"
      }`}
    >
      {icon}
      {label}
    </button>
  );
}

function Slider({
  label,
  min,
  max,
  step,
  value,
  onChange,
}: {
  label: string;
  min: number;
  max: number;
  step: number;
  value: number;
  onChange: (n: number) => void;
}) {
  return (
    <label className="mt-2 block">
      <span className="flex items-baseline justify-between text-xs text-muted">
        {label}
        <span className="font-mono text-fg">{value.toFixed(2)}</span>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="mt-1 h-8 w-full accent-accent"
      />
    </label>
  );
}

function Meter({ phase, amp }: { phase: number; amp: number }) {
  const x = (Math.cos(phase) + 1) / 2;
  return (
    <div className="mt-3">
      <div className="mb-1 flex justify-between font-mono text-xs text-muted">
        <span>24h Circadian ATP Carrier</span>
        <span>A = {amp.toFixed(2)}</span>
      </div>
      <div className="relative h-2 overflow-hidden rounded-full bg-bg">
        <div
          className="absolute inset-y-0 left-0 bg-accent"
          style={{ width: `${Math.round(x * 100)}%` }}
        />
      </div>
    </div>
  );
}
function paint(
  ctx: CanvasRenderingContext2D,
  sim: LatticeSim,
  w: number,
  h: number,
  seamSide: PeerSeamSide | null,
) {
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = "#081018";
  ctx.fillRect(0, 0, w, h);
  const pad = 18;
  const gw = w - pad * 2;
  const gh = h - pad * 2;
  const cw = gw / COLS;
  const ch = gh / ROWS;

  const pos = (x: number, y: number) => [pad + (x + 0.5) * cw, pad + (y + 0.5) * ch] as const;

  if (seamSide) {
    const seamX = seamSide === "right" ? w - pad + 4 : pad - 4;
    const pulse = 0.55 + 0.35 * Math.sin(sim.t * 5.0);
    ctx.save();
    ctx.strokeStyle =
      sim.custody === "Q_QUARANTINE"
        ? `rgba(239, 68, 68, ${pulse})`
        : `rgba(46, 196, 182, ${pulse})`;
    ctx.lineWidth = 3;
    ctx.shadowColor = sim.custody === "Q_QUARANTINE" ? "#ef4444" : "#2ec4b6";
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.moveTo(seamX, pad);
    ctx.lineTo(seamX, h - pad);
    ctx.stroke();
    ctx.restore();
  }

  ctx.lineWidth = Math.max(1, Math.min(cw, ch) * 0.16);
  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      const i = y * COLS + x;
      const [ax, ay] = pos(x, y);
      if (x + 1 < COLS) {
        const j = i + 1;
        const g = sim.conductance(i, j) / Math.max(0.001, sim.params.gMax);
        const [bx, by] = pos(x + 1, y);
        ctx.strokeStyle = `rgba(46, 196, 182, ${0.08 + g * 0.72})`;
        ctx.beginPath();
        ctx.moveTo(ax, ay);
        ctx.lineTo(bx, by);
        ctx.stroke();
      }
      if (y + 1 < ROWS) {
        const j = i + COLS;
        const g = sim.conductance(i, j) / Math.max(0.001, sim.params.gMax);
        const [bx, by] = pos(x, y + 1);
        ctx.strokeStyle = `rgba(46, 196, 182, ${0.08 + g * 0.72})`;
        ctx.beginPath();
        ctx.moveTo(ax, ay);
        ctx.lineTo(bx, by);
        ctx.stroke();
      }
    }
  }

  const r = Math.min(cw, ch) * 0.35;
  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      const i = y * COLS + x;
      const [cx, cy] = pos(x, y);
      ctx.beginPath();
      ctx.fillStyle = voltageColor(sim.V[i]);
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();

      if (sim.quarantined[i]) {
        ctx.beginPath();
        ctx.strokeStyle = "rgba(239, 68, 68, 0.9)";
        ctx.lineWidth = 1.6;
        ctx.arc(cx, cy, r + 2, 0, Math.PI * 2);
        ctx.stroke();
      }

      ctx.beginPath();
      ctx.fillStyle = voltageColor(sim.M[i]);
      ctx.arc(cx, cy, r * 0.42, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function paintPhase(
  canvas: HTMLCanvasElement | null,
  tel: Telemetry,
  params: LatticeParams,
) {
  if (!canvas) return;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const rect = canvas.getBoundingClientRect();
  const w = Math.max(1, rect.width);
  const h = Math.max(1, rect.height);
  if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) {
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
  }
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, w, h);

  const maxH = 0.55;
  const maxL = 0.35;
  const xCrit = Math.min(w - 8, Math.max(8, (Math.abs(tel.hCrit) / maxH) * w));
  const yCrit = h - Math.min(h - 8, Math.max(8, (tel.lambda2Crit / maxL) * h));

  ctx.fillStyle = "rgba(46, 196, 182, 0.10)";
  ctx.fillRect(xCrit, 0, w - xCrit, yCrit);

  ctx.fillStyle = "rgba(224, 82, 99, 0.08)";
  ctx.fillRect(0, 0, xCrit, h);
  ctx.fillRect(xCrit, yCrit, w - xCrit, h - yCrit);

  ctx.strokeStyle = "rgba(224, 160, 69, 0.65)";
  ctx.setLineDash([4, 4]);
  ctx.lineWidth = 1.25;
  ctx.beginPath();
  ctx.moveTo(xCrit, 0);
  ctx.lineTo(xCrit, h);
  ctx.moveTo(0, yCrit);
  ctx.lineTo(w, yCrit);
  ctx.stroke();
  ctx.setLineDash([]);

  const px = Math.min(w - 6, Math.max(6, (Math.abs(params.h0) / maxH) * w));
  const py = h - Math.min(h - 6, Math.max(6, (tel.lambda2 / maxL) * h));

  ctx.beginPath();
  ctx.fillStyle = tel.tripped ? "#e05263" : "#2ec4b6";
  ctx.arc(px, py, 5, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = "#e6edf3";
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

function voltageColor(v: number): string {
  const t = Math.max(0, Math.min(1, (v + 1) / 2));
  const hyper = new Array<number>(26, 168, 160);
  const mid = new Array<number>(28, 48, 62);
  const depol = new Array<number>(224, 160, 69);
  const c = t < 0.5 ? mix(hyper, mid, t / 0.5) : mix(mid, depol, (t - 0.5) / 0.5);
  return `rgb(${c[0]}, ${c[1]}, ${c[2]})`;
}

function mix(a: Array<number>, b: Array<number>, t: number): Array<number> {
  return new Array<number>(
    Math.round(a[0] + (b[0] - a[0]) * t),
    Math.round(a[1] + (b[1] - a[1]) * t),
    Math.round(a[2] + (b[2] - a[2]) * t),
  );
}

function paintSpark(
  canvas: HTMLCanvasElement | null,
  hist: Array<{ d: number; l: number }>,
  params: LatticeParams,
) {
  if (!canvas) return;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const rect = canvas.getBoundingClientRect();
  const w = Math.max(1, rect.width);
  const h = Math.max(1, rect.height);
  if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) {
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
  }
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, w, h);
  const gateY = h - (params.driftGate / 0.6) * h;
  ctx.strokeStyle = "rgba(138, 160, 173, 0.45)";
  ctx.setLineDash([3, 3]);
  ctx.beginPath();
  ctx.moveTo(0, gateY);
  ctx.lineTo(w, gateY);
  ctx.stroke();
  ctx.setLineDash([]);
  strokeSeries(ctx, hist.map((p) => p.d), w, h, 0.55, "#2ec4b6");
  strokeSeries(ctx, hist.map((p) => p.l), w, h, 1.6, "#e0a045");
}

function strokeSeries(
  ctx: CanvasRenderingContext2D,
  series: Array<number>,
  w: number,
  h: number,
  scale: number,
  color: string,
) {
  if (series.length < 2) return;
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  series.forEach((v, i) => {
    const x = (i / (series.length - 1)) * w;
    const y = h - Math.max(0, Math.min(1, v / scale)) * h;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.stroke();
}
