# Evidence page — every measured number and its source

All sources accessed 2026-11-29. Model numbers come from the app's own code (index.html: Flat-Earth view `feXY`/`feDist`, `FE_SUN=8794`, `FE_MI=69.09`; `positions()` for Sun/Moon), cross-checked with astronomy-engine (npm). The calculation script is committed as tools/evidence-calc.js (header explains setup).

"Computed table" = a published table that is itself calculated from an ephemeris, not a sighting.

## Test 1 — 24-hour sun, Antarctic stations (Dec 21, 2025)
| Number | Value | Source | Type |
|---|---|---|---|
| McMurdo midnight sun | ended Feb 20, 2023; resumes after Oct 24, 2023 (2023 dates applied to Dec 2025, not one season) | https://brr.fyi/posts/sunset | Resident log |
| Vostok mean December sunshine | 708.8 h | https://en.wikipedia.org/wiki/Vostok_Station (climate table; row uncited on Wikipedia; AARI original not reachable) | Measured (secondary) |
| Vostok coordinates | 78°27′52″S 106°50′14″E | same | — |
| South Pole: one sunrise/one sunset per year; last sun Mar 20, 2024 | — | https://www.noaa.gov/stories/sunset-at-south-pole-signals-6-months-of-darkness (Apr 4, 2024) | Agency report |
| Coastal "couple of weeks around Christmas" quote | — | https://www.antarctica.gov.au/about-antarctica/environment/weather/sunlight-hours | Agency |
| Rothera | Not measured (no dated station statement found; en.wikipedia.org/wiki/Rothera and timeanddate Rothera blocked) | — | — |

## Test 2 — Sunrise/sunset Dec 21, 2025 (all Computed table)
| City | Rise | Set | Day length | Source |
|---|---|---|---|---|
| Sydney (AEDT) | 5:40 am | 8:05 pm | 14:24:46 | https://timeanddate.com/sun/australia/sydney?month=12 |
| Buenos Aires (ART) | 5:37 am | 8:06 pm | 14:28:51 | https://timeanddate.com/sun/argentina/buenos-aires?month=12 |
| Cape Town (SAST) | 5:31 am | 7:57 pm | 14:25:06 | https://timeanddate.com/sun/south-africa/cape-town?month=12 |
| New York (EST) | 7:16 am | 4:31 pm | 9:15:16 | https://timeanddate.com/sun/usa/new-york?month=12 |
| Tokyo (JST) | 6:47 | 16:31 | (transit 11:39, alt 30.9°) | https://eco.mtk.nao.ac.jp/koyomi/dni/2025/s1312.html.en (NAOJ) |
USNO API (aa.usno.navy.mil/api/rstt/oneday) was unreachable from this session (robots/proxy).

## Test 3 — Polaris
| Polaris J2000 | RA 02h 31m 49.09s, Dec +89° 15′ 50.8″ | https://wikiwand.com/en/articles/Polaris | Catalog (globe input) |
Measured altitudes: Not measured.

## Test 4 — Flights (FlightConnections; fastest scheduled block time — a published schedule, not flown-time records)
| Route | Time | Airlines | Published distance | Page last updated | URL |
|---|---|---|---|---|---|
| SYD→SCL | 12 h 50 m | LATAM, Qantas | 7,043 mi | 11-29-2026 | https://www.flightconnections.com/flights-from-syd-to-scl |
| SCL→SYD | 15 h | LATAM, Qantas | 7,043 mi | 11-29-2026 | https://www.flightconnections.com/flights-from-scl-to-syd |
| JNB→PER | 9 h 40 m | Qantas, SAA | 5,160 mi | 11-29-2026 | https://www.flightconnections.com/flights-from-jnb-to-per |
| PER→JNB | 11 h 10 m | Qantas, SAA | 5,160 mi | 11-29-2026 | https://www.flightconnections.com/flights-from-per-to-jnb |
| AKL→EZE | 12 h | China Eastern | 6,404 mi | 11-29-2026 | https://www.flightconnections.com/flights-from-akl-to-eze |
| EZE→AKL | 14 h 40 m | China Eastern | 6,404 mi | 11-24-2026 | https://www.flightconnections.com/flights-from-eze-to-akl |
| SYD→JNB | 14 h 30 m | Qantas | 6,846 mi | 11-29-2026 | https://www.flightconnections.com/flights-from-syd-to-jnb |
| JNB→SYD | 11 h 55 m | Qantas | 6,846 mi | 11-24-2026 | https://www.flightconnections.com/flights-from-jnb-to-syd |
| PER→LHR | 17 h 50 m | Qantas | 9,010 mi | 10-31-2026 | https://www.flightconnections.com/flights-from-per-to-lhr |
| LHR→PER | 16 h 45 m | Qantas | 9,010 mi | 11-18-2026 | https://www.flightconnections.com/flights-from-lhr-to-per |
| 787-9 cruise | 490 kt TAS, Mach 0.85 | https://skybrary.aero/aircraft/b789 |
| Jet stream max | > 275 mph | https://www.noaa.gov/jetstream/global/jet-stream |
SYD→SCL 770 min and SCL→SYD 900 min also match the app's existing FlightConnections data (index.html, Nov 2026).
Airport coordinates used for model distances (reviewer confirmed within 0.01° of OurAirports) (SYD −33.9461,151.1772; SCL −33.3930,−70.7858; JNB −26.1392,28.2460; PER −31.9403,115.9669; AKL −37.0082,174.7850; EZE −34.8222,−58.5358; LHR 51.4700,−0.4543) — from memory, not separately sourced; errors of ~0.01° change distances by < 1 mi.

