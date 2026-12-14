# BIO-LATTICE // CUC-32: Clinical & Biophysical User Guide
**Repository:** `thefourceprinciples/bio-lattice-cuc`  
**Live Workbench:** `https://github.io`  

---

## 1. Purpose & Clinical Translation Overview
`BIO-LATTICE // CUC-32` models an $18 \times 12$ ($N = 216$) multicellular epithelial or excitable tissue sheet where **fast bioelectric signaling ($V_i$)** and **slow epigenetic/transcriptional memory ($M_i$)** are bidirectionally coupled across **voltage-gated connexin gap junctions ($g_{ij}$)**.

In regenerative medicine, cardiology, and neuromodulation, tissue health depends on maintaining **spatial and cross-layer coherence under metabolic and topological constraints**—preventing localized injuries or ATP depletion from cascading into chronic depolarization, fibrosis, or arrhythmia.

---

## 2. Core Biophysical Variables & Canvas Visuals

| Workbench Element | Mathematical Symbol | Real-World Physiological Equivalent | Clinical Interpretation |
| :--- | :--- | :--- | :--- |
| **Outer Cell Ring** *(Teal vs. Amber)* | $V_i(t) \in [-1.6, 1.6]$ | **Transmembrane Resting Potential ($V_{\text{mem}}$)** | **Teal ($-0.95$):** Healthy, quiescent hyperpolarized cells ($V_{\text{mem}} \approx -70\text{ mV}$). **Amber ($+0.95$):** Depolarized cells ($V_{\text{mem}} \approx -10\text{ to }-20\text{ mV}$) associated with acute wounding, proliferation, or ischemia. |
| **Inner Cell Core** *(Teal vs. Amber)* | $M_i(t) \in [-1.6, 1.6]$ | **Epigenetic & Chromatin State / Gene-Regulatory Memory** | Slow transcriptional commitment ($\tau_M = 22.0\text{h}$). Reflects histone acetylation/methylation and ion-channel expression profiles that lock in tissue identity long after an electrical stimulus ends. |
| **Connecting Bonds** *(Line Opacity)* | $g_{ij}(\Delta V_{ij})$ | **Connexin Gap Junctions (e.g., Cx43)** | Intercellular cytoplasmic channels passing ions and small signaling molecules. High opacity = open electrical syncytium; faded/absent = voltage-gated closure isolating damaged neighbors. |
| **Red Ring Around Cell** | `quarantined[i] = 1` | **Senescent / Isolated Boundary Zone** | Cells whose gap junctions have completely closed ($g_{ij} = 0$) to contain severe metabolic or ionic toxicity (the "bystander protection" mechanism). |
| **Circadian Carrier Bar** | $h_0 + A\cos(\omega t)$ | **24-Hour Mitochondrial ATP & Diurnal Ion-Pump Rhythm** | Daily oscillation in $\text{Na}^+/\text{K}^+$-ATPase and $\text{H}^+$-V-ATPase pump activity that provides periodic stochastic-resonance "ratchet" energy to push borderline cells back to health. |

---

## 3. Morphogenetic Scenarios (Clinical Disease Models)

### 1. Quiet Sheet (`sheet`)
* **Physiological State:** Intact, quiescent adult epithelium with uniform hyperpolarization ($V_i \approx M_i \approx -0.95$) and open gap-junction coupling.
* **Clinical Parallel:** **Homeostatic Tissue Baseline.** Drift $D(t)$ stays well below the `0.150` threshold, advancing the custody state to `Q5_SEALED` and minting an immutable SHA-256 `Sigillum` (`ᛪ`) health record.

### 2. Lesion Ratchet (`wound`)
* **Physiological State:** A circular central patch of cells is acutely depolarized ($V = +0.92, M = +0.85$), mimicking a **punch-biopsy wound, focal burn, or ischemic micro-infarct**.
* **Clinical Parallel:** **Endogenous Wound-Healing Current & Circadian Repair.** Healthy surrounding tissue pulls on the wound border via gap junctions while the 24-hour circadian ATP oscillation ($A\cos(\omega t)$) gradually ratchets border cells back across the bistable threshold.

### 3. Two Domains (`domains`)
* **Physiological State:** Left half hyperpolarized ($V^* = -0.95$) and right half depolarized ($V^* = +0.95$), separated by a sharp voltage-gated boundary where $\Delta V > \Delta V_c$ pinches connexins shut.
* **Clinical Parallel:** **Morphogenetic Compartments & Blastema Interfaces.** During limb regeneration or embryogenesis, tissues maintain distinct bioelectric compartments (e.g., anterior vs. posterior, or structural stump vs. proliferative blastema) without blurring their boundary.

