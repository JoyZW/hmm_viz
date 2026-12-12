# Crooked Casino HMM Explorer

- **App:** https://hmm-viz.vercel.app/#tab=how&pf=0.5&fb=0.05&bf=0.2&hf=0.5&hb=0.1&t1=TTH&seed=2016&n=500
- **Design brief:** [SPEC.md](SPEC.md) · **Vocabulary:** [CONTEXT.md](CONTEXT.md)
- **License:** [MIT](LICENSE)

A static, browser-based teaching tool for hidden Markov models (HMMs). A dealer tosses a coin that is either Fair (F) or Biased (B) and occasionally, secretly, swaps it; we see only the tosses. The app answers the three classic HMM questions about those tosses, first by brute force and then with the efficient trellis algorithms, and shows why the naive way of computing them breaks on long sequences.

**Who it is for:** students meeting HMMs for the first time (for example in an introductory statistical computing course), and instructors who want a live demo to go with the lecture. You need nothing beyond a browser: no install, no account, no code. Every number the app shows can be checked by hand on the short examples.

- **How HMMs work** (1–4 tosses): enumeration table → the three questions, answered by brute force.
- **Speeding it up** (same tosses): the three questions answered by the trellis passes — forward (Q1), forward + backward (Q2), Viterbi + backtrack (Q3) — each checked against brute force.
- **Posterior vs Viterbi path** (1–5000 tosses): “which coin at each toss?”, with a reading guide.
- **Long sequences** (same tosses): the precision comparison drawn — how small the numbers get against the smallest double, where naive breaks, and what rescaled / log-space store instead — plus the table.

## Using the app

