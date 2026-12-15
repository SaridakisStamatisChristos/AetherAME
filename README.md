# AetherAME

**Axiomatic Mathematical Engine** — a local-first mathematical reasoning and discovery workstation reconstructed from the historical symbolic prototype.

## Start

Requires Node.js 22.13 or newer and a modern browser. No npm dependencies, accounts, API keys, GPU or Internet connection needed after obtaining the source.

```sh
npm test
npm start
```

Open **http://127.0.0.1:8787**. The workstation combines exact computation, formal proofs, geometry/calculus, seeded discovery experiments and a persistent knowledge graph.

## CLI examples

```sh
npm run ame -- "(x+y)^2=x^2+2*x*y+y^2"
npm run ame -- factor '["-6","11","-6","1"]'
npm run ame -- geometry "x^2+y^2=25"
npm run ame -- integral "x^2" 0 3
npm run ame -- discover '{"seed":42,"expressions":96,"pairs":40}' graph.json
```

Use standard shell-appropriate quoting on Windows. The library exports the core APIs from `src/index.js`.

| Campaign | Capabilities |
|---|---|
| A | Exact rational polynomial kernel and independent checker |
| B | Bounded factorization, exact linear systems, rational domain obligations, sign charts |
| C | Classical propositional proofs, proof DAGs and independent verifier |
| D | Exact algebraic/geometric transformations, rational maps, polynomial calculus |
| E | Seeded conjecture discovery, proofs/refutations, reproducible knowledge graphs |
| F | Browser workstation, worker cancellation, local sessions, import/export |

## Documentation

[Architecture](docs/ARCHITECTURE.md) · [Verification](docs/VERIFICATION.md) · [Algebra](docs/ALGEBRA.md) · [Proofs](docs/PROOFS.md) · [Transmutation](docs/TRANSMUTATION.md) · [Discovery](docs/DISCOVERY.md) · [Workstation](docs/WORKSTATION.md) · [Continuation](docs/CONTINUATION.md)

Scope: bounded exact rational polynomial mathematics, univariate and multivariate algebra, propositional and first-order deduction, finite countermodels, general quadratic plane curves, rational and selected elementary calculus. Not an unrestricted CAS, complete first-order decision procedure or claim of novel mathematics. Numerical plots are approximate. Unsupported operations and exhausted budgets are reported explicitly.

The original prototype is preserved in [archive/](archive/README.md) as a historical artifact, not served by the workstation.

**Version:** 1.1.0-rc.3 (gap-closure candidate; v1.0.0 remains the published baseline). **License:** [MIT](LICENSE). Release publication is gated on successful CI.

## Gap-closure branch extensions

See [gap closure ledger](docs/GAP_CLOSURE.md) for precise support and remaining obligations. The workstation now exposes 39 modes, including exact real-root isolation, quantified proofs, full bounded factorization, general conics, rational integration and elementary calculus. CLI subcommands: independent, factor-full, multifactor, multirational, roots, real-inequality, first-order, conic, rational-integral, elementary, campaign. Existing commands remain compatible.

## Remaining-gap campaign

[FINAL_CLOSURE.md](docs/FINAL_CLOSURE.md) documents the formal reference kernel, verified proof/model portfolio, rational and trigonometric discovery, advanced integration, and SQLite recovery. CLI examples:

```sh
npm run ame -- sqlite-claim 'x+x' '2*x' graph.sqlite
npm run ame -- sqlite-graph graph.sqlite
npm run ame -- rational-claim '(x^2-1)/(x-1)' 'x+1'
npm run ame -- circle-claim 's^2+c^2' '1'
npm run ame -- formal-export '(x+1)^2=x^2+2*x+1'
```

Coq is optional for checking exported proof source; it is not required for the browser or ordinary CLI. The legacy JSON graph format remains portable. For durable concurrent CLI storage use SQLite.

Coq exports: formal-rational-export, formal-fol-export, formal-prop-export. Source generation alone is not machine verification. The `claim`, `discover` and `graph` CLI commands select crash-recoverable SQLite automatically for .sqlite, .sqlite3 and .db paths; .json retains legacy interchange behavior.

With Coq installed locally, `npm run ame -- formal-check rational '(x^2-y^2)/(x-y)=x+y'` invokes the actual proof assistant and reports VERIFIED_BY_COQC only after a successful check. Other statement kinds: integer, prop, fol. Missing Coq is reported as UNAVAILABLE; failed tactics as NOT_PROVED, not mathematical refutation. No shell is used and arbitrary Coq source is not accepted.

## Deep closure candidate

[DEEP_CLOSURE.md](docs/DEEP_CLOSURE.md) documents exact polynomial/rational hyperexponential integration, a decidable first-order relational fragment, exhaustive finite algebra discovery, crash-recoverable JSON locks and multivariate formal reference checking. CLI commands: exp-integral, rational-exp-integral, decide-universal, finite-law, finite-discover, formal-multivariate-export, formal-check multivariate. JSON now uses a persistent SQLite guard sidecar plus interoperable marker. Do not remove the guard while any writer can be active; pre-upgrade legacy markers remain fail-closed. Prefer SQLite for maximum transactional durability.

The EPR decision engine handles function-free existential-universal prenex satisfiability (including entailment by dualizing the goal) within finite model budgets. CLI decide-epr. For old-format lock markers only, after stopping every pre-upgrade writer, run `npm run ame -- recover-json-lock graph.json CONFIRMED_ALL_LEGACY_WRITERS_STOPPED`; the marker is quarantined, not erased. New lock markers recover automatically.
