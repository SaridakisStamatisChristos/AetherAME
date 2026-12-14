# Post-release campaign gap closure

Baseline v1.0.0: 804cb1349d300006446bc1229c1bc16e0261d0d1; post-merge run 49420400329, all five qualification jobs and release job succeeded. Preserve the release and work on feature/campaign-gap-closure.

## B initial repairs
- Public independent arithmetic checks for RREF certificates (including invertible row transform, solution space dimension and basis), factor reconstruction and rational-root irreducibility claims, quotient/remainder and GCD. No invocation of the algebra producer in the checker. SEARCH_LIMIT makes no irreducibility claim.
- Exact square-free polynomial Sturm sequences and real-root isolation; real algebraic roots are represented by a defining polynomial and disjoint rational isolating intervals, not rounded floating-point values. Sign charts partition the real line by indexed roots of the square-free union of numerator/denominator/domain obligations. Root membership uses GCD plus Sturm counts. The result is exact when completed; degree/coefficient/work bounds remain. Old rational-only inequality API preserved for compatibility; new solveRealInequality API handles irrational roots.
- 12 native direct assertions passed, integration CI pending. No claim of unrestricted CAS completeness.

## Outstanding ledger
A: parser/verification robustness, explicit resource semantics. B: full rational-function independent checker, factorization beyond rational roots, integration of real sign charts and verification. C: quantified calculus, sound proof search. D: general conics and independent calculus/geometry certificates, broader analytic forms. E: discovery complexity and persistence locking/provenance. F: integrate new features, session concurrency and wider browser qualification. Each remains open until implementation and evidence; no blanket claim that all gaps are closed.
