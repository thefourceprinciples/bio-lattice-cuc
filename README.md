# BIO-LATTICE // Coherence Under Constraint (`CUC-32`)

An interactive morphogenetic circuit workbench modeling coupled bioelectric–epigenetic tissue dynamics under **Coherence Under Constraint (CUC)**, `ClaimLedger` epistemic custody gates (`Q0` → `Q5`), `Lumen-Hoshi-CUC-32` signed rune telemetry, **Heka–Ma'at** operator actuation presets, **Multi-Sheet P2P (`BroadcastChannel`)** tissue coupling, and native **Web Crypto SHA-256 (`Sigillum ᛪ`)** capsule sealing.

**Live Workbench:** [`https://github.io`](https://thefourceprinciples.github.io/bio-lattice-cuc/)

---

## Core Mathematical & Biophysical Architecture

1. **Coupled Fast–Slow Bistable Dynamics (`src/lib/sim.ts`):**
   * **Fast Bioelectric Potential ($V_i(t)$):** $\tau_V \frac{dV_i}{dt} = \alpha V_i - \beta V_i^3 + \big(h_0 + A\cos(\omega t)\big) + \gamma M_i - \sum_j L_{ij}(V)V_j + u_{\text{Heka}}(i,t) + \sigma_V \eta_V$
   * **Slow Epigenetic Memory ($M_i(t)$):** $\tau_M \frac{dM_i}{dt} = \mu M_i - \nu M_i^3 + \kappa V_i + \sigma_M \eta_M$
   * **Voltage-Gated Connexin Gap Junctions:** $g_{ij}(\Delta V_{ij}) = \begin{cases} 0, & \text{if } i \text{ or } j \text{ is quarantined} \\ \dfrac{g_{\max}}{1 + \exp\big(k(|V_i - V_j| - \Delta V_c)\big)}, & \text{otherwise} \end{cases}$

2. **Analytical Bifurcation Thresholds:**
   * **Bioenergetic Saddle-Node Collapse ($h_{\text{crit}}$):** $h_{\text{crit}} = -\frac{2}{3\sqrt{3\beta}}\left(\alpha + \frac{\gamma\kappa}{|a_M|}\right)^{3/2}$
   * **Spatial Decoherence Threshold ($\lambda_{2,\text{crit}}$):** $\lambda_2(\mathbf{L}) > \lambda_{2,\text{crit}} = a_V + \frac{\gamma\kappa}{|a_M|}$

3. **CUC-32 `ClaimLedger` & Web Crypto SHA-256 Sealing:**
   * Enforces the drift gate $D(t) \le 0.150$ (`Tenebris ᛰ`), QECC holographic recoverability $R(q) \ge 0.50$ (`Nexus ᛡ`), mitochondrial ATP margin (`Energa ᚬ`), and cross-layer alignment `Harmonia ᛯ` ($H \ge 0.85$).
   * Seals verified `Q5_SEALED` states via `crypto.subtle.digest("SHA-256", ...)` (`Sigillum ᛪ`) and routes breached regimes to `Q_QUARANTINE` (`Algiz ᛉ`).

---

## Heka–Ma'at Actuation Loop (`docs/HEKA_MAAT_SPEC.md`)

Implements a closed three-stage operator control loop (**Sia** Diagnostic Sensing $\to$ **Hu** Command Formulation $\to$ **Heka** Physical Actuation) over a 4.5s window:

* **Ma'at Sustain Pump (`MAAT_SUSTAIN_PUMP`):** Injects a $+0.28$ metabolic bias toward target $V_i^*$, boosts gap-junction coupling by $1.3\times$, and restores settled nodes from quarantine.
* **Ren Resonant Lock (`REN_RESONANT_LOCK`):** Applies narrow-band harmonic forcing projected onto each cell's analytical 2D Fiedler eigenmode address (`eigenAddress[i]`) alongside direct attractor pull $0.65(V_i^* - V_i)$.
* **Knot-Sever Quarantine (`KNOT_SEVER_QUARANTINE`):** Zeroes out connexin conductances ($g_{ij} \to 0$) around nodes exceeding drift tolerance (`1.35 * driftGate`) or polarity inversion so localized shocks cannot cascade.

---

## Multi-Sheet P2P Mesh & Time-Series Telemetry (`src/lib/p2p.ts`)

* **Zero-Server Multi-Window Tissue Coupling (`BroadcastChannel("bio-lattice-cuc-32")`):** Open two side-by-side browser windows on the same origin to couple two $18 \times 12$ sheets edge-to-edge into a unified $36 \times 12$ tissue sheet via seam gap junctions $g_{ij}(\Delta V_{\text{peer}})$.
* **Glowing Seam Indicator & Global $Q_{\text{CUC}}$:** Automatically assigns `LEFT` and `RIGHT` seam roles, renders a pulsing cyan/red seam bar along the coupled canvas edge, computes a live combined **`GLOBAL Q_CUC`** coherence score across connected sheets, and enforces **Cooperative Quarantine Sync** (`Co-op Quarantine: ON`) if a peer trips into `Q_QUARANTINE`.
* **Live CSV & JSON Recorder:** Captures time-series snapshots (`t_hours`, `drift_Dt`, `fiedler_lambda2`, `coherence_C`, `peer_connected`, and `sigillum_sha256`) for one-click `.csv` or `.json` export from the workbench header.

### Testing Two Coupled Tissue Sheets
1. Open `https://github.io` in **Window A** (snap to the left half of your screen).
2. Open the same URL in a separate **Window B** (snap to the right half of your screen so both animation loops stay active at 60fps).
3. Verify the **`MULTI-SHEET P2P MESH`** banner reads **`COUPLED [LEFT/RIGHT SEAM]`** with a glowing seam bar along the shared canvas edge and a live **`GLOBAL Q_CUC`** readout.
4. Paint a lesion along the shared seam or trigger **`ATP collapse`** in one window to observe cross-window voltage diffusion and cooperative blast-radius quarantine clamping.

---

## Local Development

```bash
npm install
npm run dev
```

To build for production:

```bash
npm run build
```
