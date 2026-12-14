# Squashed globe test: historical meridian arcs (written 2026-12-14, before fitting)

Why not the 2,449 links: they are WGS84 geodesics from published coordinates; WGS84 IS a squashed globe
(1/298.257), so testing an ellipsoid on them only returns that input. These arcs are independent:
ground lengths from measured baselines and triangulation, ends located by star observations.

Data: data/meridian-arcs.json (8 arcs: Peru, four Delambre-Mechain sections, three Lapland surveys), sources there.
Length of one degree on each arc = length / amplitude.

Models for degree length L at mean latitude phi:
- Round (sphere): L constant. 1 number. The classic flat map (north-centered, evenly spaced latitude rings)
  predicts the same thing, so this test cannot separate flat from round; it separates round from squashed.
- Squashed or stretched (ellipsoid): L = (pi/180) a(1-e2)/(1 - e2 sin^2 phi)^1.5, e2 may be negative (stretched
  at the poles, the Cassini "lemon"). 2 numbers. Flattening f = 1 - sqrt(1 - e2).
Score: least squares on relative misfit; BIC = n ln(RSS/n) + k ln n. Lower wins; a gap under 2 is a tie.
Also: leave-one-out prediction of each arc; flattening with a bootstrap interval over arcs.
Sensitivity (decided now): rerun without Maupertuis (his arc was later found too long) and with only the
three Lapland surveys' best (Svanberg) to avoid counting one region three times.
Comparison only, not fitted: WGS84 f = 1/298.257.
Second-eyes review required before the site.
