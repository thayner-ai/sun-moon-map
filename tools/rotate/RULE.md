# Rotate the continents around the North Pole (written 2026-12-13, before running)

Map: the classic flat map centered on the North Pole (azimuthal equidistant from each place's published
latitude/longitude: radius = (90 - lat) x 111.2 km, angle = longitude).
Freedom: each continent turns as one rigid piece about the pole by its own angle. Nothing else moves.
Continents (by latitude/longitude boxes, listed in rotate.py): North America, South America, Europe-Asia,
Africa, Oceania (Australia, NZ, Pacific south of the equator), Antarctica. 6 angles, Europe-Asia held at 0
(only differences matter), so 5 fitted numbers.
Fit: choose the angles that minimize RMS percent error over the southern links (both ends south of the
equator) of the 2,449 measured links (data/onemap.json). Many random starts.
Report: southern links within 2%, all links within 2%, RMS error of each, the four southern flight speeds,
next to the same map with no turning, the best-fit flat plane (2,082 of 2,449 within 2%), and the globe.
Expectation stated before running [Likely]: no better than the free south-only flat fit (1.06% RMS),
because turning whole continents is less freedom than moving every place.

## Note after running (disclosed)
North America has no southern links, so the southern fit leaves its angle unconstrained (the optimizer put it
at -232 deg, which only damages the all-links score). Reported with North America held at 0, as Europe-Asia is.
Added for context (not part of the fit): median error, and the same southern links on the best-fit flat plane
and the globe from data/onemap.json.

## Review (2026-12-14, separate agent, from the repo alone): FAIL on two supporting claims, core holds
- Reproduced byte for byte; turning cannot change within-piece distances (691 of 747 southern links): median 61% stays.
- Withdrawn: the four "after turning" flight speeds. South America + Antarctica share a free turn (same objective
  from -60 to +120 deg), so their speeds are not a result.
- Withdrawn: "cross-ocean 51.6% -> 22.8%". The 56 between-piece links come mostly from where the boxes are drawn
  (Indonesia/PNG split at -8 deg, Madagascar-Mascarenes, Tierra del Fuego-Antarctic Peninsula).
- Kept, checked by the main session: Africa vs Oceania is pinned; no relative turn puts JNB-PER and SYD-JNB both at
  400-650 mph (closest about 414 and 731 mph; globe 535 and 576).
- Reworded: the per-latitude east-west correction is the globe's curve; no single flat sheet applies it everywhere.