### 4. Epigenetic Lag (`memory`)
* **Physiological State:** Membrane voltage target $V^*$ is healthy ($-0.95$), but a focal cluster retains locked-in depolarized slow memory ($M = +0.92$), which continuously pulls $V_i$ back toward depolarization.
* **Clinical Parallel:** **Chronic Non-Healing Wounds, Fibrosis & Epigenetic Scarring.** Even after acute trauma resolves, cells trapped in an inflammatory or pro-fibrotic chromatin state can drag local bioelectricity back into pathology unless sustained hyperpolarizing drive rewrites $M_i$.

### 5. ATP Collapse (`atp_collapse`)
* **Physiological State:** Baseline metabolic pump drive drops ($h_0 = -0.05$, amplitude $A = 0.04$), pushing $|h_0| < |h_{\text{crit}}|$ so `ATP Margin` turns negative.
* **Clinical Parallel:** **Metabolic Ischemia, Hypoxia & Mitochondrial Failure.** When cellular ATP falls below the critical saddle-node threshold ($h_{\text{crit}}$), $\text{Na}^+/\text{K}^+$ pumps fail, resting potential collapses globally, and the entire tissue sheet slides into depolarized drift.
---

## 4. Telemetry Readouts & 32-Rune Diagnostic Flags

### Telemetry Strip
* **Spatial Drift $D(t)$ (`gate <= 0.15`):** Mean squared deviation of $(V_i, M_i)$ from target tissue pattern. Clinically analogous to **lesion burden / electrophysiological dispersion**.
* **Fiedler Connectivity $\lambda_2(\mathbf{L})$ (`crit`):** Algebraic connectivity of the gap-junction graph Laplacian. Clinically analogous to **myocardial or epithelial conduction reserve**; if $\lambda_2 < \lambda_{2,\text{crit}}$, electrical waves fragment and reentry/decoherence occurs.
* **ATP Margin ($|h_0| - |h_{\text{crit}}|$):** Bioenergetic safety reserve above saddle-node collapse. Negative values indicate **energetic crisis / hypoxia**.
* **Phase Lock $C_{VM}$ & QECC Recoverability $R(q)$:**
  * $C_{VM} \in [-1, 1]$ measures whether fast membrane voltage ($V$) and slow gene memory ($M$) agree across the sheet.
  * $R(q) \in \{0, 0.25, 0.50, 0.75, 1.00\}$ checks how many of the **4 tissue quadrants** remain within healthy drift bounds—analogous to **multi-lead regional organ viability**.

### Top-Right Diagnostic Runes (Circuit Breakers)
* **ᛰ `Tenebris` (Drift Gate):** Trips red when $D(t) > 0.150$ (**Active Tissue Injury**).
* **ᛯ `Harmonia` (Cross-Layer Sync):** Green when bioelectric–epigenetic alignment $H \ge 0.85$ (**Phenotypic Stability**).
* **ᛡ `Nexus` (Regional Reserve):** Trips red when $R(q) < 0.50$ (**Multi-Quadrant Decompensation**).
* **ᛉ `Algiz` (Homeostatic Breaker):** Trips red into `Q_QUARANTINE` whenever any safety gate fails (**Systemic Quarantine Alert**).
* **ᚬ `Energa` (Metabolic Reserve):** Trips red when `ATP Margin < 0` (**Mitochondrial / Pump Deficit**).
* **ᛪ `Sigillum` (SHA-256 Capsule):** Lights teal once all invariants hold for 28 consecutive frames (`Q5_SEALED`), minting a tamper-evident **cryptographic health certificate**.

---

## 5. Heka Actuation Presets (Clinical Interventions)

Each intervention executes a 4.5-second closed-loop cycle: **`SIA_SENSING`** (diagnostic readout) $\to$ **`HU_COMMAND`** (dose/waveform calculation) $\to$ **`HEKA_ACTUATION`** (physical delivery).

