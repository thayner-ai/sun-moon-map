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
- Reflected Sun: no published flat-Earth/firmament account found of the visible Sun as a reflection of a source elsewhere. Nearest: Sun as "a lens to something fiery outside our perceptual ability to see", focusing "a potent ray of this light through our firmament" — https://aure0sky.substack.com/p/aether-cosmology-heliocentric-and (May 2, 2024); Sun as a spot on a "personal celestial sphere", no "physical sun or moon" — https://publish.obsidian.md/shanesql/Shanes+FE+Model . Source place, height, path factor, size, reflectance, hidden direct view, ring gap: all [Guessing]; defaults from a search (inside under the top, height 2,000–12,000 mi every 500, path factor 0–1.5 every 0.05, source inside the dome at every sample: best azimuth error 20.2° at 10,500 mi, path × 0.85, next to the edge where the source leaves the dome, Sun up at 54% of samples; the earlier 2,000–10,000 mi × 0–0.8 search stopped at its edge, 28.9° at 10,000 mi × 0.8, 0.9 gives 26.9°). Under the disk: no single-reflection image on the half-sphere dome for ring gaps up to 5,200 mi; images from 5,300 mi, or at 3,000 mi on a half-height dome (computed with the page's code). Lights "in the firmament of the heaven": Genesis 1:17 (KJV).
- Rowbotham, Zetetic Astronomy (1881), Ch. XI pp. 130–151: lunar eclipse by "some kind of semi-transparent body", a "dark or 'non-luminous satellite'", "exists at no great distance above the earth's surface"; solar eclipse = "the moon passing between the sun and the observer" — https://sacred-texts.com/earth/za/za29.htm
- Flat Earth Society wiki "shadow object": "never seen in the sky, because it orbits close to the sun", ~5.15° tilt — reported by https://www.space.com/43086-flat-earthers-explain-lunar-eclipses.html (wiki.tfes.org not reachable from here); "Anti-moon", "semi-transparent" — https://www.scienceabc.com/nature/universe/what-is-a-flat-earth-eclipse.html
- Black sun causing night: no source found → dark-circle radius [Guessing], fitted to the globe night (best 8,050 mi, mean overlap 64.3%; per date 79/69/45%; a separate best radius per date 83/75/66%, so the T8 verdict holds for any threshold above 79%). "Close to the sun" = 5% of the Sun–Moon distance [Guessing]. Low body height 1,000 mi [Guessing]. Solar-eclipse body height 1,500 mi [Guessing]. Flat Moon 32 mi at the Sun's height [Guessing].
- Historical context: Rahu/Ketu as lunar nodes, "Eclipses occur when the Sun and the Moon are at one of these points" — https://en.wikipedia.org/wiki/Rahu ; Rahu "completely black", "about the same distance as we think the moon is" — https://krishna.org/?p=6778 (Madhudvisa dasa, devotional; cites Srimad-Bhagavatam Fifth Canto); Philolaus's Counter-Earth "always invisible to us", explaining lunar eclipses (Aristotle) — https://en.wikipedia.org/wiki/Counter-Earth
- Lunar eclipse Mar 3, 2026 (predictions): TD contacts P1 08:45:09.7, U1 09:50:48.7, U2 11:05:06.5, U3 12:04:04.7, U4 13:18:38.0, P4 14:24:30.7; greatest 11:34:52.1 TD = 11:33:40.0 UT1 (ΔT 72.1 s, so UT contacts 09:49:37, 11:03:54, 12:02:53, 13:17:26); umbral mag 1.15263, penumbral 2.18580, gamma −0.37651; umbra 0.7018°, penumbra 1.2396°, Moon s.d. 15′37.0″ → 2.696 and 4.762 Moon radii (computed) — https://eclipsewise.com/lunar/LEprime/2001-2100/LE2026Mar03Tprime.html ; UT 09:50:07, 11:04:34, 11:33:46 (max), 12:02:49, 13:17:15 — https://www.timeanddate.com/eclipse/lunar/2026-march-3 ; simultaneous totality photos (Price, Utah; Ho Chi Minh City) — Test 6 source (Space.com, Mar 4, 2026).
- Solar eclipse Aug 2, 2027 (predictions, upcoming): greatest 10:07:50.2 TD = 10:06:37.4 UT1, 25°30.2′N 33°11.0′E, gamma 0.14209, magnitude 1.07903, 6m 22.64s, 257.7 km, Sun 81.7° — https://eclipsewise.com/solar/SEprime/2001-2100/SE2027Aug02Tprime.html ; greatest duration 06m23.2s — https://eclipse.gsfc.nasa.gov/SEgoogle/SEgoogle2001/SE2027Aug02Tgoogle.html ; path/cities: data/eclipse-2027-08-02.json (Test 11).
- Tests T8 (day–night overlap ≥ 90% on Dec 21 2025, Mar 20 2027, Jun 21 2027 at 12:00 UT; globe night = Sun center below −0.833°), T9 (lunar eclipse rule: settings fixed beforehand, one size may be fitted to the umbra; edge 2.70 ± 10%, faint shadow 4.76 ± 10% Moon radii, simultaneous, contacts ± 2 min), T10 (Aug 2027, shown not scored). Checks: tools/dome-light/check.py.