## Test 5 — Day length
Dec values as Test 2. Tokyo Jun 21, 2025: rise 4:25, transit 11:43 (alt 77.8°), set 19:00 JST — https://eco.mtk.nao.ac.jp/koyomi/dni/2025/s1306.html.en (Computed table).
Vostok: Dec sunshine 708.8 h; "no sunshine at all between May and August" — https://en.wikipedia.org/wiki/Vostok_Station.
Southern June tables: Not measured (timeanddate ?month=6 and sunrise-sunset.net blocked).

## Test 6 — Lunar eclipse Mar 3, 2026
| NASA phase table (prediction, reference only) | pen 8:44, partial 9:50, total 11:04–12:03, partial ends 13:17, pen ends 14:23 UTC | https://science.nasa.gov/moon/eclipses/march-2026-total-lunar-eclipse-your-questions-answered/ (Jan 29, 2026) |
| Photos: total phase over Price, Utah; total + waning partial over Ho Chi Minh City "soon after sunset" (no clock times) | https://www.space.com/stargazing/lunar-eclipses/the-total-lunar-eclipse-2026-dazzles-in-incredible-photos-from-around-the-world (Mar 4, 2026) |
Timed contact observations: Not measured.

## Test 7 — Moon orientation
Quote: "From Earth's northern hemisphere, the Moon's north pole appears at the top" (south pole at top from the south) — https://www.planetary.org/articles/can-the-moon-be-upside-down (Kate Howells, Sep 25, 2020). Qualitative; no angle.

## Test 8 — Noon Sun angle, Mar 21, 2018 (ESA CESAR PDF)
https://cesar.esa.int/upload/201808/eratosthenescaude21mar2018_v2_03apr2018.pdf
| Site | Coords | Stick | Shadow | Shadow angle | Sun altitude (90 − angle) |
|---|---|---|---|---|---|
| Caude | 40°27′33.46″N 3°52′31.28″W | 100 cm | 86.0 cm | 40.6955° | 49.30° |
| Caude | same | 100 cm | 83.9 cm | 39.9966° | 50.00° |
| Granada | 37°10′36.62″N 3°35′54.30″W | 101 cm | 76.5 cm | 37.1412° | 52.86° |
Flat Sun height fit: least squares over all three points above (52.86°, 49.30°, 50.00°) → H = 3,295 mi (RMS 0.48°); predictions Granada 52.30°, Caude 49.92°. All points scored.
Reykjavik / Quito / Sydney / Ushuaia: Not measured (model predictions only).

## Test 9 — Sigma Octantis
| σ Oct J2000 | RA 21h 08m 46.86357s, Dec −88° 57′ 23.3983″ | https://en.wikipedia.org/wiki/Sigma_Octantis |
Measured altitudes: Not measured.

## Test 10 — Sun's size
| Sunset duration, Ostia, Feb 2, 2011 (direct measurement) | 190 ± 1 s, naked eye |
| Derived vertical diameter, Feb 2, 2011 | 1970 ± 10″ (rate 15·cos lat·cos az, az from ephemeris; ephemeris 1947.6″) |
| Derived vertical diameter, Ostia, Aug 11, 2009 (video) | 1865.2 ± 1.0″ (ephemeris 1894″) | https://arxiv.org/pdf/1106.2201 (Sigismondi) |
| Solar radius from SOHO/MDI | 960.12 ± 0.09″ | https://arxiv.org/abs/1203.4898v1 (Emilio, Kuhn, Bush & Scholl 2012) — abstract does not state "at 1 AU" explicitly; page assumes the standard 1 AU reference |
Ostia coordinates used: 41.735 N, 12.282 E (reviewer: matches the paper). Model results with H = 3,295 mi: Feb 2011 globe 1948.4″, flat 1077″ (ratio 0.553); Aug 2009 globe 1894.9″, flat 757″ (ratio 0.399).

