# Campaign D — axiomatic transmutation

D1: classify verified implicit rational polynomial equations in two real coordinates as plane, empty, line, circle, point, empty circle or axis-aligned graph parabola; unsupported curves remain unsupported. Complete the square exactly; record center, squared radius, vertex, scale and canonical equation. Equivalence is verified by an exact polynomial identity for the original normalized difference = nonzero scale times canonical equation.

D2: rational maps for lines, parabolas, points and circles with positive rational radius. The line/graph maps are surjective because one free coordinate is the parameter. For a circle with center (h,k) and radius r>0, X=h+r(1-t²)/(1+t²), Y=k+2rt/(1+t²). The denominator is strictly positive over R. The map omits (h-r,k); the inverse t=(Y-k)/(r+X-h) covers every other point by the circle equation. Both the missing point and denominator condition are recorded. The cleared-denominator identity is checked independently. Irrational-radius circles are recognized but not parametrized by this implementation. Maps are represented by numerator strings and a common denominator.

D3: exact multivariate polynomial partial differentiation, antiderivatives and univariate definite integration with rational endpoints. Integration constants are arbitrary functions independent of the integration variable. Derivative of the primitive is checked by exact polynomial identity; the definite integral is the difference of exact rational primitive endpoint values. No rational or transcendental integration, distributional calculus or arbitrary curve classification.

D4: preserve real-domain side conditions and distinguish negative squared radius (empty locus), zero radius (point), missing stereographic point, unsupported parameterization and unsupported curves. Source results and generated algebraic identities must pass the independent Campaign A checker.

D5: replay checks all transformation metadata and certificates, and rejects altered geometry, missing coverage exceptions, false values and malformed requests. Replay shares the transformation implementation: it is not an independent geometry/calculus proof assistant. Mathematical identities are independently checked; geometric classification/coverage and differentiation rules rely on the documented algorithms and tests. The structured low-level helper functions are internal building blocks, not certificate-verification APIs. Resource limits may reject otherwise valid inputs.

Native structured unit tests: 1228 assertions. Full parser-to-transformation and tamper tests run in CI.

Examples:
- npm run ame -- geometry "x^2+y^2=25"
- npm run ame -- calculus "x^3+2*x" x derivative
- npm run ame -- integral "x^2" 0 3
