# Campaign E — bounded mathematical discovery

E1: deterministic, seeded, breadth-stratified enumeration of expressions over x,y and small integers using addition, subtraction, multiplication and squaring. Maximum pool 384, depth 4. No expression is nominated based on a language model or externally supplied theorem list. Exact integer sample signatures guide search; seed, sample points and configuration are recorded. Enumeration is bounded, not exhaustive over all polynomials.

E2: nominate structurally distinct expressions in equal-signature buckets, prioritizing variable-bearing expressions and richer syntax. Round-robin across buckets avoids one equivalence class monopolizing the candidate budget. Differing-signature pairs are deliberate negative controls. Up to 192 candidate pairs. Sample collisions are conjectures, never proofs.

E3: canonical exact polynomial equality or nonidentity evidence from Campaign A, independent checker required in both cases. Identity results also require a Campaign C proof accepted by its verifier. REFUTED records retain exact certificates, including a witness when one is available. Unsupported or resource-limited candidates remain INCONCLUSIVE. A counterexample at any assignment refutes universality, not existence of solutions.

E4: expression knowledge graph with symmetric canonical claim IDs and EQUIVALENT, NOT_IDENTICAL or UNRESOLVED edges. All observations, including refutations, are retained. Snapshots replay each record before import; forged status, witnesses, proof metadata and duplicates are rejected. Node-only persistent JSON snapshots use exclusive temporary files and atomic replacement, bounded to 16 MiB. Single-writer semantics; no multi-process locking or directory fsync durability guarantee. Browser-compatible graph core does not import Node APIs.

E5: reproducible experiment manifests capture seed, configuration, sample points, counts and graph. Full replay verifies results, including negative findings. Direct generator tests: 301 assertions. Default preview generated 144 expressions and nominated 96 pairs (72 collisions, 24 negative controls); these are candidate counts, not proof counts. Exact proof/graph integration and Windows/Ubuntu persistence tests run in CI.

Known identities may be rediscovered; no mathematical novelty is claimed. This is a bounded discovery system, not an unrestricted conjecture prover. Complexity: at most O(N²) grammar pair candidates per depth and O(N²) collision pairs for pool size N; sample evaluation costs O(N S 2^D) for S points and expression depth D; the current nomination bucketing uses linear expression lookup per collision (O(N³) worst case). Exact verification costs depend on the bounded polynomial kernels. No timestamps enter the experiment result, allowing deterministic replay.

Examples:
- npm run ame -- discover
- npm run ame -- discover '{"seed":42,"expressions":96,"pairs":40}' graph.json
- npm run ame -- claim '(x+y)^2' 'x^2+2*x*y+y^2' graph.json
- npm run ame -- graph graph.json