## Test 11 — Total solar eclipse, Aug 2, 2027 (upcoming, not scored)
| Number | Value | Source | Type |
|---|---|---|---|
| Greatest eclipse | 25°30.2′N 33°11.0′E, 10:06:37 UT1, 6m 22.6s, path 257.7 km | https://eclipsewise.com/solar/SEprime/2001-2100/SE2027Aug02Tprime.html (NASA/Espenak) | Prediction |
| City totality times, path, partial outlines | data/eclipse-2027-08-02.json | tools/eclipse-2027.js (Astronomy Engine) | Computed |
| Posted city times | Luxor 6m21s … Málaga 1m51s | @todayyearsold Instagram post, Dec 2026 | Prediction |
Accessed 2026-12-12. Score after Aug 2, 2027 against timed observer reports (±10 s).

## Test 12 — Compass declination and dip (Dec 2023 monthly means, provisional)
| Observatory | D | I | Source |
|---|---|---|---|
| Hartland (50°59′42″N 4°29′02″W) | −0° 42.0′ | 66° 00.6′ | https://eap.bgs.ac.uk/data_service/data/bulletins/had/2023/had_dec23.pdf |
| Jim Carrigan, Prudhoe Bay (70°21′22″N 148°47′56″W) | 14° 54.4′ | 80° 46.6′ | https://geomag2.bgs.ac.uk/data_service/data/bulletins/jco/2023/jco_dec23.pdf |
| King Edward Point (54°16′55″S 36°29′35″W) | −6° 54.0′ | −56° 15.8′ | https://eap.bgs.ac.uk/data_service/data/bulletins/kep/2023/kep_dec23.pdf |
Globe values: WMM2020 (npm geomagnetism) at Dec 15, 2023. Accessed 2026-12-12.


## Test 14 — Long-distance sightlines (accessed 2026-12-24)
| Number | Value | Source | Type |
|---|---|---|---|
| Wallace 1870: markers 13 ft 4 in above water, 6 mi bridge to bridge, middle at 3 mi | — | https://people.wku.edu/charles.smith/wallace/zCarpenter1870Field1.pdf (Carpenter, referee for Hampden, The Field, Mar 1870; note says middle disc left 9 ft 4 in) | Observation report |
| Wallace 1870: curvature at the middle signal | "about 5 1/2 ft." | https://people.wku.edu/charles.smith/wallace/S162-163.htm (Wallace, The Field, Apr 2 and 16, 1870) | Observation report |
| Middle disc "considerably higher" than signal A; attributed to magnification | — | https://people.wku.edu/charles.smith/wallace/zParallax1873ZeteticAstronomyExcerpt.pdf | Observation report (flat side) |
| Rowbotham Experiment 1: eye ~8 in, flag top 5 ft, 6 statute miles, "distinctly visible throughout" | — | https://sacred-texts.com/earth/za/za06.htm (Wikipedia gives 3 ft flag and 1838) | Observation report |
| Oldham 1901: middle pole ~6 ft higher; Blount 1904: camera 2 ft, sheet 6 mi | — | https://en.wikipedia.org/wiki/Bedford_Level_experiment | Secondary |
| Stoney Creek: ~423 ft of CN Tower hidden; eye 8 ft (assumed); 31–32 mi; tower 1,815 ft | — | https://www.metabunk.org/threads/views-of-toronto-from-hamilton-and-fort-niagara-illustrate-earths-curvature.8149/ (posts #29–#32, Sep 2019) | Forum photo analysis |
| Notre-Dame de la Garde 162 m; Canigou 2,784 m; 252.414 km; k = 0.16; dates ~Feb 10, Oct 30 | — | https://www.imcce.fr/newsletter/medias/2021/02/docs/Notre_dame_de_la_garde_new.pdf (P. Rocher, IMCCE) | Analysis |
| Canigou seen from Marseille at sunset; von Zach 1808 | — | https://en.wikipedia.org/wiki/Canig%C3%B3 | Secondary |
| Finestrelles 2,826 m; Jul 16, 2016 dawn; Marc Bret; 443 km to Pic Gaspard | — | https://en.wikipedia.org/wiki/Pic_de_Finestrelles, https://beyondrange.wordpress.com/2016/08/03/pic-de-finestrelles-pic-gaspard-ecrins-443-km (blog gives 2,820 m) | Photo record |
| Pic Gaspard 3,883 m (the 493.07 km record of Dec 15, 2024 is a separate sighting, by Richard Jezik from Giresun, Turkey) | — | https://en.wikipedia.org/wiki/Pic_Gaspard | Secondary |
| Chicago: "a dozen or so" tallest buildings on a normal day; ~53 mi; Tower Hill 250 ft | — | https://www.abc57.com/news/skyline-skepticism-the-lake-michigan-mirage | News |
| Chicago superior mirage (Young, Fraser) | — | https://www.pbs.org/wgbh/nova/article/the-perfectly-scientific-explanation-for-why-chicago-appeared-upside-down-in-michigan | News |
| k = 0.13 (Gauss); −4 to +16 at 1.8 m over grass, sunny days | — | https://ddfe.curtin.edu.au/models/ERTM2160/pdf/Hirt2010_JGR_D21102_refraction_av.pdf (Hirt et al. 2010, JGR 115, D21102) | Peer reviewed |
Model numbers: R = 3,958.8 mi; globe hidden = (d − √(2R′h))² ÷ (2R′), R′ = R ÷ (1 − k); flat hides nothing for k ≥ 0. Computed in line-of-sight.html (same formulas).

