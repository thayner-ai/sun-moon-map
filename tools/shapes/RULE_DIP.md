# Magnetism rematch: predict held-out observatories (written 2026-12-13, before running)

Why: the one-magnet proof (magnet.py, shapes card E) was left unscored because its pass rule
("median dip <= 5 deg and median strength <= 10%") could be met by fitting half the stations.

Data: the same 32 INTERMAGNET observatories (data/magnetic-observatories.json), same placement of each
observatory on each shape (8 nearest fitted places), same shapes: plane, free3d, hollow, bowl, torus.

Model: K point magnets (K = 1 and K = 2), each with position (3) and moment (3) fitted: 6K numbers.
Same misfit weights as before: dip / 5 deg and ln(strength) / 0.10.

Test: leave-one-out. For each observatory, fit on the other 31, then predict its dip and strength.
Scores (on the 32 predictions): RMS dip error (deg) and RMS strength error (%).
Same fitting effort for every shape: the same 12 starts per fit, same seed.

Winner rule: the shape with the lowest held-out RMS dip error (best K for that shape).
A second shape within 10% of the winner's RMS dip ties it. Strength is reported alongside, same rule.
Declination is not scored here (it needs a north from each shape's own Sun fit; see card E).

Second-eyes review required before anything goes on the site.

## Amendment 1 (2026-12-13, after the first run; disclosed)
First run: free3d and hollow are mirror images of one geometry (flip "up" and the magnet's sign), so their
scores must match. With K=1 they did (8.4 deg); with K=2 they didn't (7.3 vs 5.6 deg), which shows the fits
were stopping in different local minima. Change, applied to every shape alike: 24 random starts per fit
(was 12), plus 4 warm starts for K=2 built from that fold's best K=1 magnet with a small second magnet added.
Rules for scoring and the winner are unchanged. First-run numbers stay in data/magnet-loo-run1.json.
