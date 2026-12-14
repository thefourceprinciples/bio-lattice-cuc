# BIO-LATTICE // Coherence Under Constraint (`CUC-32`)

An interactive morphogenetic circuit workbench modeling coupled bioelectric–epigenetic tissue dynamics under **Coherence Under Constraint (CUC)**, `ClaimLedger` epistemic custody gates (`Q0` → `Q5`), `Lumen-Hoshi-CUC-32` signed rune telemetry, **Heka–Ma'at** operator actuation presets, **Multi-Sheet P2P (`BroadcastChannel`)** tissue coupling, and native **Web Crypto SHA-256 (`Sigillum ᛪ`)** capsule sealing.

* **Live Workbench:** <a href="PROTO://thefourceprinciples.github.io/bio-lattice-cuc/"><code>thefourceprinciples.github.io/bio-lattice-cuc/</code></a>
* **Foundational Math Repository:** <a href="PROTO://GH_HOST/thefourceprinciples/fource-a-coherence-math"><code>thefourceprinciples/fource-a-coherence-math</code></a>
* **Clinical & Biophysical User Guide:** <a href="docs/CLINICAL_USER_GUIDE.md"><code>docs/CLINICAL_USER_GUIDE.md</code></a> — Physiological mappings, disease scenarios, diagnostic rune definitions, and clinical parallels.
* **Heka–Ma'at Architectural Specification:** <a href="docs/HEKA_MAAT_SPEC.md"><code>docs/HEKA_MAAT_SPEC.md</code></a> — Cosmological-to-dynamical mapping and the three-stage *Sia → Hu → Heka* actuation protocol.

---

## 1. Core Mathematical & Biophysical Architecture (`src/lib/sim.ts`)

1. **Coupled Fast–Slow Bistable Dynamics ($18 \times 12$, $N = 216$):**
   * **Fast Bioelectric Potential $V_i(t)$:**
     $$\tau_V \frac{dV_i}{dt} = \alpha V_i - \beta V_i^3 + \big(h_0 + A\cos(\omega t)\big) + \gamma M_i - \sum_j L_{ij}(V)V_j + u_{\text{Heka}}(i,t) + \sigma_V \eta_V$$
   * **Slow Epigenetic Memory $M_i(t)$:**
     $$\tau_M \frac{dM_i}{dt} = \mu M_i - \nu M_i^3 + \kappa V_i + \sigma_M \eta_M$$
   * **Voltage-Gated Connexin Gap Junctions:**
     $$g_{ij}(\Delta V_{ij}) = \begin{cases} 0, & \text{if } i \text{ or } j \text{ is quarantined} \\ \dfrac{g_{\max}}{1 + \exp\big(k(|V_i - V_j| - \Delta V_c)\big)}, & \text{otherwise} \end{cases}$$

2. **Analytical Bifurcation Thresholds:**
   * **Bioenergetic Saddle-Node Collapse $h_{\text{crit}}$:**
     $$h_{\text{crit}} = -\frac{2}{3\sqrt{3\beta}}\left(\alpha + \frac{\gamma\kappa}{|a_M|}\right)^{3/2}$$
   * **Spatial Decoherence Threshold $\lambda_{2,\text{crit}}$:**
     $$\lambda_2(\mathbf{L}) > \lambda_{2,\text{crit}} = a_V + \frac{\gamma\kappa}{|a_M|}$$

3. **CUC-32 `ClaimLedger` & Web Crypto SHA-256 Sealing:**
   * Enforces the drift gate $D(t) \le 0.150$ (`Tenebris ᛰ`), 4-quadrant QECC recoverability $R(q) \ge 0.50$ (`Nexus ᛡ`), mitochondrial ATP margin (`Energa ᚬ`), and cross-layer alignment `Harmonia ᛯ` ($H \ge 0.85$).
   * Seals verified `Q5_SEALED` states via `crypto.subtle.digest("SHA-256", ...)` (`Sigillum ᛪ`) and routes breached regimes to `Q_QUARANTINE` (`Algiz ᛉ`).

---

## 2. Heka–Ma'at Actuation Loop (`Sia → Hu → Heka`)

Each operator intervention executes a closed 4.5-second control cycle (**Sia** Diagnostic Sensing $\to$ **Hu** Command Formulation $\to$ **Heka** Physical Actuation):