## Test 15 — Flight instruments: gyros sense the Earth turning (accessed 2026-12-24)
| Number | Value | Source | Type |
|---|---|---|---|
| Earth rotation rate | ω = 7,292,115 × 10⁻¹¹ rad/s (= 15.0411°/h) | https://www.unoosa.org/pdf/icg/2012/template/WGS_84.pdf | Standard |
| Ring sizes (G 4×4 m; C-II 1×1 m; UG1 21×17.5 m, P 77 m; UG2 21×39.7 m, P 121.4 m); Wettzell 49.14441 N; Cashmere 43.57694 S; Sagnac G 0.349, C-II 0.079, UG1 1.513, UG2 2.177 kHz | — | https://arxiv.org/pdf/0707.1377 (Schreiber et al., Tables 1–2) | Peer/preprint |
| G 348.6 Hz (Table 1; 348.635 Hz nominal value subtracted); C-II 79.4 Hz; Δf = 4A·Ω/(λP) | — | https://arxiv.org/pdf/physics/0406156 | Peer/preprint |
| G ring 4 m sides, beat 348.5 Hz | — | https://www.tum.de/en/news-and-events/all-news/press-releases/details/tum-makes-first-daily-current-measurements-of-changes-in-the-earths-rotation | Press release |
| Laseref V alignment: 5 min at equator to 10 min at 70°, extended up to 82.5° | — | https://spaces.awi.de/download/attachments/318727449/Laseref-V_ProductInfo.pdf?api=v2 (Honeywell, hosted by AWI) | Manufacturer |
| 737NG: 5 min equator to 17 min at 78°15′; computes own latitude, compares with entered | — | https://www.slideshare.net/slideshow/b737ng-irs/16543375 | Secondary (training slides) |
| 747 FCOM high-latitude alignment above 70°12′, 17 min; ADIRU limit 78°14.75′ | — | https://www.pprune.org/tech-log/printthread-621226-latitude-limitations-use-irs-3.html | Secondary (forum quotes) |
| IRS aligns to true north from Earth rotation; Schuler loop 84.4 min | — | https://skybrary.aero/node/23530 | Reference |
| UG1 measured: "an Earth-induced Sagnac frequency of 1513 Hz" | — | https://portal.fis.tum.de/en/publications/design-and-initial-operation-of-a-367-msup2suprectangular-ring-la/ (Dunn et al. 2002, Applied Optics 41(9), 1685–1688) | Peer |
| UG2 2,177 Hz is the Table 2 value of arXiv:0707.1377 (the paper says observed values are used for the newer lasers) | — | https://arxiv.org/pdf/0707.1377 | Peer/preprint |
| WP-3D (Carousel-IV INS, ~100 m/s): Schuler ground-speed errors ≈ ±1 m/s | — | https://www2.mmm.ucar.edu/people/burns/files/jtech99_v16_khelif_p3paper.pdf (Khelif, Burns & Friehe 1999) | Peer |
| NCAR Schuler form 2π/5067 s; position errors < 1.0 nmi/h within spec | — | https://ncar.github.io/aircraft_ProcessingAlgorithms/3-the-state-of-the-aircraft | Technical doc |
| Platform rotates at Earth rate + vehicle transport rate | — | https://ocw.mit.edu/courses/16-07-dynamics-fall-2009/2ebdf0f79724d62c7f183da7db44a0a2_MIT16_07F09_Lec31.pdf (MIT OCW 16.07, Lec 31) | Course |
| Heading indicator: friction drift depends on condition, can be excessive (p. 8-20); up to 15°/h from Earth rotation; check ~every 15 min; dip | — | https://www.faa.gov/sites/faa.gov/files/10_phak_ch8.pdf (PHAK ch. 8, pp. 8-20, 8-22, 8-25–26) | Handbook |
| ω sin latitude drift, latitude nut, transport wander | — | https://en.wikipedia.org/wiki/Heading_indicator (cites Bowditch pp. 93–94 and Peck 1944) | Secondary |
| Semicircular canal threshold ≈ 2°/s | — | https://www.faa.gov/pilots/training/airman_education/topics_of_interest/spatial_disorientation | FAA |
| Attitude indicator re-erects ≈ 8°/min (pendulous vanes) | — | https://www.faatest.com/books/IFRH/4-4.htm (older IFH edition, third-party mirror) | Handbook mirror |
Model numbers: λ = 632.8 nm; R = 6,371 km = 3,440.06 nmi; g = 9.80665; Schuler T = 2π√(R/g) = 5,064 s; transport rate at 500 kt 8.33°/h. Flat R-tuned INS: θ′ = v_c/R, e′ = −gθ → v_c = v cos(ω_s t) (checked by numeric integration). Illustrative globe level error 0.1 mrad (not measured).

