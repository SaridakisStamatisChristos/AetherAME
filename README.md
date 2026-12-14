# AetherAME

**Axiomatic Mathematical Engine** — a local-first mathematical reasoning and discovery workstation reconstructed from the historical symbolic prototype.

## Start

Requires Node.js 22 or newer and a modern browser. No npm dependencies, accounts, API keys, GPU or Internet connection needed after obtaining the source.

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

Scope: bounded exact rational polynomial mathematics, univariate algebra, classical propositional deduction, selected real plane curves and polynomial calculus. Not a general CAS, first-order theorem prover or claim of novel mathematics. Numerical plots are approximate. Unsupported operations and exhausted budgets are reported explicitly.

The original prototype is preserved in [archive/](archive/README.md) as a historical artifact, not served by the workstation.

**Version:** 1.1.0-rc.1 (gap-closure candidate; v1.0.0 remains the published baseline). **License:** [MIT](LICENSE). Release publication is gated on successful CI.

## Gap-closure branch extensions

See [gap closure ledger](docs/GAP_CLOSURE.md) for precise support and remaining obligations. The workstation now exposes 22 modes, including exact real-root isolation, quantified proofs, full bounded factorization, general conics, rational integration and elementary calculus. CLI subcommands: independent, factor-full, multifactor, multirational, roots, real-inequality, first-order, conic, rational-integral, elementary, campaign. Existing commands remain compatible.
