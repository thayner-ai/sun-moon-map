# Rules: two non-globe maps that reproduce every proof (committed before the page is built, 12/13/2026)

Thayne's request (12/13 18:02): "Build me a map that hits every proof but is not a globe."

Why rules are needed: distances measured along a surface fix its curvature (Gauss, Theorema Egregium), and a closed surface with the measured distances everywhere, built with straight rulers and straight light, must be a round sphere (Liebmann's theorem). So a non-globe map can match every proof only if rulers or light behave differently. Each extra rule below is counted.

## Map 1: flat sheet with stretchy rulers (stereographic, north at the center)
Place at latitude lat, longitude lon sits at sheet radius r = 2R tan((90 - lat)/2), direction lon. R = 6,371 km. The South Pole is at infinite distance on the sheet.
Rules:
1. Rulers: a ruler's length on the sheet grows with distance from the center by m(r) = 1 + (r / 2R)^2. A true distance is sheet length / m(r). (1 number: R.)
2. Light: travels along circles on the sheet (the images of straight lines through the globe), so every observer's local sky and every angle between directions is exactly as on the globe (the map is angle-preserving).
3. Sun, Moon and stars move on the paths given by the ephemeris (Astronomy Engine), carried onto the sheet by rule 2.
Count: 1 number (R) plus 2 rules (ruler law, light law). Every proof then comes out equal to the globe's value.

## Map 2: inside-out world (sphere inversion)
Every point at distance d from the center moves to distance R^2 / d (R = 6,371 km). We live on the inside of a shell of radius R; the surface itself stays put.
Rules:
1. Objects above the surface are inside the shell: the Sun (about 149.6 million km on the globe) sits about R^2 / 149.6e6 = 0.271 km from the center; the Moon (about 384,400 km) about 105.6 km from the center; stars at the center.
2. Light: travels along circles through the center (the images of straight lines).
3. Rulers off the surface shrink by (R / d)^2... equivalently, lengths at distance d' from the center scale by (d' / R)^2 relative to the globe; on the surface the factor is 1, so every surface distance is unchanged.
4. Magnetism: the magnetic potential is carried over by the inversion's harmonic rule (Kelvin transform), so every surface reading is unchanged.
Count: 1 number (R) plus 3 rules (positions, light, rulers; magnetism follows the same rule).

## What the page must say
- Both maps reproduce every proof exactly because each is the globe redrawn under a fixed rule. They make exactly the globe's predictions, so no measurement can choose between them and the globe.
- Every proof row shows the arithmetic: the sheet's or shell's own value, the rule applied, and the result next to the measured value.