## Schumann resonance layer (index.html, plugin 75-schumann.js)
- Lightning: NASA LIS/OTD 0.5° High Resolution Full Climatology V2.3.2015 (Cecil 2015, doi:10.5067/LIS/LIS-OTD/DATA311; NASA data, no use restrictions). Summed to 2.5° land/water cells in data/lightning-lisotd.json by tools/schumann/build-lightning.py. GHRC is not reachable from the build machine, so the file came from a public GitHub course copy (bausteine-der-datenanalyse/m-einlesen-strukturierter-datensaetze, skript/01-daten/LISOTD_HRFC_V2.3.2015.nc). Check: total 46.20 flashes/s vs 46 in Cecil, Buechler & Blakeslee (2014), Atmos. Res. 135–136, 404–414.
- Daily cycle: Liu & Zipser (2008), GRL 35, L04819, Table 2 (first-harmonic phase/amplitude of TRMM LIS flashes: land 17:30/52%, ocean 02:33/21%, Amazon 16:22/52%, Congo 17:17/47%, Indonesia 17:47/54%).
- Chimney times in SR records (~8, 15, 20 UT; Nagycenk 47.6°N 16.7°E among six stations): Williams et al. (2021), JGR Atmos. 126, e2020JD033526.
- Global lightning daily swing 35%: Mach, Blakeslee, Bateman & Bailey (2011), XIV ICAE, Rio de Janeiro (NTRS 20110016037).
- Measured modes 7.8, 14.1, 20.3, 26.3, 32.5 Hz and ideal 10.6, 18.4, 26.0 Hz: Madden & Thomson (1965) as quoted by Beamish & Tzanis (1986), JATP 48, 187–203 (also the ~63 km dividing line between lowering and raising the notes). Lightning file: its history attribute names V2.3.2014, converted with NCO in 2016; total checked against Cecil 2014.
- D-region heights ~70 km day / ~90 km night: Wikipedia, "Earth–ionosphere waveguide".

## Live aircraft layer (index.html plugin 48-aircraft.js, relay api/aircraft.js; accessed 2026-12-26)
- Primary: airplanes.live REST API, https://airplanes.live/api-guide — `/v2/point/{lat}/{lon}/{radius}` (max 250 nm), `/v2/hex/{hex}`; 1 request per second; "No SLA, No Uptime Guarantee, Non-Commercial Use". Credited on the map card and panel ("Data: airplanes.live").
- Fallback: adsb.fi open data, https://github.com/adsbfi/opendata — `/api/v3/lat/{lat}/lon/{lon}/dist/{dist}` (max 250 nm; v2 lat/lon is deprecated), `/api/v2/hex/{hex}`; 1 request per second; "personal, non-commercial use only"; must cite adsb.fi and link to its home page (the card links https://adsb.fi/).
- Field meanings (both are ADS-B Exchange v2 compatible): https://www.adsbexchange.com/?p=1897 — hex, flight (callsign), r (registration), t (ICAO type), lat/lon, alt_baro (feet or "ground"), gs (knots), track (true, degrees), seen_pos (seconds), lastPosition when lat/lon are over 60 s old.
- Followed aircraft: N72288, 1969 Cessna TU206D, Idaho Falls, ID, Mode S hex A9AE8B (FAA aircraft registry).
- Not verified from the build environment: the live endpoints themselves (outside hosts are blocked there); the relay was tested with mocked responses built from the documented format.

