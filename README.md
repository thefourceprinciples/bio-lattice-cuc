# Coherence Mathematics (`fource-a-coherence-math`)

**Constrained Relational Persistence, Basin Equivalence, and Typed Claim Verification (Fource-A Curriculum & Engine)**

[![DOI](PROTO://zenodo.org/badge/github/1490625821.svg)](PROTO://doi.org/10.5281/zenodo.25031401)

**Status:** `DOI: 10.5281/zenodo.25031401` &bull; `CI & Provenance: 29/29 Passing` &bull; `Preprints: Papers I–III (LaTeX)` &bull; `License: AGPL-3.0`

<blockquote>
  <strong>Live Interactive Playgrounds:</strong><br>
  &bull; <strong>Core Algebra &amp; Sheaf Playground:</strong> Visit <a href="PROTO://thefourceprinciples.github.io/fource-a-coherence-math/"><code>thefourceprinciples.github.io/fource-a-coherence-math/</code></a> to test constrained operator clipping (&star;<sub>K</sub>), tropical min-plus shortest paths (A*), and sheaf overlap obstruction gluing.<br>
  &bull; <strong>Morphogenetic Bio-Lattice Workbench (Modules 9 &amp; 10):</strong> Visit <a href="PROTO://thefourceprinciples.github.io/bio-lattice-cuc/"><code>thefourceprinciples.github.io/bio-lattice-cuc/</code></a> (<a href="PROTO://GH_HOST/thefourceprinciples/bio-lattice-cuc">repository</a>) to simulate coupled fast&ndash;slow bioelectric&ndash;epigenetic tissue sheets, Heka&ndash;Ma&rsquo;at phase-locking, and multi-window P2P seam coupling.
</blockquote>

---

## Overview
Classical algebra begins with pointwise equality ($x = y$) and assumes flat, lossless, unconstrained operations. **Coherence Mathematics (Fource-A)** generalizes classical algebra for systems governed by active constraints, boundary saturation, path dependence, and multi-lens observation.

In this framework, classical equality emerges as the zero-width basin limit of **Basin Equivalence** ($x \sim_K y$), where distinct states settle into the same coherent identity-region under constraint regime $K$.

### Core Operator Kernel (*Compose. Constrain. Stabilize.*)
$$x \star_K y = R_K\!\left(\Pi_K(m(x, y))\right)$$
* **$m(x, y)$**: Raw, unconstrained coupling.
* **$\Pi_K$**: Constraint projection into the admissible region $F(K)$.
* **$R_K$**: Stabilization flow into a local attractor basin.

---

## Repository Map

### 1. Academic Preprints, Benchmarks & Falsification Protocol
* <a href="paper/PAPER_01_PREPRINT.tex"><code>paper/PAPER_01_PREPRINT.tex</code></a> &mdash; <strong>Paper I:</strong> <em>Constrained Relational Persistence: Toward an Operational Algebra of Structural Survival Under Transformation</em> (auto-compiled to PDF via GitHub Actions).
* <a href="paper/PAPER_02_PREPRINT.tex"><code>paper/PAPER_02_PREPRINT.tex</code></a> &mdash; <strong>Paper II:</strong> <em>Cross-Domain Benchmarks of Constrained Relational Persistence Across Dynamical, Network, and Cellular Systems</em> (auto-compiled to PDF via GitHub Actions).
* <a href="paper/PAPER_03_PREPRINT.tex"><code>paper/PAPER_03_PREPRINT.tex</code></a> &mdash; <strong>Paper III:</strong> <em>Epistemic Invariance vs. Ontic Structural Realism: Bounding Ontology Under Constrained Relational Persistence</em> (auto-compiled to PDF via GitHub Actions).
* <a href="docs/PAPER_02_BENCHMARKS.md"><code>docs/PAPER_02_BENCHMARKS.md</code></a> &mdash; OSF Preregistration Protocol, null-reconstruction controls ($H_0$), and turnover horizon notes.
* <a href="docs/CALIBRATION_AUDIT_LOG.md"><code>docs/CALIBRATION_AUDIT_LOG.md</code></a> &mdash; Transparent fail-state and parameter calibration log (<strong>CAL-01&ndash;CAL-05</strong>).
* <a href="docs/FOURCE_KILL_BOX.md"><code>docs/FOURCE_KILL_BOX.md</code></a> &mdash; Explicit falsification criteria (<strong>F1&ndash;F6</strong>) and AI collaboration / SAR controls.
* <a href="docs/RELEASE_CHECKLIST.md"><code>docs/RELEASE_CHECKLIST.md</code></a> &mdash; Zenodo DOI minting, OSF registration, and arXiv submission guide.
* <a href="CITATION.cff"><code>CITATION.cff</code></a> &mdash; Machine-readable APA and BibTeX citation metadata.

### 2. Self-Contained Reference Curriculum & Problem Sets (`MATH 240` Draft Syllabus)
* <a href="curriculum/syllabus.md"><code>curriculum/syllabus.md</code></a> &mdash; Master syllabus &amp; side-by-side mapping against standard college algebra.
* <a href="curriculum/module_01_basins.md">Module 1: From Pointwise Equality to Coherence Basins</a>
* <a href="curriculum/module_02_operator_kernel.md">Module 2: The Constrained Operator Kernel (&star;<sub>K</sub>)</a>
* Module 3: Constraint-Relative Identity, Inverses, and Hysteresis</a>
* <a href="curriculum/module_04_boundaries_dynamics.md">Module 4: Inequalities, Boundaries, and Projected Dynamics</a>
* <a href="curriculum/module_05_tropical_paths.md">Module 5: Monomials, Tropical Semirings, and Path Algebra</a>
* <a href="curriculum/module_06_morphisms_functors.md">Module 6: Morphisms, Functors, and Controlled Aperture</a>
* <a href="curriculum/module_07_sheaves_obstructions.md">Module 7: Systems of Equations as Sheaves, Stacks, and Obstructions</a>
* <a href="curriculum/module_08_claim_calculus.md">Module 8: Computational Lab &mdash; Typed Claim Calculus &amp; Cryptographic Ledger</a>
* <a href="docs/SOLUTIONS_MANUAL.md"><code>docs/SOLUTIONS_MANUAL.md</code></a> &mdash; Complete analytical and computational solutions for Problem Sets 1&ndash;8.

### 3. Reference Python Engine & Cryptographic Ledger (`src/coherence_math/`)
* <strong><code>kernel.py</code></strong> &mdash; Constrained operator &star;<sub>K</sub>, basin equivalence, 53.67% associativity audit, and sufficient-statistic monoid restoration.
* <strong><code>tropical.py</code></strong> &mdash; Multiplicative-to-additive distortion isomorphism $E(c) = -\log c$, min-plus matrix closure $A^*$, and weighted geometric coherence $G_w(x)$.
* <strong><code>dynamics.py</code></strong> &mdash; Projected Dynamical Systems ($\dot{x} = \Pi_K(x, -\nabla E(x))$), Moreau cone decomposition, Variational Inequalities, and Control Barrier Functions (CBFs).
* <strong><code>sheaf.py</code></strong> &mdash; Graded morphisms, &Ccaron;ech overlap gluing, stack triple-overlap cocycles (&Omega;<sub>ijk</sub>), <code>ObstructionLedger</code>, and Selmer cubic local-to-global audit.
* <strong><code>ledger.py</code></strong> &mdash; Event-sourced SQLite Typed Claim Calculus enforcing the <strong>Non-Promotion Law</strong> with SHA-256 parent-hash chaining.
* <strong><code>benchmarks.py</code></strong> &mdash; Cross-domain preregistered sweeps (Kuramoto turnover, dynamic graph replacement, Rule 110 glider CA, and bimodal sheaf cover).
* <a href="examples/algebra_vs_fource.py"><code>examples/algebra_vs_fource.py</code></a> &mdash; Runnable capstone demonstration contrasting classical algebra against Fource-A.
* **`self_model.py`** — Closed-loop recursive self-monitoring (`SelfCoherenceMonitor`) measuring internal discrepancy $\Delta_{\text{self}}$ under Kill Box F6 restraint.
* **`guardrail.py`** — Runtime anti-hallucination filter (`CoherenceGuardrail`) enforcing witness carriers and $\Delta_{\text{self}}$ checks before output delivery.
* [`examples/ai_guardrail_demo.py`](examples/ai_guardrail_demo.py) — Runnable CLI audit demonstrating `CoherenceGuardrail` filtering AI metacognition claims in real time.
* <a href="PROVENANCE.sha256"><code>PROVENANCE.sha256</code></a> &mdash; Automated cryptographic checksum manifest updated on every commit.

### 4. Companion Morphogenetic Simulation (`bio-lattice-cuc` — Modules 9 & 10)
* <a href="PROTO://GH_HOST/thefourceprinciples/bio-lattice-cuc"><strong><code>thefourceprinciples/bio-lattice-cuc</code></strong></a> (<a href="PROTO://thefourceprinciples.github.io/bio-lattice-cuc/">Live Workbench</a>) &mdash; Interactive browser PDE solver and `Lumen-Hoshi-CUC-32` telemetry workbench applying CUC invariants ($D(t) \le 0.150$, Fiedler $\lambda_2(\mathbf{L}) > \lambda_{2,\text{crit}}$, saddle-node threshold $h_{\text{crit}}$, and 4-quadrant QECC recoverability) to a coupled $18 \times 12$ bioelectric&ndash;epigenetic tissue lattice with Web Crypto SHA-256 `Sigillum` sealing, Heka&ndash;Ma&rsquo;at operator actuation presets, and zero-server `BroadcastChannel` multi-window tissue coupling (<a href="PROTO://GH_HOST/thefourceprinciples/bio-lattice-cuc/blob/main/docs/CLINICAL_USER_GUIDE.md">Clinical Guide</a> &bull; <a href="PROTO://GH_HOST/thefourceprinciples/bio-lattice-cuc/blob/main/docs/HEKA_MAAT_SPEC.md">Heka&ndash;Ma&rsquo;at Spec</a>).