Open the [app link](https://hmm-viz.vercel.app/#tab=how&pf=0.5&fb=0.05&bf=0.2&hf=0.5&hb=0.1&t1=TTH&seed=2016&n=500). It starts on the lecture example: tosses **T T H**, a fair coin (P(H) = 0.5), a biased coin that lands Tails 90% of the time (P(H | B) = 0.1), and a dealer who swaps rarely (P(F→B) = 0.05, P(B→F) = 0.20).

1. **Set the model (left sidebar).** Five sliders with numeric inputs: P(start F), P(F→B), P(B→F), P(H | F), P(H | B). Their complements are shown next to each one. Any change recomputes every tab at once. "Reset to lecture defaults" restores the parameters and the T T H example.
2. **How HMMs work.** Type 1–4 tosses (e.g. `TTH`). Press **Next** (or Space / →) to fill the enumeration table one coin path at a time; each row is traced on the trellis with its product of "transition · emission" factors. Stage 2 then answers the three questions from the table: the likelihood (add all rows), the posterior at a chosen toss (rows with B there, divided by the sum), and the Viterbi path (the largest row).
3. **Speeding it up.** Pick a question (Q1 likelihood, Q2 posterior, Q3 Viterbi path) and step through the trellis node by node. The equation for the current node is shown with the lecture's numbers plugged in, the value table fills in below, and the final answer gets a ✓ by comparing it with the enumeration table from step 2.
4. **Posterior vs Viterbi path.** Simulate up to 5000 tosses (length, seed, "New seed", "Simulate"), paste your own sequence, or press "Lecture 20-toss example". The chart shows P(B | tosses) at each toss as a line and the Viterbi path as a step line. Shading marks tosses where the two disagree. For simulated data, the agreement of the Viterbi path with the true coin is reported. Drag to zoom.
5. **Long sequences.** For the same tosses, compare the naive, rescaled and log-space versions of the algorithms. The chart shows how fast the raw probabilities shrink towards the smallest representable double, and where naive arithmetic underflows to 0 and its posteriors become NaN. "Try n = 2000" shows a case where naive fails.

The address bar always holds the current state (tab, parameters, sequences), so copying the URL shares exactly what you are looking at.

## Statistical methods

The model is a two-state HMM with states F and B, observations H and T, starting probabilities π, transition matrix A and emission probabilities b.

| Question | Brute force (tab 1) | Efficient algorithm (tabs 2–4) |
|---|---|---|
| Likelihood Pr(tosses) | sum the joint probability Pr(q, tosses) over all 2ⁿ coin paths q | **forward algorithm**: αₜ(s) = [Σᵣ αₜ₋₁(r) A(r, s)] b(s, xₜ), Pr(tosses) = Σₛ αₙ(s) |
| Posterior P(coin at t = B \| tosses) | sum the rows with B at toss t, divide by the likelihood | **forward–backward**: αₜ(B) βₜ(B) / Pr(tosses) |
| Viterbi path argmax_q Pr(q, tosses) | the largest row | **Viterbi algorithm**: δₜ(s) = maxᵣ[δₜ₋₁(r) A(r, s)] b(s, xₜ), with backpointers φₜ(s) and a backtrack |

The efficient algorithms cost O(n · 2²) instead of O(2ⁿ). On long sequences the products underflow a double (below about 1e-308), so the app implements each algorithm three ways:

- **Naive:** plain products, shown only in the precision comparison, to show it failing.
- **Rescaled:** α is normalised to sum to 1 at each toss with constants cₜ, β is scaled by the same cₜ, and log Pr(tosses) = Σ log cₜ (Rabiner, 1989, §V.A). This is used for all posteriors in the main views.
- **Log-space:** sums of logs, with a log-sum-exp that handles log 0 = −∞ correctly. This is used for the Viterbi path in the main views.

Ties in Viterbi are broken in favour of F, so results are deterministic. Parameters of exactly 0 or 1 are allowed. A toss sequence that is impossible under the parameters is reported as such instead of producing NaN.

**References**

- Rabiner, L. R. (1989). A tutorial on hidden Markov models and selected applications in speech recognition. *Proceedings of the IEEE*, 77(2), 257–286.
- Durbin, R., Eddy, S. R., Krogh, A., & Mitchison, G. (1998). *Biological Sequence Analysis: Probabilistic Models of Proteins and Nucleic Acids*. Cambridge University Press, ch. 3 (the "occasionally dishonest casino" example this app is modelled on).
- Viterbi, A. J. (1967). Error bounds for convolutional codes and an asymptotically optimum decoding algorithm. *IEEE Transactions on Information Theory*, 13(2), 260–269.

## How correctness was checked

All model code lives in `src/hmm/` as pure functions with no DOM, and is covered by a [Vitest](https://vitest.dev/) suite in `test/` (`npm test`; 50 tests). The tests compare the app against independent answers, not against itself:

- **Brute force** ([test/bruteforce.test.js](test/bruteforce.test.js)): for **every** toss sequence of length 1–8, under the lecture parameters and several random parameter sets (including entries of exactly 0 and 1), the forward–backward likelihood and every posterior, and the Viterbi joint probability and path, match full enumeration of all coin paths.
- **Lecture values** ([test/lecture.test.js](test/lecture.test.js), [test/speed.test.js](test/speed.test.js)): the hand-worked lecture numbers for T T H (enumeration table rows, likelihood 0.1389, α, β, δ₃(F) = 0.0564, δ₃(B) = 0.0259, Viterbi path F F F) and for the 20-toss lecture example (Viterbi path switching at toss 8, posteriors to 3 d.p., disagreement at exactly tosses 8 and 14).
- **Precision** ([test/precision.test.js](test/precision.test.js)): the three methods agree at n = 300. At n = 3000, naive underflows (likelihood 0, every posterior NaN) while rescaled and log-space agree to a relative tolerance of 1e-9 and give the same Viterbi path. At n = 2000 (the "Try n = 2000" button), naive also fails.
- **Edge cases** ([test/edge.test.js](test/edge.test.js)): n = 1, impossible sequences, deterministic transitions (−∞ handling), input parsing, reproducibility of the seeded simulator, and that simulated toss frequencies match the emission probabilities.

The deploy workflow runs the test suite before every build, so a failing test stops a deployment. In the app itself, "Speeding it up" marks each trellis answer with a ✓ only after comparing it with the enumeration table at runtime.

## Credits

- The crooked-casino example and its default parameters, the T T H and 20-toss worked examples, and the reference images in `docs/img/` come from the BIOSTAT 615 (University of Michigan) lecture slides on HMMs. The images are included for reference only and are not covered by this repository's MIT license. The example itself goes back to Durbin et al. (1998).
- Built with [D3](https://d3js.org/) (ISC license) for charts, [Vite](https://vitejs.dev/) (MIT) for bundling and [Vitest](https://vitest.dev/) (MIT) for tests.
- Written with agentic coding tools (Claude Code) working from the brief in [SPEC.md](SPEC.md).

## Running locally

Requires **Node.js 20 or newer** (22 LTS recommended).

```bash
npm install        # first time only (uses package-lock.json)
npm run dev        # start the dev server, then open the URL it prints:
                   #   http://localhost:5173/hmm_viz/
```

Other commands:

| Command | What it does |
|---|---|
| `npm test` | Runs the Vitest suite (pure model code in `src/hmm/`) |
| `npm run test:watch` | Re-runs tests on save |
| `npm run build` | Production build into `dist/` |
| `npm run preview` | Serves `dist/` at `http://localhost:4173/hmm_viz/` |

Note the `/hmm_viz/` path: Vite's `base` is set to the repository name for GitHub Pages.

## Deploying

The live app is deployed on **Vercel** from this repository (https://hmm-viz.vercel.app/). Vercel sets `VERCEL=1` during its build, and `vite.config.js` then serves the app from `/` instead of `/hmm_viz/`.

### GitHub Pages (alternative)

`.github/workflows/deploy.yml` runs on every push to `main`: `npm ci` → `npm test` → `npm run build` → deploy `dist/`. A failing test stops the job before anything is deployed.

One-time setup: on GitHub open **Settings → Pages** and set **Source** to **GitHub Actions**. The site is then served at `https://<user>.github.io/hmm_viz/`.

## Project layout

```
index.html
src/
  main.js                 boot, tab switching, store wiring, URL sync, keyboard
  styles.css              all colours are CSS custom properties in :root
  hmm/                    PURE (no DOM / D3), fully unit-tested
    model.js  enumerate.js  viterbi.js  forwardBackward.js  precision.js
    simulate.js  parse.js  format.js
  state/  store.js (pub/sub)  url.js (location.hash)
  ui/     paramsPanel.js  equation.js  fit.js
    tab1/ tab1.js  trellisGeom.js  pathTrellis.js  enumerationTable.js  questions.js
    speed/ speed.js  speedSteps.js  speedTrellis.js  speedPanels.js
    tab2/ tab2.js  sequenceInput.js
          posteriorChart.js  precisionPanel.js  precisionChart.js
  content/text.js         ALL teaching prose, captions, tooltips
test/                     Vitest suites (lecture fixtures, brute force, precision, edge cases)
```

To change any wording, edit `src/content/text.js` only.

## Choices made where the spec is silent

- **Parameter changes** reset "How HMMs work" to the start of Stage 1, every "Speeding it up" question to its start (the selected question is kept), and the Tab 2 chart zoom.
- **Simulated sequences follow the parameters.** A Tab 2 sequence simulated from `{seed, n}` is re-simulated with the same seed when a parameter changes. This keeps the shareable URL (which stores seed and n, not the tosses) faithful. To study fixed data under different parameters, paste it into the textarea; typed sequences never change.
- **Playback pauses at the end of the forward pass.** Press ▶ or ▶| to start the backtrack. ⏭ jumps to the end of the forward pass; pressing it again finishes the backtrack. Pressing ▶ after the backtrack is complete restarts from column 0.
- **Keyboard:** ← / → step back / forward in the active tab. Space is Next in "How HMMs work" and "Speeding it up" ("Long sequences" has no stepping). Keys are ignored while typing in a text field.
- **Tab 1 Stage 1:** each Next fills one row; its factor cells then its joint probability fade in left to right.
- **Speeding it up:** arrows into not-yet-computed nodes are drawn grey and dashed so the whole trellis structure is visible from the start. Each question remembers its own step; the answer card's ✓ is computed by comparing with the enumeration table, not hard-coded.
- **Posterior vs Viterbi path** has no step-by-step trellis (that is “Speeding it up”); its chart is always fully drawn, with a reading guide worded from the current parameters.
- **Overview strip** row 1 is "best so far" (argmax δₜ per revealed column). Row 2 fills in from the right during the backtrack.
- **Disagreement shading** appears together with the Viterbi step line, i.e. once the backtrack finishes (or after ⏭ ⏭).
- **Precision panel:** "NaN posteriors" counts every non-finite posterior. "Smallest nonzero value stored" has no meaning for log-space, which stores logarithms, so that column shows the smallest ln value instead.
- **Impossible sequences** replace that tab's results with "This toss sequence is impossible under these parameters." The inputs stay usable.
- **Extra button:** "Lecture 20-toss example" loads `THTHTTHTTTTTTHTTTTTT` in Tab 2.
- **URL:** state is written to `location.hash` (debounced). Typed Tab 2 sequences longer than 200 tosses are left out of the URL. Editing the hash by hand, or pasting a share link into an open tab, reloads the app from it.
- **Lecture likelihood:** the exact value for T T H is 0.138945, shown as 0.1389. The spec's "0.13895" is a rounding of it, and the tests check both the 4-d.p. lecture value and the exact one.
