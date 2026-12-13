# Rule: flat circling Sun vs globe, on measured noon Sun angles (committed before any run, 12/13/2026)

Data: data/sun-angles-tierA.json (22 rows). Signed angle z from vertical: + = shadow points north (Sun to the south), - = shadow points south. Sign taken from the printed angle.

Flat model (the app's map: azimuthal equidistant from the north pole): a place sits at ground radius rho = (90 - lat) x 111.195 km from the pole. At local noon the Sun stands on the place's own meridian (this is what local noon means), at radius r_d from the pole and height h. tan z = (r_d - rho) / h. Free: one r_d per measurement date (4 dates) + one h = 5 numbers.

Globe model: z = lat - dec_d. Free: one dec_d per date = 4 numbers.

Fit: least squares on z in degrees. Report RMS, worst miss, and BIC = n ln(RSS/n) + k ln(n). Run twice: all 22 rows, and without the flagged-sign/copy rows (Meier 2023-09-22, Rio de Janeiro). Lower BIC wins; a BIC gap under 2 is "no clear winner".

Not claimed: anything about the Moon (no measured Moon angles collected); simultaneity (noon readings); places' latitudes are taken as printed, and the flat map's radii come from those latitudes.
