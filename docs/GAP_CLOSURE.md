# Post-release campaign gap closure

Baseline v1.0.0: 804cb1349d300006446bc1229c1bc16e0261d0d1; post-merge run 49420400329, all five qualification jobs and release job succeeded. Preserve the release and work on feature/campaign-gap-closure.

## B initial repairs
- Public independent arithmetic checks for RREF certificates (including invertible row transform, solution space dimension and basis), factor reconstruction and rational-root irreducibility claims, quotient/remainder and GCD. No invocation of the algebra producer in the checker. SEARCH_LIMIT makes no irreducibility claim.
- Exact square-free polynomial Sturm sequences and real-root isolation; real algebraic roots are represented by a defining polynomial and disjoint rational isolating intervals, not rounded floating-point values. Sign charts partition the real line by indexed roots of the square-free union of numerator/denominator/domain obligations. Root membership uses GCD plus Sturm counts. The result is exact when completed; degree/coefficient/work bounds remain. Old rational-only inequality API preserved for compatibility; new solveRealInequality API handles irrational roots.
- 12 native direct assertions passed, integration CI pending. No claim of unrestricted CAS completeness.

## Outstanding ledger
A: parser/verification robustness, explicit resource semantics. B: full rational-function independent checker, factorization beyond rational roots, integration of real sign charts and verification. C: quantified calculus, sound proof search. D: general conics and independent calculus/geometry certificates, broader analytic forms. E: discovery complexity and persistence locking/provenance. F: integrate new features, session concurrency and wider browser qualification. Each remains open until implementation and evidence; no blanket claim that all gaps are closed.

## B extension
- Independent rational function arithmetic with cross-multiplication, reduced denominator/GCD and square-free domain obligation comparison. Shares syntax parser but not rational normalization code; conservative limits may be inconclusive.
- Kronecker factor search over Q: primitive integer lift, signed divisor samples, exact interpolation, exact division, recursive decomposition. COMPLETE only after all lower-degree candidate factors are exhausted or linear factors found; PARTIAL preserves unresolved factors. Bounded by sample-value/divisor/work/candidate limits. General multivariate factorization still open.
- Zero polynomial real-root API explicitly reports ALL_REAL.

## C quantified deduction
- Separate first-order proof DAG schema ame-fol-v1 with closed terms, functions, predicates, equality, De Bruijn bound indices, universal/existential quantifiers and classical connectives. Predicate/function symbols identified by name and arity; nonempty domains.
- Sequent rules with explicit contexts, external root assumptions, equality reflexivity/substitution, quantifier instantiation, fresh eigenconstant conditions for universal introduction and existential elimination, classical contradiction. Independent rule checker never calls proof search. Shared trusted syntax/substitution core. All returned proofs pass the checker.
- Bounded search with term collection, memoization and depth/work caps; no claim of complete automated first-order decision (undecidable in general). Failed search returns INCONCLUSIVE. 20 native assertions passed, integration CI pending. Polynomial propositions remain in the existing separate proof system; arbitrary mathematical theories require explicit supplied axioms.

## D general conics and calculus verification
- Exact rational affine diagonalization of all real quadratic plane equations, including rotated conics, rank-one degeneracies, empty sets, lines, and the plane. Classifies via both canonical coefficients and original discriminant/homogeneous determinant invariants. Algebraic parameter maps represent radicals explicitly rather than approximating irrational radii. Canonical numerator pairs mean constant and sqrt(radicand) coefficients over a common polynomial denominator. The affine map converts back to original coordinates. Denominator zeros are excluded by definition; smooth ellipse/hyperbola maps omit the stated base point. Degenerate two-line maps carry both radical signs.
- Conic verifier checks the affine determinant, transformed coefficients, independent discriminant classification and exact radical-ring substitution. Coverage uses structural checking of the supported map families (shared map specification, not an independently derived coverage proof). New API supplements existing circle/parabola API.
- Independent polynomial calculus verification checks both expression certificates, term-level differentiation and exact endpoint values; it never invokes the calculus producer. Primitive convention omits an arbitrary function independent of the integration variable. CI pending. Transcendental/rational integration remains open.

## B multivariate extension
- Bounded multivariate factorization using degree-safe mixed-radix Kronecker substitution, univariate factorization, subset recombination and exact multivariate product checks. COMPLETE requires exhaustive recombination over complete univariate factors; resource limits produce PARTIAL with unresolved factors. Product verifier is independent of factor search but does not independently certify irreducibility. Degree encoding <=128 and at most 18 univariate factors per recombination group, 20000 subset trials.
- Multivariate rational functions retain all original nonzero divisor constraints; exact cancellation of verified denominator factors when available. Fully reduced status requires complete denominator factorization; otherwise exact partial/unreduced representation. CI pending.
