# AetherAME architecture

The archived prototype specifies axiom anchors, inference loops, abstraction and summation-flower synthesis. These are design intentions, not implemented formal logic in the original.

## Campaign A initial contract
The trusted kernel interprets a bounded grammar in the polynomial ring Q[X]. Integer constants, variables, +, -, *, nonnegative literal powers, parentheses, and division by a nonzero constant polynomial are admitted. Unicode superscript digits and minus are accepted; multiplication is explicit. 0^0 is the polynomial-ring convention 1. This is not a general equation solver. NON_IDENTITY means the equality is not universally true; it may hold at some points. Rejected expressions are never silently simplified outside the domain. Limits bound input, tokens, nesting, degree, coefficients, terms and work.

Canonical sparse monomials use sorted variable/exponent pairs and reduced rational coefficients. Normalization follows ring operations. A zero difference proves a polynomial identity by uniqueness of the canonical form; a nonzero difference disproves universality over Q. A witness is constructed by successive specialization, selecting an integer from 0 through the current variable degree that preserves a nonzero polynomial. Such a value exists because a nonzero univariate polynomial over the fraction field of remaining variables has at most its degree many roots. The process ends at a nonzero constant. Resource exhaustion may omit a witness. Replay uses the same trusted implementation, not a separately verified formal proof checker.

The archived HTML is historical only; it inserts untrusted input into HTML and should not be deployed as an application.

## Roadmap
- A1 grammar and exact arithmetic; A2 polynomial normalization; A3 identity certificates and counterexamples; A4 independent checking and broader tests; A5 packaging and qualification.
- B1–B5 symbolic algebra: factorization, exact linear systems, rational functions with obligations, inequalities, algebra qualification.
- C1–C5 axioms: typed propositions, rule calculus, proof DAG, independent verifier, proof qualification.
- D1–D5 transmutation: algebra-to-geometry, parametric representations, calculus, explicit side conditions, round-trip verification.
- E1–E5 discovery: bounded search, conjectures, counterexample engines, persistent theorem graph, reproducible experiments.
- F1–F5 workstation: browser UI, local persistence, interoperability, portability, release qualification.

No network service, LLM or GPU is required by the kernel. No novelty or general theorem-proving claim is made.