## Real FAA charts on one flat table (faa-charts.html, Evidence Test 16)
- Sectional corners (SW/NW/SE/NE), scale 1:500,000, LCC "based on standard parallels 5°20′ apart", Table 1.2 bands (40°–48° → 41°20′/46°40′; 32°–40° → 33°20′/38°40′), graticule accuracy ±0.020 in on the overall diagonal (§1.2.2), "Every effort should be made to match adjoining charts" (§1.2.2), north/east overlap .100″ past the trim line (§2.1.3), 30′ graticule (§3.5.3): FAA/IAC, IAC 2 VFR chart specifications, 21 Oct 2026 — https://www.faa.gov/air_traffic/flight_info/aeronav/iac/media/IAC2/IAC-2-21OCT2026-complete.pdf
- GeoTIFF metadata sample: LCC 41.333333/46.666667, central meridian −121, origin 44.5, NAD 83 / GRS 80, "The image inside the neat line is georeferenced", 2nd-order polynomial, RMS ≤ 2 px — https://www.faa.gov/air_traffic/flight_info/aeronav/productcatalog/digitalproducts/raster
- Per-chart projection strings (lat_1, lat_2, lat_0, lon_0) for Seattle, Great Falls, Billings, Klamath Falls, Salt Lake City, Cheyenne, Denver: chartbundle/charts mapserv/mapfiles/includes/sec.inc, 2023-11-30 edition (secondary copy of the GeoTIFF headers; commit 846f18e) — https://github.com/chartbundle/charts
- Downloads page (edition 24 Dec 2026): https://www.faa.gov/air_traffic/flight_info/aeronav/digital_products/vfr/ — the zips on aeronav.faa.gov and the current Chart User's Guide (cug-complete_20260709.pdf) were blocked from the build machine; no printed sheet was measured.
- 1 in = 6.86 nm: https://www.faa.gov/air_traffic/flight_info/aeronav/productcatalog/vfrcharts/sectional/ ; 60 × 20 in folded to 5 × 10: FAA AIM 9-1 https://www.faa.gov/air_traffic/publications/atpubs/aim_html/chap9_section_1.html
- Isogonic lines "based on the five year epoch magnetic variation model": FAA Aeronautical Chart User's Guide 12th ed., p. 25 (university mirror) — https://faculty.wallin.wwu.edu/esci497_uas/readings/FAA/FAA_Aeronautical_Chart_Users_Guide_12thEd.pdf
- 39th-parallel arc: about 4,225 km = 2,625 statute mi for 48°46.0′ of longitude, Cape May to Point Arena; 37 telegraphic longitude stations; western section to Big Springs, Pikes Peak (1,685 km): Schott (1900), USC&GS, pp. 23–26 — https://forgottenbooks.com/it/download/TheTranscontinentalTriangulationandtheAmericanArcoftheParallel_10910518.pdf ; Point Arena 38°55.9′ N: https://www.hydro-international.com/content/article/the-longest-line
- Formulas: Snyder (1987) USGS PP 1395 eqs. 15-1–15-11 (checked against the EPSG GN 7-2 Texas South Central example to 0.01 ft); geodesics by Vincenty on GRS 80. Build: tools/faa-charts/build.py → data/faa-charts.json.
- Denver seam (40° N, 111°–104° W, 15 distinct 30′ ticks): Denver best-fitted to Salt Lake City + Cheyenne leaves a largest gap of 0.048 in = 0.38 mi, RMS 0.026 in (computed; not measured on paper).
- Independence of the arc: reduced to the parallel on Clarke's spheroid but checked against telegraph-timed star longitudes; a 14% length error would show as a ≈6.8° longitude mismatch (48.77° × 0.14). Semi-axis from this arc's data 6,377,897 ± 65 m with ellipticity 1/299.15: 1911 Encyclopædia Britannica, "Earth, Figure of the," vol. 8, p. 812 — https://kwx.liehendr.com/content/wikisource_en_all_maxi_2022-09/A/Page%3AEB1911_-_Volume_08.djvu/839 (EB1911 lists 29 telegraphic longitudes used; Schott lists 37 astronomic longitude stations).
- At the arc's actual latitude ≈38°56′: globe 2,627.4 mi (+0.09%), flat 3,003 mi (+14.4%). Flat would need ≈45.4° N (arc) or 44.0° N (straight line).

