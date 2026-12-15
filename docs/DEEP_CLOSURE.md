# Deep closure continuation
Baseline 94048e1ad7068265c1f70d7a83d348e1fb8eb4a6, qualified rc.2, PR #2. Keep stable main unchanged.

## Differential integration
Solve R'+Q'R=P over Q[x] for degree-bounded rational polynomial coefficients, giving integral P exp(Q) dx = R exp(Q) when remainder vanishes. For nonconstant Q the leading degree of R'+Q'R is deg R+deg Q'; repeated leading elimination gives unique quotient and a remainder of degree below deg Q'. No rational R with finite poles can solve the equation because differentiation increases pole order while Q'R does not. Thus a nonzero reduced remainder proves nonexistence of a rational-coefficient primitive R exp(Q), not nonexistence of arbitrary elementary/special-function primitives. Independent polynomial normalization checks the differential identity. Constant Q integrates polynomial directly. Bound degrees 32 at input and checker limits; resource failures are inconclusive.

## Finite algebra discovery
Arbitrary finite binary operation table (size 1–12), up to four variables, universal term identities with exhaustive finite evaluation and independently compiled stack evaluator. Explicit counterexamples, no sampled equality promoted to proof. Seeded term generation, exact truth-table signature grouping, positive/negative records and reproducibility. Proofs apply only to the supplied structure. No claim of global novelty.

CI pending.

## Legacy JSON recovery
New writers acquire a SQLite OS-managed guard before publishing a fully written lock marker via hard link. A killed upgraded writer's marker is recoverable under the same exclusive guard (no PID reuse inference). Legacy marker format is still respected and never automatically deleted, because pre-upgrade writers do not participate in the guard. Guard file must not be deleted or replaced during use. JSON remains authoritative, atomic file rename and CAS preserved. Local filesystems supporting SQLite locking and hard links required; no network-share guarantee. Windows directory fsync remains unavailable through portable Node. Test kills an actual guard-owning writer, verifies previous graph and resumes; concurrent asynchronous calls tested.

## Decidable first-order fragment
Function-free universal-prefix premises and existential-prefix goal (ground formulas allowed) with equality. If a countermodel exists, restrict it to the interpretations of all constants, or one arbitrary element if no constants occur. The induced substructure preserves quantifier-free formulas, hence every universal premise and the universal negation of the existential goal. Thus checking all nonempty domains through max(1, constant count) is complete. Implementation supports bound <=4 and explicit enumeration budgets. Separate evaluator independently checks full interpretation coverage and counts; ENTAILED only on complete search, REFUTED only with verified model, otherwise INCONCLUSIVE. Not unrestricted first-order decision. CI pending.

## Mechanized multivariate reference
Coq sparse integer multivariate polynomial reference kernel: monomial insertion/merge, exact term insertion, addition, multiplication and scaling, expression normalization and soundness of zero-coefficient identity checking over every integer environment. It uses a distinct implementation, with 58 differential fixtures generated from JavaScript. Constructor-only exporter plus executable formal-check multivariate route. Proof-assistant check pending. Does not assert mechanically verified JavaScript parser/runtime or rational multivariate completeness; existing Q ring/field theorem export remains.

## Rational hyperexponential integration
For reduced N/D and nonconstant polynomial Q, a rational solution R=A/T of R'+Q'R=N/D can have poles only at roots of D, of order at most multiplicity(D)-1. Thus T=D/squarefree(D) is a universal denominator. Comparing order at infinity gives deg A=deg T+deg N-deg D-deg Q' for nonzero solutions. Solve the coefficient equations D(A'T-AT'+Q'AT)=NT² using exact RREF and independently validate the linear certificate plus cleared derivative. Negative degree or inconsistent system certifies nonexistence within the rational-coefficient class. Domain holes from original expression retained. Degree 16 input, 32x32 linear bounds; constant Q routed separately via rational integration. This is a complete restricted differential-equation algorithm, not a full Risch algorithm.

## Workstation
38 modes, new finite findings carry their exact operation table and independently validate on session restore. Existing structured elementary integration attempts the differential exponential solver for nonaffine phases. Candidate 1.1.0-rc.3. All qualification gates pending final observed CI.

Qualification repair: run 49444351502 caught an off-by-one in converting four polynomial lengths into an infinity degree bound (the four +1 offsets cancel). Corrected formula and added 15 generated rational-primitive recovery cases, including cancellation and repeated poles. No negative certificate accepted using the erroneous bound. Multivariate Coq job 49444165731 succeeded with 58 fixtures and coqchk. Final full matrix pending.
