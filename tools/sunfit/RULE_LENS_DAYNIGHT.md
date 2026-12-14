# Rule: atmospheric-lens Sun vs measured day/night and sunset size (committed before any run, 12/13/2026)

Model (from RULE_OPTICS.md, part B): source above the flat map (azimuthal equidistant from the north pole) at height h, on a circle of radius r = (90 - dec) x 111.195 km around the pole; seen zenith angle = g(geometric zenith angle), g increasing. Any such lens whose bending depends only on the angle (1, 2 or 3 bending numbers, any h) sets the Sun when the geometric zenith angle passes one fixed value z_set, that is when the horizontal distance to the source passes D = h tan(z_set). So for visibility, every version of the lens reduces to one number D. Assumed: the lens is the same everywhere and on every date (D constant). dec for each date from Astronomy Engine (Tier B), used only to place the Sun's circle, as the app's flat map does.

Measured facts used (Tier A, from Evidence tests 1 and 10):
1. McMurdo (77.85 S) has the midnight sun on Dec 21 (resident log): the whole circle within D -> D >= rho + r.
2. Vostok (78.464 S) gets at least 22.9 h of sunshine a day in December (station climate table): D >= distance at which 22.9 h of the circle are within D.
3. Ostia (41.735 N) saw the Sun set on Feb 2, 2011 and Aug 11, 2009 (Sigismondi): part of the circle beyond D -> D < rho + r on each date.
Pass if one D satisfies all four; otherwise the angle-only lens is ruled out by these records.

Size (reported): for the two fitted 1-number lenses in data/sunfit-optics.json (all and clean), the Ostia Feb 2, 2011 sunset-to-noon vertical size ratio = noon slant distance / sunset slant distance (the lens's angular stretch along the vertical is the same factor at both times for a 1-number lens). Measured 1.011, tolerance 3% as Evidence Test 10.
