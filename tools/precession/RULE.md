# Rule: precession test with Ulugh Beg's star catalog (committed before any run, 12/13/2026)

Data: data/catalogs/ulughbeg-1437-vizier.tsv, the machine-readable Ulugh Beg catalog (Verbunt & van Gent 2012, A&A 544, A31; VizieR J/A+A/544/A31/ulughbeg, exported from the Harvard mirror 2026-12-14 01:22 UTC). Ecliptic longitude Elon and latitude Elat as measured by Ulugh Beg for equinox 1437 (Tier A: direct historical observation). Modern positions: the file's _RA.icrs / _DE.icrs, which VizieR computed from Hipparcos for epoch 1437 (proper motion applied, J2000 frame; Tier B: modern catalog). [SUPERSEDED: wrong, see 'First run discarded' below; the test uses Hipparcos I/311/hip2.]

Stars used: identification flag I = 1 (secure), not marked 'c' (copied from Ptolemaios via al-Sufi), Elon and Elat present, and a Hipparcos number present.

For each star: modern ecliptic longitude and latitude in the J2000 frame (obliquity 23.4392911 deg), then dl = l(J2000) - l(Ulugh Beg), db = b(J2000) - b(Ulugh Beg), in arcminutes, dl wrapped to +-180 deg.

Models (each gets one free zero-point offset in longitude and one in latitude for the catalog's instrument errors, so the offsets are not credited to precession):
- M0 No drift: the sky has not moved since 1437. Predicted dl = 0, db = 0. (Offsets 2.)
- M1 One steady rotation about the ecliptic pole (one free shift): dl = s, db = 0. Fits a flat map with a slowly turning dome as well as a globe with a wobbling axis. (2 numbers: s and the latitude offset.)
- M2 Globe precession theory (IAU, via Astronomy Engine's rotation from J2000 to the true ecliptic and equinox of date 1437.0): predicted positions of date compared with Ulugh Beg directly; no free shift. (Offsets 2.)

Scoring: robust spread of residuals (1.4826 x median absolute deviation) and median, in arcminutes, for longitude and latitude; and the fitted shift s with its implied rate s / 563 yr in arcseconds per year, compared with M2's predicted shift.

What this can and cannot show: it tests whether the 1437-to-today drift is one steady rotation about the ecliptic pole, and whether its size matches the globe's precession theory. A flat map with a turning dome can match M1 exactly with the same one number, so this test does not separate flat from globe on its own. The IAU precession rate is itself measured largely from star catalogs over time, so agreement with M2 is a consistency check, not an independent proof of shape.

## First run discarded (12/13/2026)
The file's _RA.icrs/_DE.icrs columns are not Hipparcos positions: they are VizieR's conversion of Ulugh Beg's own ecliptic coordinates into ICRS at epoch 1437, using the standard precession model. Comparing them with Ulugh Beg's longitudes compares the catalog with itself run through the globe's precession math (globe residual spread came out 0.009 arcmin, against Ulugh Beg's measuring error of about 22 arcmin). The run was circular and its numbers are not used. The test needs independent modern positions: Hipparcos (new reduction, VizieR I/311/hip2) positions and proper motions for the listed HIP numbers, propagated to 1437. Everything else in this rule stays as written.

## Review notes (12/13/2026, pass with notes)
- 862 stars pass the selection; 3 of their HIP numbers are not in the Hipparcos subset, so 859 are used.
- Per-star globe residuals match the paper's own Dl/Db columns (median difference -0.27', latitude within 0.03'). The paper reports a longitude offset of about -10' and a latitude offset of about 7' for Ulugh Beg, the same as found here.
- The one-turn rate 49.1"/yr includes Ulugh Beg's -10' zero point; the theory value is 50.2"/yr.
- The ecliptic's own motion adds at most about 1.3' to the latitude-band pattern; the pattern is in the catalog, mainly a southern-band effect, and partly follows the stars' longitudes. Exploratory.
- The globe's precession rate is physically explained (the Sun and Moon pulling on Earth's equatorial bulge), but the bulge value is calibrated from the observed precession, so the rate is not an independent prediction.

## Second epoch: Tycho Brahe (rule added 12/13/2026, before any Tycho run)
Data: data/catalogs/tycho-brahe-1601-vizier.tsv, Verbunt & van Gent 2010, A&A 516, A28 (VizieR J/A+A/516/A28, table Tycho-Brahe: the emended Kepler 1627 edition; equinox 1601 per the file header), exported from the Harvard mirror 2026-12-14. Only the first table (Tycho-Brahe) is used, not the 'variant' table.
Stars used: identification flag I = 1, Elon and Elat present, HIP present in the Hipparcos file (I/311/hip2). Hipparcos positions propagated to 1601.0 with each star's proper motion; everything else exactly as for Ulugh Beg (same three models, same scoring, VizieR-computed _RA/_DE columns not used).
Steadiness check: the one-turn shift for 1601 -> J2000 (399 years) and for 1437 -> J2000 (563 years). A steady drift gives the same rate per year from both, after each catalog's own zero point is allowed for by comparing each with the globe theory's predicted shift. Report both rates, both theory residuals, and the shift between the two catalogs on their common stars (HIP matches, both I = 1).

- Code fix before reporting (12/13/2026): the first two-epoch run printed a field that only repeated the theory rate, and applied Ulugh Beg's zero point with the wrong sign in the common-star rate. Both fixed; the rule is unchanged.
- Review notes on the two-epoch run (12/13/2026, pass with notes): the code fix changed the common-star rate from 40.8 to 48.3"/yr (sign of the zero point). HIP 12828 appears twice in Ulugh Beg, so 647 unique common stars, not 648. Zero points for the common-star rate are now taken on the common stars themselves (Ulugh Beg about -13.6', Tycho -0.12'), with a bootstrap range; the earlier all-star zero points made the gap look larger than it is. Per-star globe residuals match the editors' Dlon/Dlat columns (median +0.29', the nutation in longitude at 1601, since Astronomy Engine uses the true equinox; rate effect 0.04"/yr). Epoch 1601.0 matches the editors' equinox (1600 completed). Not reported for the two-epoch run, unlike the rule's wording: the no-drift model and the latitude offsets per model (the no-drift model misses by the full shift in both catalogs). Script rerun after these changes; headline Tycho and Ulugh Beg numbers unchanged.