| Preset | Biophysical & Clinical Mechanism | Primary Use Case |
| :--- | :--- | :--- |
| **Ma'at Sustain Pump** (`MAAT_SUSTAIN_PUMP`) | Injects $+0.28$ metabolic hyperpolarizing bias toward $V_i^*$, boosts gap-junction coupling by $1.3\times$, and restores settled cells. | Rescuing **ATP collapse** and accelerating slow wound closure. |
| **Ren Resonant Lock** (`REN_RESONANT_LOCK`) | Applies narrow-band harmonic entrainment matched to the lattice's 2D Fiedler eigenmode (`eigenAddress[i]`) plus attractor pull. | Breaking stubborn **Epigenetic lag (`memory`)** via frequency-matched electroceutical pacing. |
| **Knot-Sever Quarantine** (`KNOT_SEVER_QUARANTINE`) | Zeroes out connexin conductances ($g_{ij} \to 0$) around cells exceeding `1.35 * driftGate` or polarity inversion. | Containing runaway focal lesions before they trigger global `Q_QUARANTINE`. |
---

## 3. Multi-Sheet P2P Mesh & Time-Series Telemetry (`src/lib/p2p.ts`)

* **Zero-Server Multi-Window Organ Coupling (`BroadcastChannel("bio-lattice-cuc-32")`):** Open two side-by-side browser windows on the same origin to couple two $18 \times 12$ sheets edge-to-edge into a unified $36 \times 12$ tissue sheet via seam gap junctions $g_{ij}(\Delta V_{\text{peer}})$.
* **Glowing Seam Indicator & Global $Q_{\text{CUC}}$:** Automatically assigns `LEFT` and `RIGHT` seam roles, renders a pulsing cyan/red seam bar along the coupled canvas edge, and computes a live combined **`GLOBAL Q_CUC`** coherence score across connected windows.
* **Mesh Governance Toggles:**
  * **`Broadcast Heka` (`OFF` / `ON`):** Keep `OFF` to study physical ion-channel wave propagation across the seam, or toggle `ON` to fire Heka actuation presets across all coupled windows simultaneously.
  * **`Co-op Quarantine` (`ON` / `OFF`):** Gates off seam conductance and triggers a blast-radius quarantine alert if a connected peer trips into `Q_QUARANTINE`.
* **Live CSV & JSON Recorder:** Logs longitudinal telemetry (`t_hours`, `drift_Dt`, `fiedler_lambda2`, `atp_margin`, `phase_lock_cvm`, `coherence_C`, `peer_connected`, and `sigillum_sha256`) for one-click `.csv` or `.json` download.

### Testing Two Coupled Tissue Sheets
1. Open <a href="PROTO://thefourceprinciples.github.io/bio-lattice-cuc/"><code>thefourceprinciples.github.io/bio-lattice-cuc/</code></a> in **Window A** (snap left).
2. Open the same URL in a separate **Window B** (snap right so both animation loops stay active at 60fps).
3. Verify the **`MULTI-SHEET P2P MESH`** banner reads **`COUPLED [LEFT/RIGHT SEAM]`** with a glowing seam bar along the shared canvas edge and a live **`GLOBAL Q_CUC`** readout.
4. Paint a lesion along the shared seam or trigger **`ATP collapse`** in one window to observe cross-window voltage diffusion and cooperative quarantine clamping.

---

## 4. Repository Structure & Local Development

* <a href="docs/CLINICAL_USER_GUIDE.md"><code>docs/CLINICAL_USER_GUIDE.md</code></a> — Clinical & physiological interpretation guide
* <a href="docs/HEKA_MAAT_SPEC.md"><code>docs/HEKA_MAAT_SPEC.md</code></a> — Heka–Ma'at cosmological & control specification
* <a href="src/components/LatticeBench.tsx"><code>src/components/LatticeBench.tsx</code></a> — Interactive canvas, HUD, Heka controls & mesh bar
* <a href="src/lib/sim.ts"><code>src/lib/sim.ts</code></a> — Coupled fast–slow PDE solver, Fiedler $\lambda_2$ & SHA-256 Sigillum
* <a href="src/lib/p2p.ts"><code>src/lib/p2p.ts</code></a> — `BroadcastChannel` multi-sheet bridge & CSV/JSON recorder

```bash
npm install
npm run dev
```

```bash
npm run build
```
