/* GeoCalc – learning content: formulas, worked numericals (generators), MCQ, viva, notes, guide, chapter map, glossary */
(function (root) {
  'use strict';
  var GC = root.GC = root.GC || {};
  var f = function (n, p) { return GC.fmt(n, p == null ? 4 : p); };

  /* ---------------- syllabus information (kept deliberately cautious) ---------------- */
  var SYLLABUS = 'Topics are arranged to match the NCERT Class XII Geography books as commonly used by CBSE and similar boards: “Fundamentals of Human Geography” (population chapters), “India: People and Economy” (population, migration) and “Practical Work in Geography – Part II” (data, statistics, graphs, GIS). GeoCalc is an independent study aid. The syllabus year has not been verified against any official notification – always check your board’s current curriculum and marking scheme.';

  /* ---------------- formula reference ---------------- */
  var FORMULAS = [
    ['Population', 'Population density', 'Density = Population ÷ Area', 'Persons per km²', 'pop_density'],
    ['Population', 'Physiological density', 'Total population ÷ Net cultivated area', 'Persons per km² of cultivated land', 'pop_density'],
    ['Population', 'Absolute growth', 'P₂ − P₁', 'P₁, P₂ = populations at two dates', 'growth_rate'],
    ['Population', 'Growth rate (decadal)', '(P₂ − P₁) ÷ P₁ × 100', '% over the period', 'growth_rate'],
    ['Population', 'Annual growth rate (arithmetic)', 'Growth % ÷ number of years', '% per year', 'growth_rate'],
    ['Population', 'Compound annual growth', '[(P₂ ÷ P₁)^(1/t) − 1] × 100', 't = years', 'growth_rate'],
    ['Population', 'Population projection', 'P = P₀ (1 + r/100)ᵗ', 'r = annual rate %, t = years', 'pop_growth'],
    ['Population', 'Crude birth rate', 'CBR = Births ÷ Mid-year population × 1000', 'Per 1000 persons', 'birth_rate'],
    ['Population', 'Crude death rate', 'CDR = Deaths ÷ Mid-year population × 1000', 'Per 1000 persons', 'death_rate'],
    ['Population', 'Natural growth rate', 'CBR − CDR', 'Per 1000 (÷ 10 for %)', 'natural_growth'],
    ['Population', 'Doubling time', 't = ln 2 ÷ ln(1 + r/100) ≈ 70 ÷ r', 'r = growth rate %', 'doubling_time'],
    ['Population', 'Net migration rate', '(Immigrants − Emigrants) ÷ Population × 1000', 'Per 1000', 'migration'],
    ['Population', 'Sex ratio (India)', 'Females ÷ Males × 1000', 'Females per 1000 males', 'sex_ratio'],
    ['Population', 'Literacy rate (crude)', 'Literates ÷ Total population × 100', '%', 'literacy'],
    ['Population', 'Literacy rate (effective)', 'Literates ÷ (Population − Population aged 0–6) × 100', '%', 'literacy'],
    ['Population', 'Urban population percentage', 'Urban ÷ Total × 100', '%', 'urban_rural'],
    ['Map & Scale', 'Representative Fraction', 'RF = Map distance ÷ Ground distance = 1 : N', 'Same unit on both sides', 'scale_converter'],
    ['Map & Scale', 'Ground distance', 'Map distance × N', 'N = scale denominator', 'map_to_real'],
    ['Map & Scale', 'Map distance', 'Ground distance ÷ N', 'N = scale denominator', 'real_to_map'],
    ['Map & Scale', 'Ground area', 'Map area × N²', 'Area scale is the square of the length scale', 'map_area'],
    ['Map & Scale', 'Contour interval', '(H max − H min) ÷ (n − 1)', 'n = number of contours', 'contour_interval'],
    ['Map & Scale', 'Pixel size', 'N × 25.4 mm ÷ DPI', 'DPI = dots per inch', 'map_resolution'],
    ['Physical', 'Gradient', 'Vertical interval ÷ Horizontal distance', 'No unit (ratio)', 'slope'],
    ['Physical', 'Slope percentage', 'Gradient × 100', '%', 'slope'],
    ['Physical', 'Slope angle', 'tan⁻¹(Gradient)', 'Degrees', 'slope'],
    ['Physical', 'Relief', 'H max − H min', 'Metres', 'relief'],
    ['Physical', 'Vertical exaggeration', 'VE = Horizontal scale denominator ÷ Vertical scale denominator', '× (times)', 'vert_exag'],
    ['Physical', 'Drainage density', 'Dd = Total stream length ÷ Basin area', 'km per km²', 'drainage_density'],
    ['Physical', 'Bifurcation ratio', 'Rb = Nᵤ ÷ Nᵤ₊₁', 'Nᵤ = streams of order u', 'stream_order'],
    ['Earth', 'Great-circle distance', 'd = R · c, with c from the Haversine formula', 'R = 6371 km', 'gc_distance'],
    ['Earth', 'Earth circumference', 'C = 2πR', 'R = 6371 km → about 40 030 km', 'earth_props'],
    ['Earth', 'Surface area / volume', 'A = 4πR², V = (4/3)πR³', 'Sphere', 'earth_props'],
    ['Earth', 'Horizon distance', 'd ≈ √(2Rh)', 'h = eye height', 'horizon'],
    ['Time', 'Time difference from longitude', '4 minutes per degree (15° = 1 hour)', 'Δλ in degrees', 'lon_time'],
    ['Time', 'Local mean time', 'LMT = Standard time + 4 min × (λ − λstd)', 'East of standard meridian = ahead', 'solar_time'],
    ['Climate', 'Celsius ↔ Fahrenheit', '°F = °C × 9/5 + 32', 'K = °C + 273.15', 'temp_convert'],
    ['Climate', 'Annual range of temperature', 'Warmest month − Coldest month', '°C', 'temp_range'],
    ['Climate', 'Relative humidity', 'Actual vapour ÷ Capacity × 100', '%', 'rel_humidity'],
    ['Climate', 'Normal lapse rate', '6.5 °C fall per 1000 m rise', '°C per 1000 m', 'lapse'],
    ['Statistics', 'Mean', 'x̄ = Σx ÷ n', '', 'c_mean'],
    ['Statistics', 'Weighted mean', 'Σ(w·x) ÷ Σw', '', 'c_wmean'],
    ['Statistics', 'Median', 'Middle value of sorted data', '', 'c_median'],
    ['Statistics', 'Grouped median', 'L + [(N/2 − cf) ÷ f] × h', 'L = lower limit of median class', 'c_freqdist'],
    ['Statistics', 'Grouped mode', 'L + [(f₁ − f₀) ÷ (2f₁ − f₀ − f₂)] × h', 'Modal class', 'c_freqdist'],
    ['Statistics', 'Variance / Standard deviation', 'σ² = Σ(x − x̄)² ÷ n, σ = √σ²', '', 'c_sd'],
    ['Statistics', 'Coefficient of variation', 'CV = σ ÷ x̄ × 100', '%', 'c_cv'],
    ['Statistics', 'Sturges’ rule', 'k = 1 + 3.322 log₁₀ n', 'k = number of classes', 'c_classify'],
    ['Graphs', 'Pie diagram sector angle', 'Value ÷ Total × 360°', 'Degrees', 'g_pie'],
    ['Graphs', 'Percentage circle angle', 'Percentage × 3.6°', 'Degrees', 'g_pctcircle'],
    ['Graphs', 'Dot map', 'Dots = Value ÷ Value of one dot', '', 'g_dotmap'],
    ['Graphs', 'Choropleth class width', '(Max − Min) ÷ number of classes', '', 'g_choro'],
    ['GIS', 'Raster cell area', '(Cell size)²', 'm²', 'gis_raster'],
    ['GIS', 'Buffer area (point)', 'πr²', 'r = buffer distance', 'gis_buffer'],
    ['GIS', 'UTM zone', '⌊(λ + 180) ÷ 6⌋ + 1', '6° wide zones', 'gis_crs'],
    ['GIS', 'Union / intersect', 'A ∪ B = A + B − A ∩ B', 'Overlay analysis', 'gis_overlay']
  ].map(function (x) { return { g: x[0], n: x[1], f: x[2], v: x[3], c: x[4] }; });

  /* ---------------- worked numerical generators (each returns the 7-part solution) ---------------- */
  function mk(r) { return r; }
  var GEN = [
    { id: 'n_density', calc: 'pop_density', title: 'Population density', gen: function (R) {
      var A = R(2, 20) * 50, d = R(40, 400), P = A * d;
      return mk({ q: 'A district has a population of ' + f(P, 0) + ' and an area of ' + f(A, 0) + ' km². Find its population density.', given: ['Population = ' + f(P, 0) + ' persons', 'Area = ' + f(A, 0) + ' km²'], formula: 'Population density = Population ÷ Area',
        steps: ['Density = ' + f(P, 0) + ' ÷ ' + f(A, 0), 'Density = ' + f(d, 0)], val: d, unit: 'persons per km²', expl: 'Density shows how crowded an area is: on average ' + f(d, 0) + ' people live on each square kilometre.' }); } },
    { id: 'n_growth', calc: 'growth_rate', title: 'Decadal growth rate', gen: function (R) {
      var P1 = R(20, 90) * 10000, pc = R(5, 25), P2 = P1 * (100 + pc) / 100;
      return mk({ q: 'The population of a town was ' + f(P1, 0) + ' in the earlier census and ' + f(P2, 0) + ' ten years later. Find the decadal growth rate.', given: ['P₁ = ' + f(P1, 0), 'P₂ = ' + f(P2, 0)], formula: 'Growth rate (%) = (P₂ − P₁) ÷ P₁ × 100',
        steps: ['Change = ' + f(P2, 0) + ' − ' + f(P1, 0) + ' = ' + f(P2 - P1, 0), 'Growth rate = ' + f(P2 - P1, 0) + ' ÷ ' + f(P1, 0) + ' × 100', 'Growth rate = ' + f(pc, 2)], val: pc, unit: '% per decade', expl: 'The population grew by ' + f(pc, 2) + '% over the ten years; the annual (arithmetic) rate would be ' + f(pc / 10, 2) + '% per year.' }); } },
    { id: 'n_cbr', calc: 'birth_rate', title: 'Crude birth rate', gen: function (R) {
      var pop = R(2, 50) * 100000, rate = R(12, 35), b = pop * rate / 1000;
      return mk({ q: 'In a year there were ' + f(b, 0) + ' live births in a region whose mid-year population was ' + f(pop, 0) + '. Find the crude birth rate.', given: ['Live births = ' + f(b, 0), 'Mid-year population = ' + f(pop, 0)], formula: 'CBR = (Live births ÷ Mid-year population) × 1000',
        steps: ['CBR = (' + f(b, 0) + ' ÷ ' + f(pop, 0) + ') × 1000', 'CBR = ' + f(rate, 0)], val: rate, unit: 'births per 1000 persons', expl: 'About ' + f(rate, 0) + ' babies were born for every thousand people in the population.' }); } },
    { id: 'n_natural', calc: 'natural_growth', title: 'Natural growth rate', gen: function (R) {
      var b = R(15, 35), d = R(5, 14);
      return mk({ q: 'The birth rate of a region is ' + b + ' per thousand and its death rate is ' + d + ' per thousand. Find the natural growth rate.', given: ['Crude birth rate = ' + b + ' per 1000', 'Crude death rate = ' + d + ' per 1000'], formula: 'Natural growth rate = CBR − CDR',
        steps: ['Natural growth = ' + b + ' − ' + d, 'Natural growth = ' + (b - d) + ' per 1000 = ' + f((b - d) / 10, 1) + '%'], val: b - d, unit: 'per 1000 per year', expl: 'Births exceed deaths by ' + (b - d) + ' persons per thousand each year; migration is not included.' }); } },
    { id: 'n_sexratio', calc: 'sex_ratio', title: 'Sex ratio', gen: function (R) {
      var M = R(40, 90) * 10000, sr = R(88, 105) * 10, Fm = M * sr / 1000;
      return mk({ q: 'A district has ' + f(M, 0) + ' males and ' + f(Fm, 0) + ' females. Find the sex ratio (females per 1000 males).', given: ['Males = ' + f(M, 0), 'Females = ' + f(Fm, 0)], formula: 'Sex ratio = (Females ÷ Males) × 1000',
        steps: ['Sex ratio = (' + f(Fm, 0) + ' ÷ ' + f(M, 0) + ') × 1000', 'Sex ratio = ' + f(sr, 0)], val: sr, unit: 'females per 1000 males', expl: sr < 1000 ? 'There are fewer females than males.' : 'Females are equal to or more than males.' }); } },
    { id: 'n_literacy', calc: 'literacy', title: 'Effective literacy rate', gen: function (R) {
      var tot = R(50, 90) * 10000, ch = R(8, 16) * tot / 100, base = tot - ch, pc = R(55, 90), lit = base * pc / 100;
      return mk({ q: 'A block has a population of ' + f(tot, 0) + ', of which ' + f(ch, 0) + ' are aged 0–6 years. The number of literates is ' + f(lit, 0) + '. Find the effective literacy rate.', given: ['Total population = ' + f(tot, 0), 'Population aged 0–6 = ' + f(ch, 0), 'Literates = ' + f(lit, 0)], formula: 'Effective literacy rate = Literates ÷ (Total population − Population aged 0–6) × 100',
        steps: ['Population aged 7+ = ' + f(tot, 0) + ' − ' + f(ch, 0) + ' = ' + f(base, 0), 'Rate = ' + f(lit, 0) + ' ÷ ' + f(base, 0) + ' × 100', 'Rate = ' + f(pc, 2)], val: pc, unit: '%', expl: 'In Census of India practice children aged 0–6 are treated as illiterate by definition, so they are removed from the base.' }); } },
    { id: 'n_rf', calc: 'scale_converter', title: 'RF from a statement scale', gen: function (R) {
      var km = R(1, 25);
      return mk({ q: 'A map says “1 cm represents ' + km + ' km”. Write its Representative Fraction.', given: ['1 cm on map = ' + km + ' km on ground'], formula: 'RF = Map distance ÷ Ground distance (same unit)',
        steps: ['Convert ' + km + ' km to cm: ' + km + ' × 1 00 000 = ' + f(km * 100000, 0) + ' cm', 'RF = 1 cm ÷ ' + f(km * 100000, 0) + ' cm = 1 : ' + f(km * 100000, 0)], val: km * 100000, unit: '(RF denominator, scale 1 : N)', expl: 'One unit on the map stands for ' + f(km * 100000, 0) + ' of the same units on the ground. 1 km = 1 00 000 cm.' }); } },
    { id: 'n_mapdist', calc: 'map_to_real', title: 'Ground distance from map', gen: function (R) {
      var md = R(2, 12), N = R(1, 10) * 25000, g = md * N / 100000;
      return mk({ q: 'Two towns are ' + md + ' cm apart on a map of scale 1 : ' + f(N, 0) + '. Find the real distance.', given: ['Map distance = ' + md + ' cm', 'Scale = 1 : ' + f(N, 0)], formula: 'Ground distance = Map distance × N',
        steps: ['Ground distance = ' + md + ' × ' + f(N, 0) + ' = ' + f(md * N, 0) + ' cm', 'Convert: ' + f(md * N, 0) + ' ÷ 1 00 000 = ' + f(g, 3) + ' km'], val: g, unit: 'km', expl: '1 km = 1 00 000 cm, so the ground distance in cm is divided by 1 00 000 to get kilometres.' }); } },
    { id: 'n_gradient', calc: 'slope', title: 'Gradient and slope %', gen: function (R) {
      var rise = R(20, 400), run = R(500, 5000), g = rise / run;
      return mk({ q: 'A road climbs ' + rise + ' m over a horizontal distance of ' + f(run, 0) + ' m. Find the slope percentage.', given: ['Vertical rise = ' + rise + ' m', 'Horizontal distance = ' + f(run, 0) + ' m'], formula: 'Gradient = Vertical rise ÷ Horizontal distance; Slope % = Gradient × 100',
        steps: ['Gradient = ' + rise + ' ÷ ' + f(run, 0) + ' = ' + f(g, 5), 'Slope % = ' + f(g, 5) + ' × 100 = ' + f(g * 100, 3) + '%', 'Angle = tan⁻¹(' + f(g, 5) + ') = ' + f(Math.atan(g) * 180 / Math.PI, 3) + '°'], val: g * 100, unit: '%', expl: 'Rise per 100 m of horizontal distance is ' + f(g * 100, 2) + ' m (about 1 in ' + f(1 / g, 1) + ').' }); } },
    { id: 'n_ve', calc: 'vert_exag', title: 'Vertical exaggeration', gen: function (R) {
      var V = R(1, 9) * 1000, ve = R(2, 10), H = V * ve;
      return mk({ q: 'A profile is drawn with a horizontal scale of 1 : ' + f(H, 0) + ' and a vertical scale of 1 : ' + f(V, 0) + '. Find the vertical exaggeration.', given: ['Horizontal scale denominator = ' + f(H, 0), 'Vertical scale denominator = ' + f(V, 0)], formula: 'VE = Horizontal scale denominator ÷ Vertical scale denominator',
        steps: ['VE = ' + f(H, 0) + ' ÷ ' + f(V, 0), 'VE = ' + ve], val: ve, unit: '× (times)', expl: 'Heights are drawn ' + ve + ' times larger than they would be at the horizontal scale, which makes relief easier to see.' }); } },
    { id: 'n_mean', calc: 'c_mean', title: 'Arithmetic mean', gen: function (R) {
      var a = [], i, s = 0; for (i = 0; i < 6; i++) { a.push(R(10, 50)); s += a[i]; }
      return mk({ q: 'Monthly rainfall (cm) in six months was ' + a.join(', ') + '. Find the mean monthly rainfall.', given: ['Values: ' + a.join(', '), 'n = 6'], formula: 'Mean = Σx ÷ n',
        steps: ['Σx = ' + a.join(' + ') + ' = ' + s, 'Mean = ' + s + ' ÷ 6 = ' + f(s / 6, 3)], val: s / 6, unit: 'cm per month', expl: 'The mean is the value each month would have if the total were shared equally.' }); } },
    { id: 'n_contour', calc: 'contour_interval', title: 'Contour interval', gen: function (R) {
      var ci = [20, 25, 50, 100][R(0, 3)], hmin = R(0, 3) * 100, hmax = hmin + ci * R(4, 12), n = (hmax - hmin) / ci + 1;
      return mk({ q: 'A map shows ' + n + ' contour lines from ' + hmin + ' m (lowest) to ' + hmax + ' m (highest). Find the contour interval.', given: ['Highest = ' + hmax + ' m', 'Lowest = ' + hmin + ' m', 'Number of contour lines = ' + n], formula: 'CI = (H max − H min) ÷ (n − 1)',
        steps: ['CI = (' + hmax + ' − ' + hmin + ') ÷ (' + n + ' − 1)', 'CI = ' + (hmax - hmin) + ' ÷ ' + (n - 1) + ' = ' + ci], val: ci, unit: 'm', expl: 'Neighbouring contour lines differ by ' + ci + ' m in height.' }); } },
    { id: 'n_lontime', calc: 'lon_time', title: 'Time difference from longitude', gen: function (R) {
      var d = R(2, 24) * 5, mins = d * 4;
      return mk({ q: 'Two places differ in longitude by ' + d + '°. What is the difference in their local (solar) time?', given: ['Longitude difference = ' + d + '°'], formula: 'Time difference = Longitude difference × 4 minutes',
        steps: ['Time difference = ' + d + ' × 4 = ' + mins + ' minutes', mins + ' min = ' + Math.floor(mins / 60) + ' h ' + (mins % 60) + ' min'], val: mins, unit: 'minutes', expl: 'The Earth rotates 360° in 24 hours, i.e. 15° per hour or 1° every 4 minutes; the place further east is ahead.' }); } },
    { id: 'n_drain', calc: 'drainage_density', title: 'Drainage density', gen: function (R) {
      var A = R(20, 200), dd = R(2, 6), L = A * dd;
      return mk({ q: 'A drainage basin of ' + A + ' km² has streams with a total length of ' + L + ' km. Find the drainage density.', given: ['Total stream length = ' + L + ' km', 'Basin area = ' + A + ' km²'], formula: 'Dd = Total stream length ÷ Basin area',
        steps: ['Dd = ' + L + ' ÷ ' + A, 'Dd = ' + dd], val: dd, unit: 'km per km²', expl: 'A higher drainage density means more channels per unit area – usually impermeable rock or soil and little vegetation.' }); } },
    { id: 'n_sd', calc: 'c_sd', title: 'Standard deviation', gen: function (R) {
      var m = R(10, 30), d = R(1, 5), a = [m - d, m, m + d, m - 2 * d, m + 2 * d, m], mean = (6 * m) / 6, ss = 0, i; for (i = 0; i < 6; i++) ss += (a[i] - mean) * (a[i] - mean);
      var sd = Math.sqrt(ss / 6);
      return mk({ q: 'Find the standard deviation (population) of: ' + a.join(', ') + '.', given: ['Data: ' + a.join(', '), 'n = 6'], formula: 'σ = √[ Σ(x − x̄)² ÷ n ]',
        steps: ['Mean x̄ = ' + f(mean, 3), 'Σ(x − x̄)² = ' + f(ss, 3), 'Variance = ' + f(ss, 3) + ' ÷ 6 = ' + f(ss / 6, 4), 'σ = √' + f(ss / 6, 4) + ' = ' + f(sd, 4)], val: sd, unit: 'same unit as the data', expl: 'Standard deviation shows how far values typically lie from the mean.' }); } }
  ];
  function seeded(seed) { var s = seed; return function (a, b) { s = (s * 1664525 + 1013904223) % 4294967296; return a + Math.floor(s / 4294967296 * (b - a + 1)); }; }
  function rnd(a, b) { return a + Math.floor(Math.random() * (b - a + 1)); }
  function build(g, R) { var x = g.gen(R); x.id = g.id; x.title = g.title; x.calc = g.calc; x.ans = f(x.val, 4); return x; }

  /* ---------------- MCQ ---------------- */
  var MCQ = [
    ['Population density is calculated as:', ['Area ÷ Population', 'Population ÷ Area', 'Population × Area', 'Births ÷ Deaths'], 1, 'Density = Population ÷ Area, in persons per km².'],
    ['In the Census of India the sex ratio is the number of:', ['Males per 1000 females', 'Females per 100 males', 'Females per 1000 males', 'Males per 100 females'], 2, 'Sex ratio = females per 1000 males.'],
    ['A map has the scale 1 : 50 000. One centimetre on the map represents:', ['50 m', '50 km', '5 km', '0.5 km'], 3, '50 000 cm = 500 m = 0.5 km.'],
    ['Which of these is the LARGEST scale?', ['1 : 250 000', '1 : 50 000', '1 : 1 000 000', '1 : 2 000 000'], 1, 'The smaller the denominator, the larger the scale (more detail).'],
    ['Gradient is found by:', ['Horizontal distance ÷ Vertical difference', 'Vertical difference ÷ Horizontal distance', 'Vertical difference × Horizontal distance', 'Slope length ÷ Height'], 1, 'Gradient = vertical difference ÷ horizontal distance.'],
    ['Contour lines that are very close together show:', ['A gentle slope', 'A flat plain', 'A steep slope', 'A river'], 2, 'Closely spaced contours mean height changes quickly over a short distance.'],
    ['The median of 3, 7, 9, 12, 15 is:', ['7', '9', '9.2', '12'], 1, 'The middle value of five sorted numbers is the third: 9.'],
    ['The Earth rotates through how many degrees of longitude in one hour?', ['10°', '15°', '24°', '30°'], 1, '360° ÷ 24 h = 15° per hour (4 minutes per degree).'],
    ['Indian Standard Time is based on the meridian of:', ['75°E', '82°30′E', '90°E', '68°7′E'], 1, 'IST uses 82°30′E, which is 5 h 30 min ahead of UTC.'],
    ['Distance between two latitude-longitude points along the Earth’s surface is commonly found with the:', ['Pythagoras theorem on degrees', 'Haversine formula', 'Heron’s formula', 'Sturges’ rule'], 1, 'The Haversine formula gives great-circle distance on a sphere.'],
    ['Natural growth rate of population equals:', ['Birth rate + Death rate', 'Birth rate − Death rate', 'Immigration − Emigration', 'Birth rate × Death rate'], 1, 'Natural increase = births minus deaths (migration excluded).'],
    ['A population growing at 2% per year doubles in about (rule of 70):', ['14 years', '35 years', '70 years', '140 years'], 1, '70 ÷ 2 = 35 years.'],
    ['A histogram is used to show:', ['Discrete categories separately', 'A continuous frequency distribution', 'Parts of a whole', 'Flow of a process'], 1, 'The bars of a histogram touch because the classes are continuous.'],
    ['In a pie diagram, the sector angle for 25% is:', ['25°', '45°', '90°', '180°'], 2, '25% × 360° = 90°.'],
    ['A choropleth map shows data by:', ['Dots', 'Lines of equal value', 'Shading of areas (administrative units)', 'Bars on a map'], 2, 'Choropleth maps shade areas according to class values.'],
    ['An isopleth (isoline) joins places that have:', ['The same name', 'Equal value of a quantity', 'The same latitude only', 'Equal population'], 1, 'Isotherms, isobars and contours are isopleths.'],
    ['In a dot map, each dot represents:', ['A town', 'A fixed quantity of the data', 'A random value', 'A river'], 1, 'The value of one dot is stated in the legend.'],
    ['Raster data in GIS is made of:', ['Points only', 'A grid of cells (pixels)', 'Polygons only', 'Text labels'], 1, 'Raster = rows and columns of cells; vector = points, lines, polygons.'],
    ['Which are the three basic vector features in GIS?', ['Point, line, polygon', 'Pixel, cell, band', 'Bar, pie, line', 'Mean, mode, median'], 0, 'Vector features are points, lines and polygons.'],
    ['A buffer in GIS is:', ['A copy of a layer', 'A zone drawn at a stated distance around a feature', 'A type of projection', 'A pixel size'], 1, 'Buffering creates an area within a given distance of a feature.'],
    ['Standard deviation measures:', ['The middle value', 'The most frequent value', 'Dispersion (spread) around the mean', 'The range only'], 2, 'It shows how widely values vary around the mean.'],
    ['Effective literacy rate (Census of India) excludes which group from the denominator?', ['Aged 60 and above', 'Aged 0–6', 'Urban population', 'Migrants'], 1, 'Children aged 0–6 are excluded.'],
    ['A compound bar diagram is also called:', ['A subdivided (stacked) bar diagram', 'A histogram', 'A polygraph', 'A pie diagram'], 0, 'Bars are divided into component parts.'],
    ['UTM zones are how many degrees of longitude wide?', ['3°', '6°', '10°', '15°'], 1, 'The globe is divided into 60 zones of 6°.'],
    ['Vertical exaggeration of a section drawn at H 1 : 50 000 and V 1 : 10 000 is:', ['2×', '5×', '10×', '50×'], 1, '50 000 ÷ 10 000 = 5.'],
    ['Net migration equals:', ['Emigrants − Immigrants', 'Immigrants − Emigrants', 'Births − Deaths', 'Immigrants + Emigrants'], 1, 'In-migrants minus out-migrants.']
  ].map(function (x) { return { q: x[0], o: x[1], a: x[2], e: x[3] }; });

  /* ---------------- viva ---------------- */
  var VIVA = [
    ['What is a Representative Fraction?', 'It expresses the map scale as a ratio of map distance to ground distance in the same unit, e.g. 1 : 50 000.'],
    ['What is the difference between large-scale and small-scale maps?', 'A large-scale map (e.g. 1 : 25 000) shows a small area in great detail; a small-scale map (e.g. 1 : 10 000 000) shows a large area with little detail.'],
    ['What is a contour line?', 'An imaginary line on a map joining places of equal height above mean sea level.'],
    ['What does a gradient of 1 in 20 mean?', 'The ground rises (or falls) 1 unit vertically for every 20 units of horizontal distance, a slope of 5%.'],
    ['What is vertical exaggeration and why is it used?', 'Drawing the vertical scale larger than the horizontal scale so that relief features become visible in a profile.'],
    ['Distinguish mean, median and mode.', 'Mean is the arithmetic average, median the middle value of sorted data, mode the most frequent value.'],
    ['Why is the standard deviation more useful than the range?', 'It uses every value and measures the typical spread around the mean, so it is less affected by extreme values than the range.'],
    ['When do we use a histogram instead of a bar diagram?', 'A histogram is for continuous class intervals (bars touch, area is proportional to frequency); bar diagrams are for separate categories.'],
    ['What is a choropleth map?', 'A thematic map in which areas such as districts are shaded by classes of a data value, usually a ratio or density.'],
    ['What is a dot map suitable for?', 'Showing the distribution of a phenomenon such as population; each dot represents a fixed quantity.'],
    ['What is an isopleth map?', 'A map with lines joining places of equal value, e.g. isotherms (temperature), isobars (pressure), isohyets (rainfall).'],
    ['What is GIS?', 'A computer system that captures, stores, analyses and displays spatially referenced data.'],
    ['Difference between raster and vector data?', 'Raster data stores values in a grid of cells; vector data stores features as points, lines and polygons.'],
    ['What is meant by overlay analysis?', 'Combining two or more map layers to produce new information, using operations such as union, intersect and erase.'],
    ['Why does the sex ratio matter?', 'It reflects gender balance and social conditions in a population, and affects fertility and workforce patterns.'],
    ['What does a high drainage density indicate?', 'Many streams per unit area – generally impermeable ground, weak vegetation or heavy rainfall.']
  ].map(function (x) { return { q: x[0], a: x[1] }; });

  /* ---------------- short notes ---------------- */
  var NOTES = [
    ['Map scale', ['Scale = map distance : ground distance.', 'Three ways to state it: statement, representative fraction (RF), graphical (linear) scale.', 'Convert units first (1 km = 1 00 000 cm), then divide.', 'Area scale = (length scale)².']],
    ['Measures of central tendency', ['Mean: sum ÷ number of values; affected by extreme values.', 'Median: middle value after sorting; good for skewed data.', 'Mode: most frequent value; a set can have more than one.']],
    ['Measures of dispersion', ['Range = highest − lowest.', 'Quartile deviation = (Q3 − Q1) ÷ 2.', 'Standard deviation = √(mean of squared deviations).', 'Coefficient of variation compares variability of different data sets.']],
    ['Population growth', ['Natural increase = births − deaths.', 'Actual growth = natural increase + net migration.', 'Growth rate is given in % per year; doubling time ≈ 70 ÷ rate.']],
    ['Graphical representation', ['Bar diagrams: simple, multiple, compound.', 'Line graph and polygraph for trends over time.', 'Pie diagram and percentage circle for parts of a whole.', 'Histogram, frequency polygon and ogive for frequency distributions.']],
    ['Thematic maps', ['Dot map: dots represent a fixed quantity.', 'Choropleth: shaded areas for ratios/densities.', 'Isopleth: lines of equal value joined by interpolation.']],
    ['Slope and relief', ['Gradient = vertical difference ÷ horizontal distance.', 'Relative relief = highest − lowest point in a grid.', 'Closely spaced contours = steep slope, widely spaced = gentle slope.']],
    ['Latitude and longitude', ['Latitude: angle north/south of the equator (−90° to 90°).', 'Longitude: angle east/west of the Prime Meridian (−180° to 180°).', '1° latitude ≈ 111 km; the length of 1° longitude shrinks as cos(latitude).', '1° = 60′ = 3600″.']],
    ['Time and longitude', ['15° = 1 hour; 1° = 4 minutes.', 'IST is based on 82°30′E (UTC+5:30).', 'Crossing the International Date Line eastward: subtract a day; westward: add a day.']],
    ['GIS basics', ['Components: hardware, software, data, people, methods.', 'Data models: raster (cells) and vector (points, lines, polygons).', 'Operations: buffer, overlay (union, intersect, erase), query, network analysis.', 'GeoCalc only does the arithmetic; spatial operations need real GIS software and datasets.']]
  ].map(function (x) { return { t: x[0], p: x[1] }; });

  /* ---------------- practical guide ---------------- */
  var GUIDE = [
    ['Drawing a simple bar diagram', ['Choose a suitable scale so the tallest bar fits the page.', 'Draw equal-width bars with equal gaps, starting the vertical axis at zero.', 'Label both axes, give a title and write values above the bars.']],
    ['Drawing a pie diagram', ['Find the percentage of each category.', 'Angle = value ÷ total × 360°.', 'Start at 12 o’clock and draw sectors clockwise with a protractor; label each sector.']],
    ['Making a histogram', ['Arrange data in continuous classes.', 'Mark class limits on the x-axis and frequency (or frequency density) on the y-axis.', 'Draw adjacent bars without gaps.']],
    ['Drawing a dot map', ['Decide the value of one dot so the largest region has a manageable number of dots.', 'Dots in each region = value ÷ value of one dot.', 'Place dots where the phenomenon is actually concentrated.']],
    ['Preparing a choropleth map', ['Calculate a ratio or density for each area.', 'Group the values into 4–6 classes.', 'Use a light-to-dark single-colour scheme: darker = higher.', 'Add a legend with class limits.']],
    ['Drawing isopleths', ['Plot data values at their locations.', 'Interpolate between neighbouring values.', 'Join points of equal value with smooth lines at a fixed interval and label them.']],
    ['Measuring distance on a map', ['Measure with a ruler or divider (use thread for curved routes).', 'Multiply by the scale denominator.', 'Convert to km: cm ÷ 1 00 000.']],
    ['Drawing a cross-section (profile)', ['Draw a line across the contour map and note where it meets each contour.', 'Choose a vertical scale and draw the height at each crossing above a baseline.', 'Join the points smoothly and calculate vertical exaggeration.']]
  ].map(function (x) { return { t: x[0], p: x[1] }; });

  /* ---------------- chapter-wise calculator suggestions ---------------- */
  var CHAPTERS = [
    ['Fundamentals of Human Geography', 'The World Population – Distribution, Density and Growth', ['pop_density', 'growth_rate', 'pop_growth', 'doubling_time', 'natural_growth']],
    ['Fundamentals of Human Geography', 'Population Composition', ['sex_ratio', 'literacy', 'urban_rural', 'c_percent']],
    ['India: People and Economy', 'Population – Distribution, Density, Growth and Composition', ['pop_density', 'growth_rate', 'sex_ratio', 'literacy', 'birth_rate', 'death_rate', 'c_popanalysis']],
    ['India: People and Economy', 'Migration – Types, Causes and Consequences', ['migration', 'urban_rural']],
    ['Practical Work in Geography – Part II', 'Data – Its Source and Compilation / Data Processing', ['c_classify', 'c_freqdist', 'c_mean', 'c_median', 'c_mode', 'c_sd', 'c_cv', 'c_quartile']],
    ['Practical Work in Geography – Part II', 'Graphical Representation of Data', ['g_bar_simple', 'g_bar_multi', 'g_bar_comp', 'g_line', 'g_poly', 'g_pie', 'g_pctcircle', 'g_hist', 'g_fpoly', 'g_flow', 'g_dotmap', 'g_choro', 'g_isopleth']],
    ['Practical Work in Geography – Part II', 'Spatial Information Technology', ['gis_area', 'gis_buffer', 'gis_crs', 'gis_raster', 'gis_measure', 'gis_overlay', 'gis_units']],
    ['Practical Work in Geography – Part I (Class XI practical, for revision)', 'Maps, scale, contours, slope, profiles', ['scale_converter', 'map_to_real', 'real_to_map', 'map_area', 'contour_interval', 'slope', 'relief', 'vert_exag', 'dd_to_dms', 'lon_time']]
  ].map(function (x) { return { b: x[0], c: x[1], calcs: x[2] }; });

  /* ---------------- GIS tool classification ---------------- */
  var GISINFO = [
    ['GIS Area Calculation (lat/lon polygon)', 'Mathematical calculator', 'Needs only the corner coordinates you type in.'],
    ['Buffer distance / buffer area', 'Mathematical calculator', 'Computes the area; drawing the buffer polygon needs GIS software.'],
    ['Coordinate reference information', 'Reference tool', 'Looks up UTM zone / EPSG code from a location; reprojecting data needs GIS software.'],
    ['Raster cell area', 'Mathematical calculator', 'Arithmetic on cell size and grid size.'],
    ['Spatial data measurement', 'Mathematical calculator', 'Degree lengths and map-projection distortion from formulas.'],
    ['Overlay analysis (union, intersect, erase)', 'Concept + area arithmetic', 'GeoCalc works out areas after an overlay; producing the overlay geometry requires actual GIS software and spatial datasets.'],
    ['GIS unit conversion', 'Mathematical calculator', 'Unit factors only.'],
    ['Digitising, georeferencing, network analysis, interpolation of real surfaces', 'Requires GIS software', 'Not provided here – use QGIS or similar with real datasets.']
  ].map(function (x) { return { t: x[0], k: x[1], d: x[2] }; });

  /* ---------------- glossary ---------------- */
  var GLOSS = [
    ['Latitude', 'Angular distance of a place north or south of the equator, from 0° to 90°.'],
    ['Longitude', 'Angular distance of a place east or west of the Prime Meridian, from 0° to 180°.'],
    ['Equator', 'The imaginary line at 0° latitude that divides the Earth into the Northern and Southern Hemispheres.'],
    ['Prime Meridian', 'The 0° longitude line passing through Greenwich, London.'],
    ['Great circle', 'A circle on a sphere whose plane passes through the centre; the shortest surface route between two points lies along it.'],
    ['Haversine formula', 'A formula that gives the great-circle distance between two points from their latitudes and longitudes.'],
    ['Bearing', 'The direction from one point to another, measured clockwise from north in degrees.'],
    ['Antipode', 'The point on the opposite side of the Earth from a given location.'],
    ['Map scale', 'The ratio between a distance on the map and the corresponding distance on the ground.'],
    ['Representative Fraction (RF)', 'A scale written as a fraction or ratio without units, such as 1 : 50 000.'],
    ['Contour line', 'A line on a map joining places of equal elevation.'],
    ['Contour interval', 'The vertical difference in height between two consecutive contour lines.'],
    ['Gradient', 'The steepness of a slope: vertical difference divided by horizontal distance.'],
    ['Relief', 'The difference in height between the highest and lowest points of an area.'],
    ['Vertical exaggeration', 'Enlarging the vertical scale relative to the horizontal scale in a profile.'],
    ['Drainage density', 'Total length of streams in a drainage basin divided by the basin area.'],
    ['Stream order', 'A number that ranks streams in a network by branching; Strahler order starts at 1 for headwater streams.'],
    ['Population density', 'The number of persons per unit area, usually per square kilometre.'],
    ['Physiological density', 'Total population divided by net cultivated area.'],
    ['Crude birth rate', 'Number of live births per 1000 people in a year.'],
    ['Crude death rate', 'Number of deaths per 1000 people in a year.'],
    ['Natural growth rate', 'Birth rate minus death rate.'],
    ['Doubling time', 'The time a population takes to double in size at a constant growth rate.'],
    ['Sex ratio', 'Number of females per 1000 males in a population.'],
    ['Literacy rate', 'Percentage of the population that can read and write with understanding.'],
    ['Migration', 'Movement of people from one place to another to live there, temporarily or permanently.'],
    ['Mean', 'The arithmetic average of a set of values.'],
    ['Median', 'The middle value of data arranged in order.'],
    ['Mode', 'The value that occurs most often in the data.'],
    ['Standard deviation', 'A measure of how widely the values are spread around the mean.'],
    ['Frequency distribution', 'A table showing how many observations fall in each class or category.'],
    ['Histogram', 'A graph of adjacent bars showing a continuous frequency distribution.'],
    ['Choropleth map', 'A map in which areas are shaded according to the value of a statistic.'],
    ['Isopleth', 'A line on a map joining places with equal value of a quantity.'],
    ['Dot map', 'A map that uses dots, each standing for a fixed quantity, to show distribution.'],
    ['GIS', 'Geographic Information System: software and methods for capturing, storing, analysing and mapping spatial data.'],
    ['Raster data', 'Spatial data stored as a grid of cells (pixels), each with a value.'],
    ['Vector data', 'Spatial data stored as points, lines and polygons.'],
    ['Buffer', 'A zone around a map feature at a specified distance.'],
    ['Overlay', 'Combining two map layers to produce a new layer, e.g. union or intersect.'],
    ['UTM', 'Universal Transverse Mercator: a coordinate system dividing the world into 60 zones, each 6° wide.'],
    ['Time zone', 'A region that uses the same standard time, usually based on a meridian that is a multiple of 15°.'],
    ['International Date Line', 'An imaginary line near the 180° meridian where the calendar date changes by one day.'],
    ['Lapse rate', 'The rate at which air temperature falls with height; about 6.5 °C per 1000 m on average.'],
    ['Relative humidity', 'The amount of water vapour in air as a percentage of the most it could hold at that temperature.'],
    ['Isotherm', 'A line joining places with the same temperature.'],
    ['Isobar', 'A line joining places with the same atmospheric pressure.']
  ].map(function (x) { return { t: x[0], d: x[1] }; });

  GC.Learn = { SYLLABUS: SYLLABUS, formulas: FORMULAS, gens: GEN, mcq: MCQ, viva: VIVA, notes: NOTES, guide: GUIDE, chapters: CHAPTERS, gis: GISINFO, glossary: GLOSS,
    example: function (g, seed) { return build(g, seeded(seed || 7)); },
    random: function (g) { return build(g, rnd); } };
})(typeof window !== 'undefined' ? window : globalThis);