## Dome light simulator (dome-light.html, dome-light-core.js; accessed 2026-12-26; not a scored Evidence test)
- Sun 3,000 mi above Earth (Rowbotham); Sun and Moon 32 mi across (Flat Earth Society model); Sun, Moon and stars "inside a dome" (Davidson) — https://en.wikipedia.org/wiki/Modern_flat_Earth_beliefs
- Voliva: "The sun is only 32 miles across and not more than 3,000 miles from the earth" — https://en.wikipedia.org/wiki/Wilbur_Glenn_Voliva
- Heights implied by Rowbotham's and Voliva's own examples (2,606; 2,854; up to 3,819.7 mi) — https://www.nmsr.org/wp-content/uploads/2026/07/Height-of-Sun-FE.pdf (secondary analysis)
- Firmament = "the vast solid dome" of the Genesis narrative; no height given — https://en.wikipedia.org/wiki/Firmament ; "waters which were above the firmament": Genesis 1:7 (KJV). Dome height on the page is a free setting (no published figure found).
- Refractive indices: air 1.000273, crown glass 1.50–1.54 (1.50 used), ice 1.31; at 589.29 nm (the only ones the source gives a wavelength for): water 1.333, fused silica 1.458 — https://en.wikipedia.org/wiki/List_of_refractive_indices
- k = 0.13 — Hirt et al. 2010 (as in Test 14). Layer thickness default = 0.000273 ÷ (0.13 ÷ 3,958.8 mi) = 8.31 mi (computed).
- Earth Bond albedo 0.294 — https://nssdc.gsfc.nasa.gov/planetary/factsheet/earthfact.html ; Sun radius 695,700 km, apparent diameter 1,887–1,952″ (1,919″ at 1 AU) — https://nssdc.gsfc.nasa.gov/planetary/factsheet/sunfact.html
- Sun size through the day: Ostia sunset 1,970 ± 10″ vs ephemeris 1,947.6″ and sunset duration 190 ± 1 s (Test 10 source, Sigismondi arXiv:1106.2201); Dave Greg (NZ, Feb 12, 2016) filmed at 11°, 47°, 66°, "did not change at all", no numbers — https://www.metabunk.org/goto/post?id=188043
- Setting Sun: horizontal extent stays 32′, refraction changes only the vertical — https://arxiv.org/pdf/physics/0204060 (Néda & Volkán); sunset = upper limb disappears below the horizon — https://en.wikipedia.org/wiki/Sunset
- Equinox due east/west everywhere except the poles — https://earthsky.org/tonight/equinox-sun-rises-due-east-and-sets-due-west (Sep 20, 2026). Rule used: within 1.5° (the globe's own computed azimuths are off by up to 1.04°, Sydney sunrise, from refraction and declination drift).
- South Pole one sunrise/one sunset (NOAA, Test 1 source); December "Up all day", 23.5° at solar noon Dec 21 — https://www.timeanddate.com/sun/antarctica/south-pole?month=12&year=2025 (computed table); 24 h Sun time-lapse Dec 20, 2018, filmed at the SALSA field camp in Antarctica (not the South Pole) — https://usap.gov/news/4603
- Sunrise/sunset Dec 21, 2025: Test 2 tables (timeanddate, NAOJ).
- Sun −26.832 mag, full Moon −12.74 mag, 5 mag = 100× — https://en.wikipedia.org/wiki/Apparent_magnitude → ratio 10^((26.832 − 12.74) ÷ 2.5) = 433,311 (computed).
- Moonless clear night 0.002 lux; direct sunlight 32,000–100,000 lux — https://en.wikipedia.org/wiki/Lux
- Sun dogs ("mock suns" is the page's own term, not the Met Office's): ice crystals in cirrus, 22° — https://www.metoffice.gov.uk/learning/optics/parhelion . "No second Sun or bright ring from a dome" rests on an absence of reports (no source states it).
- Checks: tools/dome-light/check.py (hand recompute + node comparison); UI: tools/dome-light/ui-test.js.

