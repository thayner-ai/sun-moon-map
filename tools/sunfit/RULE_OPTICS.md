# Rule: reflected and focused Sun models on the 22 measured noon angles (committed before any run, 12/13/2026)

Thayne's hypothesis (12/13 17:05): the Sun we see may be a reflection or a focal point of a source elsewhere. Same data and scoring as tools/sunfit/RULE.md (data/sun-angles-tierA.json; signed angle z from vertical, + = Sun toward the south = farther from the pole on the flat map; flat map = azimuthal equidistant from the north pole, rho = (90 - lat) x 111.195 km). At local noon the source, the observer and the pole share one vertical plane (the observer's meridian), so every model is solved in that plane.

A. Dome mirror. A reflecting layer overhead, z_dome(x) = H - x^2 / (4 f) (x = distance from the pole, f > 0 bends it down at the edges; f is fitted on a log scale and may be large = nearly flat). A light source at (r_d, z_s) per date, below the dome. The observer sees the Sun at the reflection point P on the dome where the angles in and out are equal; when several points qualify, the one with the shortest light path (Fermat) is used. Free: H, f, z_s (shared), r_d per date (4) = 7 numbers.

B. Atmospheric lens. Source at (r_d, h) per date as the flat model, geometric angle z_g = atan2(r_d - rho, h). Seen angle z = z_g + a1 z_g + a2 z_g |z_g| + a3 z_g^3 (radians). Three versions with 1, 2 and 3 bending numbers: free 5 + 1, 5 + 2, 5 + 3 = 6, 7, 8 numbers.

C. Projected image. For direction, an image at a point in the sky is seen exactly where it sits, so on these angles it is the flat local-Sun model (5 numbers, RMS from data/sunfit.json). Its own test is size: an image at height h has a noon/sunset size ratio = sunset slant distance / noon slant distance, inverted; computed for Ostia with the horizontal distances of Evidence Test 10 (noon 4,047 mi, sunset 8,852 mi) and the fitted h. Measured ratio about 1.01 (Feb 2, 2011, Evidence Test 10).

Scoring: RMS, worst miss, BIC = n ln(RSS/n) + k ln(n) with k = every fitted number. Compared with the flat local Sun (k 5) and the globe (k 4) from data/sunfit.json. Both all-22 and the 20-row clean set. Lower BIC wins; a gap under 2 is no clear winner. Multi-start fits; the best of all starts is reported.

Not claimed: anything about the Moon; other dates; a lens shaped differently from the forms above.
