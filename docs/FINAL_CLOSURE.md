# Remaining-gap continuation
Baseline ea82178b682e1617b59ed36c48f7ede905d34d79, PR #2. Preserve v1.0 and prior JSON interchange. Use Algorithm Foundry, Theorem Foundry, ACO and assurance evidence gates.

## Reasoning and persistence
- Ground term generation expands function applications from the problem signature, bounded to 24 terms. Iterative proof-depth portfolio with verified finite countermodels over domains of size 1–4, including functions and equality. A failed search is never a proof. Model verification evaluates the original sequent with exact finite interpretations. Limits remain.
- Optional Node-native SQLite graph store (Node >=22.13 for the unflagged built-in node:sqlite). No third-party runtime dependency. Rollback journal, synchronous=EXTRA, BEGIN IMMEDIATE, SHA-256 integrity, CAS and mathematical replay. OS-managed locks recover after process termination; no stale PID lock deletion. Existing JSON store preserved for compatibility, still has manual stale-lock recovery. SQLite relies on filesystem/OS durability guarantees; not proof against faulty disks or arbitrary power loss. Actual killed-writer regression included. CLI sqlite-claim, sqlite-graph, sqlite-import.

CI qualification pending. No merge or release authorization inferred.

## Discovery beyond polynomial identities
Seeded rational-expression generation includes division. Candidate grouping uses verified rational normal forms; certification proves equality on the intersection of real domains (not equality of domains), records square-free excluded-root polynomial, or supplies exact rational witness. Empty common domain is separate. Independent checker reconstructs cross-product via the separate polynomial kernel and verifies witness/domain. Circle-polynomial discovery uses s=sin(theta), c=cos(theta) and exact rational stereographic substitution, with continuity at the omitted point. Refutation at rational parameter is a real unit-circle witness. No unrestricted trigonometric identity decision or novelty claim. CLI rational-claim, rational-discover, circle-claim, circle-discover. CI pending.

## Mechanized verification
Coq model for univariate integer polynomial expressions (addition, negation, multiplication; literal nonnegative powers expanded by bridge). Proves Horner semantics of addition/scaling/multiplication, normalization soundness and soundness of the zero-coefficient identity checker. Generated Coq fixtures compare 106 JS verdicts against proof-assistant computation, and successful identities derive quantified theorems from check_sound. Separate coqchk gate. Formal-export returns safe constructor-only Coq source. CI must actually execute before calling these proofs machine-checked. This is a formal reference kernel, not a proof of all existing JavaScript code or the parser translation; rational, multivariate, calculus and logic implementations are not mechanically verified by this theorem. No unsupported expansion of proof scope.

## Advanced elementary calculus
Verified integration portfolio: polynomial-times-affine exp/sin/cos by repeated integration by parts, affine atan, sine/cosine squares, sine-cosine products, tangent/cotangent forms, inverse quadratic and polynomial chain substitution up to rational scale. Checker independently differentiates and reduces polynomial identities modulo cos(g)^2=1-sin(g)^2 for identical arguments. Returned advanced primitives require independent VALID; unrecognized or uncertifiable forms remain explicit. This is not a complete Risch implementation or an elementary-integrability decision procedure. No elementary primitive is falsely claimed for exp(x^2).

Coq 8.18.0 actually installed and invoked in run 49424912991; first attempt failed at the variable-case tactic because simpl unfolded integer multiplication into a match. Repair uses explicit Horner-form goals and linear arithmetic in the final soundness proof. No proof obligation removed or admitted. Requalification required.

## Proof-search strengthening
Horn forward saturation with indexed ground facts, quantified term matching and conjunctive joins, function construction, bounded ground instantiation of otherwise-unbound variables, and independently checked sequent DAG reconstruction. The strategy is used before the general proof/model portfolio. No saturation exhaustion is claimed as refutation. Long 35-step chain and quantified join fixtures added.

## Workstation and interoperability
29 browser modes, including first-order proof/countermodel, advanced integration, rational/circle claims and experiments, and downloadable Coq source. Extended findings have a backward-compatible optional session field, independently verified on import, with a 128-finding cap and no silent eviction. Existing polynomial graph format is unchanged. Node minimum is 22.13 to support SQLite. Candidate version 1.1.0-rc.2. Coq source generation explicitly differs from completed machine verification. Second Coq repair keeps the Boolean zero-check expression folded until eqb reflection; no admit. All new gates pending final observed CI.

## Extended proof-assistant interoperability
Coq Q rational and multivariate identity theorem source with explicit original nonzero divisor guards and safe generated variable names; first-order sequent theorem source over a nonempty domain, with arity-specific predicates/functions and de Bruijn binding. The Coq ring/field/firstorder tactics must discharge actual goals; unsupported proof attempts fail rather than admit. Ten extended fixture theorems compiled and coqchk-gated in CI (pending). This is a per-statement formal verification route, not a proof of the entire JS runtime or all producer/verifier translations.

## Additional assurance
- Coq finite propositional reference checker enumerates all bit-vector valuations and proves coverage and sequent soundness; six positive/negative fixtures. Browser/CLI exports include this reference proof as well as rational and quantified source. Current UI count 32.
- Direct rational claims now fail closed unless independent verification accepts. Circle parameter coverage additionally requires independent Sturm evidence that the substituted domain polynomial has no real roots; continuity covers the single missing circle point.
- CLI automatically routes .sqlite/.sqlite3/.db knowledge paths through SQLite for claim/discovery/graph; JSON remains compatible as interchange. All gates pending new CI. Prior nine-job qualification run 49425519521 passed including Coq 8.18.0, 106 polynomial fixtures and coqchk.

Extended Coq job 49425786137 compiled all six rational and the first three first-order fixtures, then rejected the equality substitution fixture: firstorder alone did not discharge it. Generated proofs now apply substitution and congruence; no statement weakened. Propositional proof uses explicit forallb reflection and valuation coverage. Requalification required.
