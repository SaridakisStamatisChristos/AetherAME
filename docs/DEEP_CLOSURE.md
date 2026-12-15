# Deep closure continuation
Baseline 94048e1ad7068265c1f70d7a83d348e1fb8eb4a6, qualified rc.2, PR #2. Keep stable main unchanged.

## Differential integration
Solve R'+Q'R=P over Q[x] for degree-bounded rational polynomial coefficients, giving integral P exp(Q) dx = R exp(Q) when remainder vanishes. For nonconstant Q the leading degree of R'+Q'R is deg R+deg Q'; repeated leading elimination gives unique quotient and a remainder of degree below deg Q'. No rational R with finite poles can solve the equation because differentiation increases pole order while Q'R does not. Thus a nonzero reduced remainder proves nonexistence of a rational-coefficient primitive R exp(Q), not nonexistence of arbitrary elementary/special-function primitives. Independent polynomial normalization checks the differential identity. Constant Q integrates polynomial directly. Bound degrees 32 at input and checker limits; resource failures are inconclusive.

## Finite algebra discovery
Arbitrary finite binary operation table (size 1–12), up to four variables, universal term identities with exhaustive finite evaluation and independently compiled stack evaluator. Explicit counterexamples, no sampled equality promoted to proof. Seeded term generation, exact truth-table signature grouping, positive/negative records and reproducibility. Proofs apply only to the supplied structure. No claim of global novelty.

CI pending.
