# Rules: two non-globe maps that reproduce every proof (committed before the page is built, 12/13/2026)

Thayne's request (12/13 18:02): "Build me a map that hits every proof but is not a globe."

Why rules are needed: distances measured along a surface fix its curvature (Gauss, Theorema Egregium), and a closed surface with the measured distances everywhere, built with straight rulers and straight light, must be a round sphere (Liebmann's theorem). So a non-globe map can match every proof only if rulers or light behave differently. Each extra rule below is counted.

## Map 1: flat sheet with stretchy rulers (stereographic, north at the center)
Place at latitude lat, longitude lon sits at sheet radius r = 2R tan((90 - lat)/2), direction lon. R = 6,371 km. The South Pole is at infinite distance on the sheet.
Rules:
1. Rulers: a ruler's length on the sheet grows with distance from the center by m(r) = 1 + (r / 2R)^2. A true distance is sheet length / m(r). (1 number: R.)
2. Light: travels along circles on the sheet (the images of straight lines through the globe), so every observer's local sky and every angle between directions is exactly as on the globe (the map is angle-preserving).
3. Sun, Moon and stars move on the paths given by the ephemeris (Astronomy Engine), carried onto the sheet by rule 2.
4. Magnetism: the field vector at each point is carried over point by point with the map.
In 3D this sheet is an inversion of the globe centered on the South Pole with radius 2R: light runs on circles through the South Pole point, and the Sun and Moon sit near it (Sun about (2R)^2 / 149.6e6 km = 1.09 km from it; Moon about 420 km, varying).
Count: 1 number (R) plus 4 rules (ruler law, light law, moved bodies, magnetism). Every proof then comes out equal to the globe's value.

## Map 2: inside-out world (sphere inversion)
Every point at distance d from the center moves to distance R^2 / d (R = 6,371 km). We live on the inside of a shell of radius R; the surface itself stays put.
Rules:
1. Objects above the surface are inside the shell: the Sun (about 149.6 million km on the globe) sits about R^2 / 149.6e6 = 0.271 km from the center; the Moon (about 384,400 km) about 105.6 km from the center; stars at the center.
2. Light: travels along circles through the center (the images of straight lines).
3. Rulers off the surface: lengths at image distance d' from the center scale by (d'/R)^2 (= (R/d)^2), so a ruler there reads (R/d')^2 times the drawn length; on the surface the factor is 1, so every surface distance is unchanged.
4. Magnetism: the field vector at each point is carried over point by point with the map (a separate rule; the inversion's harmonic rule, the Kelvin transform, would NOT keep surface readings: it halves and flips the vertical field, so tan(dip) would halve).
Count: 1 number (R) plus 4 rules (moved bodies, light, rulers, magnetism).

## What the page must say
- Both maps reproduce every proof exactly because each is the globe redrawn under a fixed rule. They make exactly the globe's predictions, so no measurement can choose between them and the globe.
- Every proof row shows the arithmetic: the sheet's or shell's own value, the rule applied, and the result next to the measured value.

## Amendment after review (12/13/2026)
A second-eyes review found the first version wrong on magnetism (the Kelvin-transform claim) and short on the flat sheet's rule count. Both are corrected above; nothing else in the rules changed except the wording of Map 2 rule 3.

## Map 3: concentric rings (added 12/13/2026 on Thayne's request, before the view is built)
The app's flat map: North Pole at the center, a place at latitude lat sits at radius r = (90 - lat) x 111.195 km, direction lon. North-south distances are drawn true.
Rules:
1. Rings are short: the true length of the ring at radius r is 2 pi R sin(r / R), not 2 pi r (R = 6,371 km). East-west lengths on the drawing are multiplied by t(r) = sin(r/R) / (r/R) to get true lengths; north-south lengths are true as drawn. True route length = sum of sqrt(dr^2 + (t(r) r dtheta)^2).
2. Light: every observer's sky and every angle between directions is the globe's (the ring rule alone keeps distances, not angles, so light needs its own rule).
3. Sun, Moon and stars: positions in the sky are the ephemeris's, carried by rule 2.
4. Magnetism: the field at each point is carried over with the map, point by point.
Count: 1 number (R) plus 4 rules. The South Pole is the whole outer rim (radius 20,015 km), where t = 0.