## Magnetic field layer (index.html, plugin 77-magnetic.js; accessed 2026-12-26)
- Model: World Magnetic Model 2025 (NOAA NCEI + BGS, public domain), degree 12 with secular variation, released Dec 17, 2024 (COF header 11/13/2024), valid 2025.0–2030.0 — https://www.ncei.noaa.gov/products/world-magnetic-model . NCEI downloads are blocked from the build machine, so tools/magnetic/WMM2025.COF is the copy in the pygeomag 1.1.0 PyPI package (pygeomag/wmm/WMM_2025.COF); same numbers as the plugin's embedded arrays (checked by tools/magnetic/test-wmm.js).
- Test values: NOAA NCEI, WMM2025_TEST_VALUES.txt (Feb 2025) — https://www.ncei.noaa.gov/sites/default/files/2025-02/WMM2025_TEST_VALUES.txt (read via a fetch tool; the 12 rows agree number for number with the table in test-wmm.js). Result: 168/168 values (12 points × X, Y, Z, H, F, I, D and their 7 yearly rates) within half a unit of the last printed digit; also identical to 4 decimals with pygeomag's own synthesis at 4 points.
- What the model is built from and leaves out (Swarm + ground observatories; main field from the outer core only; no crustal or upper-atmosphere/magnetosphere disturbance field): same NCEI page.
- Blackout zone H < 2,000 nT; caution zone 2,000 < H < 6,000 nT; north dip pole 36 km in the past year vs 9 km/yr south: NOAA NCEI, "State of the Geomagnetic Field," December 2025, doi:10.25923/2gcf-s393 — https://repository.library.noaa.gov/view/noaa/72269
- 2025 dip poles 85.762° N 139.298° E and 63.851° S 135.078° E, and yearly positions 2025–2030: NOAA NCEI, "Wandering of the Geomagnetic Poles" — https://www.ncei.noaa.gov/products/wandering-geomagnetic-poles ; WMM2025_NP.txt and WMM2025_SP.txt (https://www.ncei.noaa.gov/sites/default/files/2024-12/WMM2025_NP.txt, …_SP.txt). The plugin's own pole search (H = 0 on the WGS84 ellipsoid) gives all 12 within 0.06 km. That page's "about 55 km per year" sentence is older than the Dec 2025 report.
- Pole path 1590–2025: NOAA's IGRF table (https://www.ngdc.noaa.gov/geomag/data/poles/NP.xy, SP.xy) is blocked from the build machine, so the path is computed by tools/magnetic/build-poles.js with the plugin's code from (a) gufm1, Jackson, Jonkers & Walker (2000), Phil. Trans. R. Soc. A 358, 957–990, for 1590–1895 — coefficients tools/magnetic/gufm1.txt.gz from the GitHub mirror nknezek/gufm1 (gufm1/data/gufm1_data.txt; identical to martinrehfeld/gufm1-webservice's copy; original jupiter.ethz.ch/~cfinlay/gufm1.html); (b) IGRF-14 (IAGA 2024, doi:10.5281/zenodo.14012302) for 1900–2025 — tools/magnetic/IGRF14.shc, identical to the copy in the ppigrf 2.2.0 PyPI package. Checks: IGRF 1990, 2000, 2010 poles within 0.6 km of the "IGRF-13 estimate" tables on Wikipedia's "North magnetic pole" and "South magnetic pole" pages (DGRF epochs, unchanged in IGRF-14). The two models disagree by 71 km at 1900 (the path jumps there). That NOAA's own 1590–1890 table also uses gufm1 is [Likely], not confirmed: the NOAA page does not name the model.
- Pole speeds: BGS news, "Update to essential scientific reference maps reveals new movement of the Earth's magnetic field," 1 Jan 2025 (about 10 km/yr 1600–1990; up to 55 km/yr in the 2000s; slowed to about 35 km/yr over the past five years) — https://www.bgs.ac.uk/news/update-to-essential-scientific-reference-maps-reveals-new-movement-of-the-earths-magnetic-field/
- Sun/Moon daily wobble: Yamazaki (2022), "Solar and lunar daily geomagnetic variations and their equivalent current systems observed by Swarm," Earth, Planets and Space 74, 99, doi:10.1186/s40623-022-01656-9 — Swarm (≈450–510 km, 2017–2020): solar within ±14 nT, lunar within ±2 nT; ground Sq 10–10² nT (introduction). Compass effect 50 nT ÷ 20,000 nT = 0.0025 rad = 0.14° is an illustrative estimate, not a measurement.
- Main field "about 25,000 to 65,000 nT" is the commonly quoted round range; the layer also prints the model's own surface minimum (South Atlantic Anomaly) and maximum for the map date.

## Earth as a generator (earth-generator.html; proposal page, no Evidence test)
All accessed 2026-12-26. Every number is recomputed in tools/earth-generator/check.py (numpy + scipy).
- Global circuit: National Research Council (1986), *The Earth's Electrical Environment*, ch. 15 — Table 15.1 p. 211 (ionospheric potential 150–600 kV, mean 280; potential gradient equator 120, 60° 155, South Pole 71 V/m; global current 750–2000 A; current density 1 × 10⁻¹² and 2.4 × 10⁻¹² A/m²; currents above thunderstorms 0.1–6 A, average 0.5–1); p. 215 ("generally estimated by integrating the measurable fair-weather vertical current density", 750 A oceans + 250 A continents; 2.5 × 10⁻¹² A/m² Atlantic; 1500–2000 storms × 0.5–1.0 A; Mühleisen 1977: 230 Ω without mountains, 200 Ω with); p. 217 ("In fair weather, the electric field is directed downward perpendicular to the ground and is typically 100-150 V/m", re-verified 2026-12-26 at /read/898/chapter/139); p. 218 (model 280 kV) — https://nap.nationalacademies.org/read/898/chapter/134 , /137, /139 (uncorrected OCR text).
- Eos, "Studying Earth's double electrical heartbeat" (numbers confirmed; exact quote wording from a tool extract, not checked word for word): "averages about 250 kilovolts", "about 1,800 amperes", "roughly 1 gigawatt", Carnegie curve peak ~19:00 UTC, low ~03:00 UTC, "regardless of where on Earth it's measured" — https://eos.org/features/studying-earths-double-electrical-heartbeat
- Bering, Few & Benbrook (1998), Physics Today 51(10): "one kiloamp", 100–300 V/m — https://physicstoday.aip.org/features/the-global-electric-circuit
- Haldoupis, Rycroft, Williams & Price (2017), JASTP 164, 127–131 (spherical capacitor concept "too simplistic; it is thus misleading") — https://cris.tau.ac.il/en/publications/is-the-earth-ionosphere-capacitor-a-valid-component-in-the-atmosp/
- "~1,400 A / 400 MW": no source found; not used.
- Landeau et al. (2022), Nat. Rev. Earth Environ. 3, 255–269 (dynamo power "still debated"; 100–250 W/m/K) via IPGP — https://www.ipgp.fr/en/news-and-agenda/news/towards-a-better-understanding-of-the-geodynamic-driving-force/ (nature.com and HAL were not reachable)
- Field strength: NOAA NCEI FAQ "roughly between 25,000 - 65,000 nT" — https://www.ncei.noaa.gov/products/geomagnetism-frequently-asked-questions ; BGS 22,000–67,000 nT and Hartland Sq "a few tens of nT", ~0.1% — https://geomag.bgs.ac.uk/education/earthmag.html
- Ocean tides: ESA video (2016) "every 12.42 hours" — https://www.esa.int/ESA_Multimedia/Videos/2016/10/Magnetic_signal_from_ocean_tides ; ESA story — https://www.esa.int/Applications/Observing_the_Earth/FutureEO/Swarm/Swarm_detects_tidal_signatures_of_our_oceans ; Sabaka, Tyler & Olsen (2016) GRL 43, doi:10.1002/2016GL068180
- TSS-1R: NTRS 19990084046 (Stone & Raitt; "in excess of 3500 volts and 1 amp") — https://ntrs.nasa.gov/citations/19990084046 ; NTRS 19990109095 (Wright et al. 1996, AIAA 96-2298; "Maximum emf attained during deployment was 3700 V", just under 0.5 A) — https://ntrs.nasa.gov/citations/19990109095
- Faraday (1832) Bakerian Lecture ¶188–189 (960 ft wire on Waterloo Bridge, "very irregular" deflections) — https://jimclifford.ca/philosophical-transactions-ocr-1665-1869/articles/jstor-107957/ ; Leicester PST "Water Under the Bridge" — https://journals.le.ac.uk/index.php/pst/article/view/2201
- Io: 400,000 V and 3 million A (Wikipedia "Io (moon)", citing NASA) — https://en.wikipedia.org/wiki/Io_(moon) ; Voyager "a current of about a million amperes" (Stern, NASA GSFC) — https://pwg.gsfc.nasa.gov/earthmag/wio.htm ; Goldreich & Lynden-Bell (1969) ApJ 156, 59 (model; abstract not reachable, so the brief's ~7 × 10⁵ V / ~10⁶ A from that paper is unverified and not shown).
- Tesla: US 645,576 (filed 1897-09-02, granted 1900-03-20), US 649,621 (filed 1900-02-19, granted 1900-05-15), US 787,412 (filed 1900-05-16, granted 1905-04-18; "odd multiple of the quarter wave length"; lowest frequency 6 per second; 471,240 km/s) — https://patents.google.com/patent/US787412A/en ; Colorado Springs 1899 — https://en.wikipedia.org/wiki/Nikola_Tesla ; Jackson (2007) arXiv:0708.4249 ("treats the earth as a perfectly conducting sphere", "does not know of the ionosphere"). Polar diameter 2 × 6,356.752 km = WGS 84 semi-minor axis (standard constant, not fetched).
- Schumann measured set 1 (7.83/14.1/20.3/26.3/32.5 Hz): Wikipedia "Schumann resonances", citing Cole (1965), Radio Science 69D, 1345–1349 — https://en.wikipedia.org/wiki/Schumann_resonances (the Schumann layer entry above credits the same values to Madden & Thomson via Beamish & Tzanis; not reopened here). Ideal globe values are computed. Set 2 (7.83/14.3/20.8/27.3/33.8 Hz, sensitivity only, unattributed): BBC Sky at Night — https://www.skyatnightmagazine.com/space-science/schumann-resonances
- Cavity scoring: ratio tolerance ±3/5/10/20% and a one-factor scale fit, s = Σ(f·m)/Σf², leftover RMS of (s·f − m)/m. Set 1 results: globe 3.1% (s 0.785), open-rim m=0 1.4% (0.831), closed-rim m=0 14.8% (0.947), all-m cases 19.7–21.5%.
- Resistance from sourced pairs: 280 kV ÷ 1,000 A (NAS p.215) = 280 Ω; 250 kV ÷ 1,800 A (Eos) = 139 Ω; flat 200 ÷ 2.47 = 81 Ω.
- Tilted dipole: 2025 geomagnetic pole 80.85°N 72.76°W (NCEI wandering-poles page); RMS 8.6° vs the 32 observatory dips (axial dipole 9.7°, best one ring 9.7° with 2 fitted parameters).
- Sq: Yamazaki et al. (2022), Earth Planets Space 74:99, doi:10.1186/s40623-022-01656-9 (10–10² nT on the ground; Swarm Sq ±14 nT, L ±2 nT) — https://link.springer.com/10.1186/s40623-022-01656-9
- Pole drift: BGS 2025-01-01 (≈10 km/yr 1600–1990; up to 55 km/yr in the 2000s; ≈35 km/yr past five years) — https://www.bgs.ac.uk/news/update-to-essential-scientific-reference-maps-reveals-new-movement-of-the-earths-magnetic-field/ ; NOAA NCEI & BGS, State of the Geomagnetic Field, Dec 2025, doi:10.25923/2gcf-s393 (36 and 9 km/yr) — https://repository.library.noaa.gov/view/noaa/72269/noaa_72269_DS1.pdf ; NCEI wandering poles (85.762°N 139.298°E; 63.851°S 135.078°E; Ross 1831; "not currently antipodal") — https://www.ncei.noaa.gov/products/wandering-geomagnetic-poles
- Ionosphere heights: NOAA NGDC (D 75–95 km, E 95–150 km, F above ~150 km) — https://www.ngdc.noaa.gov/stp/IONO/ionostru.html ; AFGL Handbook (1985) ch. 9 (midlatitude daytime D 70–90, E 95–140, F2 200–400 km; equatorial and polar distortions; D "present only during daylight hours") — https://www.ngdc.noaa.gov/stp/space-weather/online-publications/miscellaneous/afrl_publications/handbook_1985/Chptr09.pdf
- Ionosondes: BoM SWS ASWFC network table (Vanimo −2.70 … Darwin −12.45, Woomera −30.80, Perth −31.94, Mawson −67.60, Davis −68.58, Scott Base −77.80) — https://sws.bom.gov.au/World_Data_Centre/2/1/28 ; Davis DPS4D "sounding since 18/12/2001", offline after 11/04/2024 — https://sws.bom.gov.au/World_Data_Centre/3/1/13
- Current loops: Alldredge (1987) J. Geomag. Geoelectr. 39, 271–296 (160 loops, 29th degree, 899 coefficients, two deep loops "accounted for most of the dipolar field") — https://www.jstage.jst.go.jp/article/jgg1949/39/5/39_5_271/_article/-char/en ; Peddie (1979) JGR 84, doi:10.1029/JB084iB09p04517 — https://earthref.org/ERR/33991/ ; non-uniqueness: Gerhards, Kegeles & Menzel (2021) EGU21-3359 — https://meetingorganizer.copernicus.org/EGU21/EGU21-3359.html
- Observatory dips: data/magnetic-observatories.json (INTERMAGNET via BGS HAPI, 2023-06-15 00:00 UTC; Evidence Test 12), I = atan(Z/H).

## Model Explorer (model-explorer.html; no new measurements)
Built 2026-12-26. Introduces no new measured numbers: every verdict is read from a page already on main by tools/model-explorer/build-scores.js into data/model-scores.json, and every formula is one already live (recomputed in tools/model-explorer/check.py).
- Verdict sources: evidence.html TESTS + verdict() (Tests 1–17, item level; Test 17's fit quake shows as Fit, never a verdict); flight-instruments.html section chips s1–s4; faa-charts.html "Score (Evidence Test 16)" card; earth-generator.html s8 cavity tables (cavT, cavT2, tolT); alt-maps.html proof rows ("matches (by construction)"); tools/altmaps/RULES.md ("Every proof then comes out equal to the globe's value") for the redrawn-globe cells in the Best fit table. Tests 15 and 17 are No prediction for the redrawn globes: RULES.md has four rules (rulers, light, moved bodies, magnetism) and none covers the ground's rotation or seismic waves through the interior (each needs a 5th rule); no rule covers the cavity checks, so those stay not tested for them.
- Ranking (review fix, 2026-12-26): models are compared head to head only on checks both faced; equal miss rates there go to the model with fewer extra rules (globe 0, each redrawn globe 4). Rank = head-to-head wins.
- Live (activate when their files are listed in sw.js): dome-light T1–T10 read from dome-light.html's own scorecard (run in a hidden frame, removed when done; if nothing is read the cells stay Pending with a note); Reflected Sun and Black sun lighting from dome-light-core.js directView / inDark with the dome page's own settings; volcano dots via data/volcanoes.json. Evidence Test 17 is read from evidence.html; the per-quake rows from data/seismic.json are used only while evidence.html has no Test 17.
- Built on this page (no source page scores them): ring generator (pot magnet, Biot–Savart edge currents, checked against a numerical Biot–Savart integration); Faraday-disk readout EMF = ½ωBa² (1 rev per stellar day, 50 µT, a = 12,436 mi → 730 kV); the Faraday-disk model cites earth-generator.html view D (D1: 584 kV at 40 µT, 365 kV at 25 µT, 949 kV at 65 µT); tilted-dipole dip (pole 80.85° N 72.76° W, NCEI, as earth-generator.html s6).
- Best-fit plane interpolation for the Sun, cities and routes: local affine fit to the 8 nearest fitted places in data/bestplane.json (approximate; drawing only, no verdicts), cached per place; taps are inverted by Newton steps on that same fit (every place's drawn spot maps back to within 0.5 km on the plane).

### View D: Faraday-disk Earth (earth-generator.html cards D1–D3; no Evidence test; accessed 2026-12-26)
Recomputed in tools/earth-generator/check.py (View D section); WMM synthesis in tools/earth-generator/wmm.py (matches NOAA's 12 WMM2025 test points to 0.05 nT).
- ω = 7.292115146706 × 10⁻⁵ rad/s = 2π ÷ 86,164.098903691 s (stellar day; the sidereal day, 86,164.09053 s, is 8 ms shorter because of precession): IERS useful constants — https://hpiers.obspm.fr/eop-pc/models/constants.html
- Uniform EMF ½ωBa², a = 20,014 km: 40 µT → 584 kV; 25 µT → 365 kV; 65 µT → 949 kV (field range 25,000–65,000 nT: NCEI geomagnetism FAQ).
- Real vertical field Z: WMM2025 (WMM2025.COF, identical to pygeomag 1.1 wmm/WMM_2025.COF), sea level, 2027.0, every 1°. Hub-to-rim EMF (rim +): all-longitude mean 317 kV; 105°W 210 kV; 0° 240 kV; 75°E 390 kV; 180° 428 kV. 32 INTERMAGNET observatories (Evidence Test 12 data, ends held flat): 332 kV, of which 156 kV comes from beyond Mawson. Largest departure of Z from its longitude mean: 24,817 nT at 49°S.
- Resistivities: sea water 0.2–0.3 Ω·m, marine sediments 1 Ω·m, igneous rocks 100–100,000 Ω·m — UCSD SIO G231 Lecture 18, https://igppweb.ucsd.edu/~cathy/Classes/SIOG231/Lecture18.pdf
- Faraday (1832) Bakerian Lecture ¶181, ¶182, ¶218 (rotating copper plate with Earth's field; "without the conductors ... these currents could not exist"; "rotating the magnet causes no difference") — https://jimclifford.ca/philosophical-transactions-ocr-1665-1869/articles/jstor-107957/
- Faraday paradox: Wikipedia, https://en.wikipedia.org/wiki/Faraday_paradox (cites Scanlon, Henriksen & Allen 1969, Am. J. Phys. 37, 698; Munley 2004, Am. J. Phys. 72, 1478 — not reopened); Baumgärtel & Maher (2022), Sci. Rep. 12:16791, https://www.nature.com/articles/s41598-022-21155-x (no EMF when disk and circuit turn together, or magnet alone).
- Corotation field: Maus (2017), JGR Space Physics 122, 8733–8754, doi:10.1002/2017JA024221, https://repository.library.noaa.gov/view/noaa/68073 (88 kV pole-to-equator surface potential, dipole part; horizontal E′ vanishes on conductor surfaces; 0.3 mV/m air gap; 10 mV/m polar caps). Dipole recompute ω|g₁₀|R² = 86.9 kV.
- Corotation constant 91.5 kV·R_E; plasmapause near 5 R_E at Kp = 2 → 18.3 kV: Gallagher et al. (1995), JGR 100(A12), 23,597, https://ntrs.nasa.gov/citations/19970023024
- Polar-cap potential "typically 40-100 kV", ~30 kV quiet, 150–200 kV storms: NRC (1986) ch. 15, https://nap.nationalacademies.org/read/898/chapter/142 ; SuperDARN "rarely reaches above 100 kV": Ridley (2005), Ann. Geophys. 23, 3533, https://angeo.copernicus.org/articles/23/3533/2005/ (not re-verified by the second review)
- Cable DC fields, Table 1: Lanzerotti, Chave, Sayres, Medford & Maclennan (1993), JGR 98(E12), 23,525, https://www.whoi.edu/science/AOPE/people/achave/Site/Next_files/57.pdf — Suva–Bamfield 9,660 km < 0.03 mV/km; Suva–Auckland ~2,250 km < 0.1; Tuckerton–Land's End 4,471 km −0.028 ± 0.063 (quiet); Point Arena–Hanauma Bay 4,050 km 0.183 ± 0.056 (Ap < 5; used as |mean| + σ = 0.239 mV/km → 0.97 V, like Tuckerton's |−0.028| + 0.063 = 0.091); Florida Straits > 1 V/100 km; Gulf Stream "of order 5 V" is an estimate (a crossing cable "might produce" it).
- TAT-8, March 1989: 700 V peak-to-peak (~0.12 V/km) east–west — Medford, Lanzerotti, Kraus & Maclennan (1989), GRL 16(10), 1145 — https://doi.org/10.1029/GL016i010p01145
- TAT-6 Sq induction: Medford, Meloni, Lanzerotti & Gregori (1981), Nature 290, 392 — https://www.nature.com/articles/290392a0 (not re-verified by the second review)
- Cable verdict (tolerance ×10, measured DC as an upper limit): flat still, flat rotating (cable on the disk) and globe all predict 0 V → consistent; a non-turning cable on a rotating flat disk would see 19–59 kV, 4.5–5.4 orders above the measured values; shown as a note ("not seen by a cable on the disk"), like the globe's 16–41 kV non-turning potential. Not decisive. Cable-end latitudes are approximate town positions [Likely].

## Earthquake shadow zones (seismic.html, Evidence Test 17)
Accessed Dec 26, 2026. Phase lists read from the USGS ComCat phase-data QuakeML files (NEIC arrivals: phase, azimuth, distance in degrees, time residual, time weight) in 100,000-character pages; extracted rows are in tools/seismic/raw/*.csv. Build: tools/seismic/build.py → data/seismic.json.
| Item | Value | Source | Type |
|---|---|---|---|
| Sea of Okhotsk quake (fit) | 2013-05-24 05:44:48.98 UTC, 54.892° N, 153.221° E, 598.1 km, Mww 8.3 | https://earthquake.usgs.gov/earthquakes/eventpage/usb000h4jh ; phases https://earthquake.usgs.gov/product/phase-data/usb000h4jh/us/1415325053714/quakeml.xml | Catalog / observation |
| Fiji quake | 2018-08-19 00:19:40.67 UTC, 18.1125° S, 178.153° W, 600 km, Mww 8.2 | https://earthquake.usgs.gov/earthquakes/eventpage/us1000gcii ; phases https://earthquake.usgs.gov/product/phase-data/us1000gcii/us/1540657326040/quakeml.xml (station codes for key picks from the same file's pick elements) | Catalog / observation |
| Bolivia quake | 1994-06-09 00:33:16.23 UTC, 13.841° S, 67.553° W, 631.3 km, Mw 8.2 | https://earthquake.usgs.gov/earthquakes/eventpage/usp0006dzc ; phases https://earthquake.usgs.gov/product/phase-data/usp0006dzc/us/1415321740300/quakeml.xml | Catalog / observation |
| Okhotsk boundary picks | last direct P SDDR 97.24° (res 0.0 s), BFZ 97.22°; first Pdif TAM 97.83° (−1.7 s) | Okhotsk phase data | Observation (label by NEIC) |
| Fiji boundary picks | last direct P II.FFC 96.884° (−0.5 s); first Pdif NM.MGMO 97.544°; next P-family pick KR.FRU1 PKPdf 114.608° | Fiji phase data | Observation (label by NEIC) |
| Bolivia boundary picks | last direct P MMB 99.99° (0.5 s); first Pdiff UZH 100.15° (1.0 s) | Bolivia phase data | Observation (label by NEIC) |
| Textbook shadow | no direct P 104°–140°; S stopped by the liquid core | https://www.usgs.gov/media/images/shadowzonegif | Agency |
| S shadow | S not seen beyond ~103° | https://www.iris.edu/hq/inclass/animation/206 | Education |
| History | outer core found by Oldham 1906; Gutenberg CMB depth 1913; Jeffreys liquid; Lehmann shadow-zone P | https://core2.gsfc.nasa.gov/MIRROR_www_astro_oma_be/history.html | Secondary |
Model numbers: tolerance ±3° = ±207.3 mi (3 × 69.09). Fits on Okhotsk: globe 97.535° = (97.24 + 97.83) ÷ 2; flat 6,976.1 mi = (6,967.9 FURI + 6,984.3 AOPR) ÷ 2 (TAM at 6,817.7 mi already wrong, inside tolerance). Scores: Fiji flat 138 of 361 direct-P stations beyond 7,183.4 mi (farthest GE.SNAA 18,624.4 mi), globe 0 wrong; Bolivia flat 125 of 559 (farthest SBA 16,815.5 mi), globe 0 wrong. Per-quake best single radius: globe 97.535°/97.214°/100.07° with 0 wrong each; flat 6,976.1/9,215.3/7,994.8 mi with 1/79/59 wrong.
Rules: direct P = phase P, (P) or Pd with time weight > 0; shadow = Pdif/Pdiff or any PK… phase with weight > 0. Dropped: zero-weight picks; six Okhotsk array rows (MJAR, BCAR, ARCES, AKASG, BRTR, ESDC) all listed at 121.05° / 328.4° (data artifact: three continents, and each sits among 20°–84° stations in the distance-sorted file); for the flat score only, stations within 1° of the South Pole (QSPA, SPA, and one Fiji pick). Station positions back-computed from epicenter + NEIC azimuth and distance (sphere on geocentric latitude, WGS 84 e² = 0.00669438); recomputed distances match NEIC to ≤ 0.0005°.
Circular: epicenters (globe travel-time location) and phase names (matched to globe tables; P→Pdif switch ≈97.5° in ak135-era lists vs 100.0° in the 1994 list). Independent: station coordinates, which stations got clear picks, and their residuals.
Not reached: IRIS/EarthScope (ds.iris.edu, robots-disallowed; service.iris.edu blocked from the build shell) and the ISC Bulletin (robots-disallowed), so no record sections or amplitude data were read. Not extracted: ~20 Fiji arrivals within 17° and two Bolivia rows cut at page edges (DPW, DEV); they lie far inside any shadow radius on both maps.
Review fixes (Dec 26, 2026):
- Parenthesized 1994 phases ((P), (Pdiff), (PKP)) now count with brackets stripped; re-extracted rows in tools/seismic/raw/bolivia_paren.csv (SNZO (Pdiff) 100.62°, −1.1 s, weight 1; five weight-0 rows). Bolivia shadow stations 111 → 112; no score change.
- Globe margin: Bolivia passes by 0.55° (MMB 99.99° vs 100.535°); a tolerance below 2.46° makes it a Globe Miss from the 1994 labels alone; 24 stations wrong at zero tolerance.
- Tolerance sweep (flat): ±214.6 mi (3/97.535 × 6,976.1) Fiji 138, Bolivia 125; ±1,000 mi Fiji 105, Bolivia 39; free radius per quake 79 / 59.
- Flat failures under 90° on the globe: Fiji 80 of 138, Bolivia 26 of 125.
- Okhotsk: 366 = 339 direct + 27 shadow; QSPA (South Pole) is left out of the flat fit only, so the flat fit has 26 shadow stations.
- Coordinates: back-computed positions vs GEOFON FDSN GE-network list (https://geofon.gfz.de/fdsnws/station/1/query?net=GE&level=station&format=text, saved in tools/seismic/ref/geofon_GE.txt): 42 matches, median 5.3 km, max 26.1 km (KMBO). Reviewer's wider check (GEOFON station pages, AI4EPS/QuakeFlow realtime-stations.txt, SPECFEM stations list, EarthScope sac-community station.out; not re-read here): median 3–7 km, max 41 km. Fiji picks carry no station codes, so only 13 Fiji stations could be checked.
- Travel-time check (supporting, not scored; tools/seismic/checks.py, ObsPy 1.5.2 TauP ak135): t = ak135 time of the named phase (p/P for direct P) at the NEIC distance and depth + NEIC residual, so the times are derived from the picks. Direct-P stations sorted by flat distance; count those arriving > 60 s before any station nearer on the disk: Okhotsk 0 of 339; Fiji 91 of 361 (worst 278.7 s); Bolivia 57 of 559 (worst 158.5 s). Correlation of t with globe vs flat distance: Okhotsk 0.994 / 0.993, Fiji 0.995 / 0.626, Bolivia 0.994 / 0.872. The reviewer got 92 of 361 and 52 of 527 (0.862); the Bolivia station set differs (this count keeps 1994 "P" picks at 97.5°–100° where ak135 has no P branch and uses the first ak135 P-family time there).

### Sun & Moon sky layer (seismic.html; not scored, Test 17 unchanged; accessed 2026-12-26)
- Ephemeris: astronomy-engine (Don Cross, MIT), vendored as lib/astronomy.browser.min.js; overhead points by the main map's skySub() rule; alt/az topocentric at sea level, no refraction. Node cross-check: tools/seismic/sky_check.js with astronomy-engine 2.1.19 (npm) gives the same numbers as the page.
- Flat day/night: the main map's Flat-Earth spotlight (FE_SUN 8,794 mi, FE_MOON 4,397 mi, 69.09 mi/deg, sunrise at sa > −0.833 with sa = (FE_SUN − d)/69.09) and its light-level tables, copied from index.html shade(). Globe: real terminator, Sun's center 0.833° below the horizon.
- Moon-phase check vs NASA GSFC (Espenak), Phases of the Moon (UT): https://eclipse.gsfc.nasa.gov/phase/phases2001.html (full Moon 2013 May 25 04:25 → Okhotsk 0.94 d before; first quarter 2018 Aug 18 07:49 and new Moon Aug 11 09:58 → Fiji 0.69 d after FQ, 7.6 d after new) and https://eclipse.gsfc.nasa.gov/phase/phases1901.html (new Moon 1994 Jun 9 08:27 → Bolivia 0.33 d before). All match astronomy-engine to the minute scale. JPL Horizons (ssd.jpl.nasa.gov) was blocked from the build machine.
- Tidal triggering literature (tidal card):
  - Cochran, Vidale & Tanaka (2004), Science 306(5699):1164–1166, doi:10.1126/science.1103961 — record https://gbank.gsj.jp/geolis/geolis_link/200429343/en; findings per UCLA release https://sciencedaily.com/releases/2004/10/041022103948.htm and https://www.eurekalert.org/news-releases/851914 (>2,000 M≥5.5, 1977–2000, mostly subduction zones; chance < 1 in 10,000; tides > 2 m → ~3/4 when tidal stress favored triggering; California at most 1–2%).
  - Ide, Yabe & Tanaka (2016), Nature Geoscience 9(11):834–837, doi:10.1038/ngeo2796 — record https://gbank.gsj.jp/geolis/geolis_link/201601995/en; Nature news https://www.nature.com/articles/nature.2016.20551 (>10,000 quakes ~M5.5, Japan, California, global; large-quake fraction rises with tidal stress; "remains very low"); Phys.org/AFP https://phys.org/news/2016-09-odds-mega-quake-high-tide.html ("two weeks prior", Sumatra 2004, no clear correlation with smaller quakes).
  - Expert reaction (Mark Quigley): https://www.scimex.org/newsfeed/large-earthquakes-may-be-associated-with-high-tides (tidal stress < ±0.3 kPa; rupture-front stresses 1,000–10,000× larger; Tohoku timing opposite).
  - Vidale, Agnew, Johnston & Oppenheimer (1998), JGR Solid Earth, doi:10.1029/98JB00594 — https://www.usgs.gov/publications/absence-earthquake-correlation-earth-tides-indication-high-preseismic-fault-stress (13,042 quakes, San Andreas and Calaveras; ~2% excess, not significant).
  - Hough (2018), Seismological Research Letters, doi:10.1785/0220170154 — https://www.usgs.gov/publications/do-large-magnitude-8-global-earthquakes-occur-preferred-days-calendar-year-or-lunar; release https://www.sciencedaily.com/releases/2018/01/180116131319.htm (204 M≥8 since the 1600s; no lunar-phase or day-of-year dependence).
  - NOAA, spring and neap tides: https://oceanservice.noaa.gov/facts/springtide.html