### Dome light: Reflected Sun and Black sun (added 2026-12-26; accessed 2026-12-26)
- Reflected Sun: no published flat-Earth/firmament account found of the visible Sun as a reflection of a source elsewhere. Nearest: Sun as "a lens to something fiery outside our perceptual ability to see", focusing "a potent ray of this light through our firmament" — https://aure0sky.substack.com/p/aether-cosmology-heliocentric-and (May 2, 2024); Sun as a spot on a "personal celestial sphere", no "physical sun or moon" — https://publish.obsidian.md/shanesql/Shanes+FE+Model . Source place, height, path factor, size, reflectance, hidden direct view, ring gap: all [Guessing]; defaults from a small search (inside under the top, 10,000 mi, path × 0.8: best azimuth error 28.9°). Lights "in the firmament of the heaven": Genesis 1:17 (KJV).
- Rowbotham, Zetetic Astronomy (1881), Ch. XI pp. 138–151: lunar eclipse by "some kind of semi-transparent body", "a dark or 'non-luminous satellite'", "exists at no great distance above the earth's surface"; solar eclipse = "the moon passing between the sun and the observer" — https://sacred-texts.com/earth/za/za29.htm
- Flat Earth Society wiki "shadow object": "never seen in the sky, because it orbits close to the sun", ~5.15° tilt — reported by https://www.space.com/43086-flat-earthers-explain-lunar-eclipses.html (wiki.tfes.org not reachable from here); "Anti-moon", "semi-transparent" — https://www.scienceabc.com/nature/universe/what-is-a-flat-earth-eclipse.html
- Black sun causing night: no source found → dark-circle radius [Guessing], fitted to the globe night (best 8,050 mi, mean overlap 64.3%). "Close to the sun" = 5% of the Sun–Moon distance [Guessing]. Low body height 1,000 mi [Guessing]. Solar-eclipse body height 1,500 mi [Guessing]. Flat Moon 32 mi at the Sun's height [Guessing].
- Historical context: Rahu/Ketu as lunar nodes, "Eclipses occur when the Sun and the Moon are at one of these points" — https://en.wikipedia.org/wiki/Rahu ; Rahu "completely black", "about the same distance as we think the moon is" — https://krishna.org/?p=6778 (Madhudvisa dasa, devotional; cites Srimad-Bhagavatam Fifth Canto); Philolaus's Counter-Earth "always invisible to us", explaining lunar eclipses (Aristotle) — https://en.wikipedia.org/wiki/Counter-Earth
- Lunar eclipse Mar 3, 2026 (predictions): TD contacts P1 08:45:09.7, U1 09:50:48.7, U2 11:05:06.5, U3 12:04:04.7, U4 13:18:38.0, P4 14:24:30.7; greatest 11:34:52.1 TD = 11:33:40.0 UT1 (ΔT 72.1 s, so UT contacts 09:49:37, 11:03:54, 12:02:53, 13:17:26); umbral mag 1.15263, penumbral 2.18580, gamma −0.37651; umbra 0.7018°, penumbra 1.2396°, Moon s.d. 15′37.0″ → 2.696 and 4.762 Moon radii (computed) — https://eclipsewise.com/lunar/LEprime/2001-2100/LE2026Mar03Tprime.html ; UT 09:50:07, 11:04:34, 11:33:46 (max), 12:02:49, 13:17:15 — https://www.timeanddate.com/eclipse/lunar/2026-march-3 ; simultaneous totality photos (Price, Utah; Ho Chi Minh City) — Test 6 source (Space.com, Mar 4, 2026).
- Solar eclipse Aug 2, 2027 (predictions, upcoming): greatest 10:07:50.2 TD = 10:06:37.4 UT1, 25°30.2′N 33°11.0′E, gamma 0.14209, magnitude 1.07903, 6m 22.64s, 257.7 km, Sun 81.7° — https://eclipsewise.com/solar/SEprime/2001-2100/SE2027Aug02Tprime.html ; greatest duration 06m23.2s — https://eclipse.gsfc.nasa.gov/SEgoogle/SEgoogle2001/SE2027Aug02Tgoogle.html ; path/cities: data/eclipse-2027-08-02.json (Test 11).
- Tests T8 (day–night overlap ≥ 90% on Dec 21 2025, Mar 20 2027, Jun 21 2027 at 12:00 UT; globe night = Sun center below −0.833°), T9 (lunar eclipse rule: settings fixed beforehand, one size may be fitted to the umbra; edge 2.70 ± 10%, faint shadow 4.76 ± 10% Moon radii, simultaneous, contacts ± 2 min), T10 (Aug 2027, shown not scored). Checks: tools/dome-light/check.py.