| Preset Button | Biophysical Mechanism | Real-World Medical & Clinical Practice | When to Use |
| :--- | :--- | :--- | :--- |
| **Ma'at Sustain Pump** | Injects $+0.28$ metabolic hyperpolarizing bias, boosts gap-junction coupling by $1.3\times$, and releases settled cells from quarantine. | **Metabolic Support & Gap-Junction Enhancers** *(e.g., ATP/oxygen restoration, rotigaptide/danegaptide Cx43 enhancers, or DC microcurrent wound therapy).* | Use during **ATP collapse** or slow wound healing to restore pump margin and reopen intercellular communication. |
| **Ren Resonant Lock** | Applies low-amplitude harmonic entrainment matched to the lattice's 2D Fiedler eigenmode (`eigenAddress[i]`) plus direct attractor pull. | **Frequency-Matched Electroceuticals** *(Cardiac Resynchronization Therapy [CRT], phase-locked tACS/DBS neuromodulation, and patterned optogenetic ion-channel pacing).* | Use on **Epigenetic lag (`memory`)** or deep lesions to phase-lock $V_i$ cleanly until slow chromatin memory $M_i$ rewrites itself. |
| **Knot-Sever Quarantine** | Zeroes out gap-junction conductances ($g_{ij} \to 0$) around severely drifted cells (`quarantined[i] = 1`). | **Surgical Debridement, Cryo/RF Ablation & Pharmacological Uncoupling** *(e.g., heptanol/carbenoxolone gap-junction blockers isolating an arrhythmic focus or necrotic core).* | Use when a rapidly expanding lesion threatens to drag healthy surrounding tissue into `Q_QUARANTINE`. |
---

## 6. Interactive Pointer Tools & Biophysical Sliders

* **Lesion Brush:** Simulates focal trauma, electrical burn, or acute ischemia by depolarizing a disk of cells ($V = +0.98, M = +0.85$).
* **Paint Structural Target ($V^* = -0.95$):** Re-programs local tissue identity toward quiescent adult structure (analogous to **pro-differentiation morphogen signaling**).
* **Paint Regenerative Target ($V^* = +0.95$):** Re-programs local tissue identity toward active growth/regeneration (analogous to **blastema induction**).
* **32-Rune Quarantine Clamp (`autoQuarantineClamp`):** Automated homeostatic reflex that boosts hyperpolarizing pump drive by $+0.35$ whenever `Q_QUARANTINE` trips.
* **Parameter Sliders:**
  * **ATP Pump Bias ($h_0$):** Baseline $\text{Na}^+/\text{K}^+$-ATPase hyperpolarizing current.
  * **Circadian Amplitude ($A$):** Strength of diurnal metabolic oscillation.
  * **Gap-Junction $g_{\max}$:** Peak connexin channel density/conductance.
  * **Voltage Gate $\Delta V_c$:** Voltage-difference threshold at which connexin channels pinch shut.
  * **Bioelectric Noise $\sigma_V$:** Thermal and stochastic ion-channel gating noise.

---

## 7. Multi-Sheet P2P Mesh & Time-Series Telemetry (`src/lib/p2p.ts`)

### Multi-Window Organ Coupling (`BroadcastChannel`)
* **Clinical Parallel:** **Coupled Tissue Grafts, Donor–Host Engraftment, or Multi-Chamber Organoids.**
* Opening two side-by-side browser windows connects two $18 \times 12$ tissue sheets edge-to-edge (`LEFT` and `RIGHT` seams) via voltage-gated gap junctions $g_{ij}(\Delta V_{\text{peer}})$ and computes a combined **`GLOBAL Q_CUC`** organ coherence index:
  * **`Broadcast Heka: OFF` (Default):** Local interventions propagate *physically* across the shared seam via ion diffusion—testing whether a healthy donor graft can rescue a damaged neighbor.
  * **`Broadcast Heka: ON`:** Simulates a **systemic endocrine or whole-body field intervention**, triggering `Sia → Hu → Heka` across all connected sheets simultaneously.
  * **`Co-op Quarantine: ON`:** Simulates **systemic inflammatory/sepsis containment**—if one sheet enters `Q_QUARANTINE`, the coupled sheet gates off seam conduction and flags a blast-radius alert until both sheets stabilize.

### CSV & JSON Clinical Time-Series Export
* Clicking **CSV** or **JSON** exports the longitudinal trajectory (`t_hours`, `drift_Dt`, `fiedler_lambda2`, `atp_margin`, `phase_lock_cvm`, `coherence_C`, `peer_connected`, and `sigillum_sha256`) for external plotting, phase-plane analysis, or reproducible verification.
