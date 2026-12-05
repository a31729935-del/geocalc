/* GeoCalc – calculator registry, helpers and categories A–E
   (Distance & Navigation, Latitude/Longitude, Earth & Globe, Map & Scale, Area & Land) */
(function (root) {
  'use strict';
  var GC = root.GC = root.GC || {};
  var C = GC.Conv, S = GC.Stats;
  var R = 6371; // mean Earth radius, km

  GC.calcs = []; GC.calcMap = {};
  GC.reg = function (d) { d.cats = d.cats || [d.cat]; GC.calcs.push(d); GC.calcMap[d.id] = d; };

  GC.CATS = [
    { id: 'nav', title: 'Distance & Navigation', icon: 'compass' },
    { id: 'coord', title: 'Latitude & Longitude', icon: 'pin' },
    { id: 'earth', title: 'Earth & Globe', icon: 'globe' },
    { id: 'map', title: 'Map & Scale', icon: 'map' },
    { id: 'area', title: 'Area & Land Measurement', icon: 'square' },
    { id: 'pop', title: 'Population Geography', icon: 'users' },
    { id: 'time', title: 'Time & Time Zones', icon: 'clock' },
    { id: 'clim', title: 'Climate & Weather', icon: 'cloud' },
    { id: 'phys', title: 'Physical Geography', icon: 'mountain' },
    { id: 'conv', title: 'Unit Converter', icon: 'swap' }
  ];
  GC.C12CATS = [
    { id: 'c12stat', title: 'Statistical Calculations', icon: 'sigma' },
    { id: 'c12pop', title: 'Population Numericals', icon: 'users' },
    { id: 'c12map', title: 'Practical Map Calculations', icon: 'map' },
    { id: 'c12gfx', title: 'Data Processing & Graphs', icon: 'chart' },
    { id: 'c12gis', title: 'Spatial Information Technology (GIS)', icon: 'layers' }
  ];

  /* ---------- helpers ---------- */
  function fail(m) { var e = new Error(m); e.user = true; e.args = [].slice.call(arguments, 1); return e; }
  function ext(x, o) { if (o) for (var a in o) x[a] = o[a]; return x; }
  function num(k, l, o) { return ext({ k: k, l: l, t: 'num' }, o); }
  function sel(k, l, opts, def, o) { return ext({ k: k, l: l, t: 'sel', opts: opts, def: def }, o); }
  function txt(k, l, o) { return ext({ k: k, l: l, t: 'text' }, o); }
  function area(k, l, o) { return ext({ k: k, l: l, t: 'area' }, o); }
  function dt(k, l, o) { return ext({ k: k, l: l, t: 'dt' }, o); }
  function date(k, l, o) { return ext({ k: k, l: l, t: 'date' }, o); }
  function f(n, p) { return GC.fmt(n, p); }
  function rad(d) { return d * Math.PI / 180; }
  function deg(r) { return r * 180 / Math.PI; }
  var U = {
    len: [['m', 'm'], ['km', 'km'], ['ft', 'ft'], ['mi', 'mi'], ['yd', 'yd'], ['cm', 'cm'], ['nmi', 'nmi']],
    len2: [['m', 'm'], ['ft', 'ft']],
    spd: [['kmh', 'km/h'], ['mph', 'mph'], ['kn', 'kn'], ['ms', 'm/s']],
    time: [['h', 'h'], ['min', 'min'], ['s', 's'], ['day', 'day']],
    temp: [['C', '°C'], ['F', '°F'], ['K', 'K']]
  };
  var LAT = { min: -90, max: 90, ph: 'e.g. 28.6139' }, LON = { min: -180, max: 180, ph: 'e.g. 77.2090' };
  var LANDU = ['m2', 'km2', 'ft2', 'yd2', 'acre', 'ha', 'mi2'];
  function areaRows(m2, label) {
    return LANDU.map(function (u) { return [label || 'Area', C.fromBase('area', u, m2), C.label('area', u)]; });
  }
  function m(v, k, cat) { return C.toBase(cat || 'length', v[k + '_u'], v[k]); }

  /* ---- coordinate parsing / formatting ---- */
  function parseCoord(s, axis) {
    var str = String(s == null ? '' : s).trim().toUpperCase().replace(/−/g, '-');
    if (!str) throw fail('Value is required');
    var letters = str.match(/[NSEW]/g) || [], hemi = letters[0];
    if (letters.length > 1) throw fail('Cannot read coordinate: {0}', s);
    if (hemi && axis === 'lat' && hemi !== 'N' && hemi !== 'S') throw fail('Latitude must use N or S');
    if (hemi && axis === 'lon' && hemi !== 'E' && hemi !== 'W') throw fail('Longitude must use E or W');
    var nums = str.replace(/[NSEW]/g, ' ').match(/\d+(?:\.\d+)?|\.\d+/g);
    var rest = str.replace(/[NSEW]/g, '').replace(/\d+(?:\.\d+)?|\.\d+/g, '').replace(/[°º'"′″’”:\s,\-+]/g, '');
    if (!nums || nums.length > 3 || rest) throw fail('Cannot read coordinate: {0}', s);
    var d = +nums[0], mi = +nums[1] || 0, se = +nums[2] || 0;
    if (nums.length > 1 && (mi >= 60 || se >= 60)) throw fail('Minutes and seconds must be less than 60');
    if (nums.length > 1 && Math.floor(d) !== d) throw fail('Degrees must be a whole number when minutes are given');
    var dd = d + mi / 60 + se / 3600;
    if (/^\s*-/.test(str) || hemi === 'S' || hemi === 'W') dd = -dd;
    var lim = axis === 'lat' ? 90 : 180;
    if (Math.abs(dd) > lim + 1e-12) throw fail(axis === 'lat' ? 'Latitude must be between −90° and 90°' : 'Longitude must be between −180° and 180°');
    return dd;
  }
  function dmsParts(dd, digits) {
    var a = Math.abs(dd), d = Math.floor(a + 1e-12), mf = (a - d) * 60, mi = Math.floor(mf + 1e-12), s = (mf - mi) * 60;
    if (s < 0) s = 0; s = +s.toFixed(digits == null ? 2 : digits);
    if (s >= 60) { s = 0; mi++; } if (mi >= 60) { mi = 0; d++; }
    return { d: d, m: mi, s: s };
  }
  function hemiOf(dd, axis) { return dd === 0 ? '' : axis === 'lat' ? (dd < 0 ? 'S' : 'N') : (dd < 0 ? 'W' : 'E'); }
  function toDMS(dd, axis, digits) { var p = dmsParts(dd, digits); return p.d + '° ' + p.m + '′ ' + p.s + '″ ' + hemiOf(dd, axis); }
  function toDDM(dd, axis) {
    var a = Math.abs(dd), d = Math.floor(a), mi = +((a - d) * 60).toFixed(4);
    if (mi >= 60) { mi = 0; d++; }
    return d + '° ' + mi + '′ ' + hemiOf(dd, axis);
  }
  var DIRS = ['North', 'North-northeast', 'Northeast', 'East-northeast', 'East', 'East-southeast', 'Southeast', 'South-southeast', 'South', 'South-southwest', 'Southwest', 'West-southwest', 'West', 'West-northwest', 'Northwest', 'North-northwest'];
  var DABR = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
  function compass(b) { var i = Math.round(((b % 360) + 360) % 360 / 22.5) % 16; return DABR[i] + ' (' + DIRS[i] + ')'; }
  function norm360(x) { return ((x % 360) + 360) % 360; }
  function bearing(lat1, lon1, lat2, lon2) {
    var p1 = rad(lat1), p2 = rad(lat2), dl = rad(lon2 - lon1);
    var y = Math.sin(dl) * Math.cos(p2), x = Math.cos(p1) * Math.sin(p2) - Math.sin(p1) * Math.cos(p2) * Math.cos(dl);
    return norm360(deg(Math.atan2(y, x)));
  }
  function haversine(lat1, lon1, lat2, lon2) {
    var p1 = rad(lat1), p2 = rad(lat2), dp = p2 - p1, dl = rad(lon2 - lon1);
    var a = Math.sin(dp / 2) * Math.sin(dp / 2) + Math.cos(p1) * Math.cos(p2) * Math.sin(dl / 2) * Math.sin(dl / 2);
    a = Math.min(1, Math.max(0, a));
    return { a: a, c: 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)) };
  }

  GC.H = { fail: fail, num: num, sel: sel, txt: txt, area: area, dt: dt, date: date, f: f, rad: rad, deg: deg, U: U, R: R, areaRows: areaRows, m: m,
    parseCoord: parseCoord, toDMS: toDMS, toDDM: toDDM, hemiOf: hemiOf, compass: compass, DIRS: DIRS, LAT: LAT, LON: LON, norm360: norm360, haversine: haversine, ext: ext };

  /* ======================= A. DISTANCE & NAVIGATION ======================= */
  GC.reg({ id: 'gc_distance', cat: 'nav', icon: 'globe', title: 'Distance Between Two Coordinates',
    aliases: ['Great Circle Distance', 'Latitude and Longitude Distance', 'Coordinate Distance Calculator', 'Straight-Line Distance', 'Haversine'],
    desc: 'Shortest surface (great-circle) distance between two points from their latitude and longitude, plus the straight-line chord through the Earth.',
    formula: 'a = sin²(Δφ/2) + cos φ₁ · cos φ₂ · sin²(Δλ/2)\nc = 2 · atan2(√a, √(1−a))\nd = R · c      chord = 2R · sin(c/2)',
    vars: 'φ = latitude, λ = longitude (radians), R = 6371 km (mean Earth radius), c = central angle, d = surface distance',
    exact: false, approx: 'Approximate: the Earth is treated as a sphere, so results can differ from the real ellipsoid by up to about 0.5%.',
    fields: [num('lat1', 'Latitude of Point 1', LAT), num('lon1', 'Longitude of Point 1', LON), num('lat2', 'Latitude of Point 2', LAT), num('lon2', 'Longitude of Point 2', LON)],
    ex: { lat1: 28.6139, lon1: 77.209, lat2: 19.076, lon2: 72.8777 },
    run: function (v) {
      var h = haversine(v.lat1, v.lon1, v.lat2, v.lon2), d = R * h.c, chord = 2 * R * Math.sin(h.c / 2);
      return { res: [['Great-circle distance', d, 'km'], ['Great-circle distance', d / 1.609344, 'mi'], ['Great-circle distance', d / 1.852, 'nmi'], ['Straight-line (chord) distance', chord, 'km'], ['Central angle', deg(h.c), '°']],
        steps: ['φ₁ = ' + f(v.lat1, 4) + '°, φ₂ = ' + f(v.lat2, 4) + '°, Δφ = ' + f(v.lat2 - v.lat1, 4) + '°, Δλ = ' + f(v.lon2 - v.lon1, 4) + '°',
          'a = ' + f(h.a, 8), 'c = 2 · atan2(√a, √(1−a)) = ' + f(h.c, 8) + ' rad', 'd = ' + R + ' × ' + f(h.c, 8) + ' = ' + f(d) + ' km', 'chord = 2 × ' + R + ' × sin(c/2) = ' + f(chord) + ' km'] };
    } });

  GC.reg({ id: 'travel_distance', cat: 'nav', icon: 'route', title: 'Travel Distance Calculator',
    aliases: ['distance = speed × time'], desc: 'Distance travelled at a constant speed for a given time.',
    formula: 'Distance = Speed × Time', vars: 'Speed in km/h, mph, knots or m/s; Time in hours, minutes, seconds or days',
    exact: true,
    fields: [num('sp', 'Speed', { pos: true, u: U.spd, ud: 'kmh' }), num('tm', 'Time', { pos: true, u: U.time, ud: 'h' })],
    ex: { sp: 60, sp_u: 'kmh', tm: 2.5, tm_u: 'h' },
    run: function (v) {
      var ms = m(v, 'sp', 'speed'), s = m(v, 'tm', 'time'), d = ms * s;
      return { res: [['Distance', d / 1000, 'km'], ['Distance', d / 1609.344, 'mi'], ['Distance', d / 1852, 'nmi'], ['Distance', d, 'm']],
        steps: ['Speed = ' + f(v.sp) + ' ' + C.label('speed', v.sp_u) + ' = ' + f(ms, 4) + ' m/s', 'Time = ' + f(v.tm) + ' ' + C.label('time', v.tm_u) + ' = ' + f(s) + ' s', 'Distance = ' + f(ms, 4) + ' × ' + f(s) + ' = ' + f(d) + ' m'] };
    } });

  GC.reg({ id: 'travel_time', cat: 'nav', icon: 'clock', title: 'Travel Time Calculator',
    aliases: ['time = distance / speed'], desc: 'Time needed to cover a distance at a constant speed.',
    formula: 'Time = Distance ÷ Speed', vars: 'Distance in km, mi, nmi, m; Speed in km/h, mph, knots or m/s', exact: true,
    fields: [num('d', 'Distance', { pos: true, u: U.len, ud: 'km' }), num('sp', 'Speed', { pos: true, u: U.spd, ud: 'kmh' })],
    ex: { d: 450, d_u: 'km', sp: 60, sp_u: 'kmh' },
    run: function (v) {
      var dm = m(v, 'd'), ms = m(v, 'sp', 'speed'), s = dm / ms, h = Math.floor(s / 3600), mi = Math.floor((s - h * 3600) / 60), se = Math.round(s - h * 3600 - mi * 60);
      if (se === 60) { se = 0; mi++; } if (mi === 60) { mi = 0; h++; }
      return { res: [['Travel time', s / 3600, 'h'], ['Travel time (h:min:s)', h + ' h ' + mi + ' min ' + se + ' s', ''], ['Travel time', s / 60, 'min']],
        steps: ['Distance = ' + f(dm) + ' m, Speed = ' + f(ms, 4) + ' m/s', 'Time = ' + f(dm) + ' ÷ ' + f(ms, 4) + ' = ' + f(s) + ' s = ' + f(s / 3600) + ' h'] };
    } });

  GC.reg({ id: 'speed', cat: 'nav', icon: 'gauge', title: 'Speed Calculator',
    aliases: ['speed = distance / time'], desc: 'Average speed from the distance covered and the time taken.',
    formula: 'Speed = Distance ÷ Time', vars: 'Distance in km, mi, nmi, m; Time in h, min, s, day', exact: true,
    fields: [num('d', 'Distance', { pos: true, u: U.len, ud: 'km' }), num('tm', 'Time', { pos: true, u: U.time, ud: 'h' })],
    ex: { d: 120, d_u: 'km', tm: 1.5, tm_u: 'h' },
    run: function (v) {
      var dm = m(v, 'd'), s = m(v, 'tm', 'time'), ms = dm / s;
      return { res: [['Speed', ms * 3.6, 'km/h'], ['Speed', ms / 0.44704, 'mph'], ['Speed', ms / (1852 / 3600), 'kn'], ['Speed', ms, 'm/s']],
        steps: ['Distance = ' + f(dm) + ' m, Time = ' + f(s) + ' s', 'Speed = ' + f(dm) + ' ÷ ' + f(s) + ' = ' + f(ms, 4) + ' m/s', '1 m/s = 3.6 km/h → ' + f(ms * 3.6) + ' km/h'] };
    } });

  GC.reg({ id: 'bearing', cat: 'nav', icon: 'compass', title: 'Bearing Calculator',
    aliases: ['Direction Calculator', 'Initial Bearing', 'Final Bearing', 'Compass Direction between points'],
    desc: 'Initial and final compass bearing from Point 1 to Point 2 along the great circle, with the 16-point compass direction.',
    formula: 'θ = atan2( sin Δλ · cos φ₂ , cos φ₁ · sin φ₂ − sin φ₁ · cos φ₂ · cos Δλ )',
    vars: 'θ = bearing measured clockwise from true north (0°–360°), φ = latitude, λ = longitude',
    exact: false, approx: 'Approximate (spherical Earth). The bearing changes along a great-circle route, so initial and final bearings differ.',
    fields: [num('lat1', 'Latitude of Point 1', LAT), num('lon1', 'Longitude of Point 1', LON), num('lat2', 'Latitude of Point 2', LAT), num('lon2', 'Longitude of Point 2', LON)],
    ex: { lat1: 28.6139, lon1: 77.209, lat2: 19.076, lon2: 72.8777 },
    run: function (v) {
      var same = Math.abs(v.lat1 - v.lat2) < 1e-12 && (Math.abs(norm360(v.lon1) - norm360(v.lon2)) < 1e-12);
      if (same) throw fail('The two points are identical – bearing is undefined');
      var b1 = bearing(v.lat1, v.lon1, v.lat2, v.lon2), b2 = norm360(bearing(v.lat2, v.lon2, v.lat1, v.lon1) + 180), h = haversine(v.lat1, v.lon1, v.lat2, v.lon2);
      return { res: [['Initial bearing', b1, '°'], ['Initial direction', compass(b1), ''], ['Final bearing', b2, '°'], ['Final direction', compass(b2), ''], ['Great-circle distance', R * h.c, 'km']],
        steps: ['Δλ = ' + f(v.lon2 - v.lon1, 4) + '°', 'θ = atan2(sinΔλ·cosφ₂, cosφ₁·sinφ₂ − sinφ₁·cosφ₂·cosΔλ) = ' + f(b1, 4) + '° (normalised to 0–360°)', 'Final bearing = reverse bearing + 180° = ' + f(b2, 4) + '°'] };
    } });

  GC.reg({ id: 'compass', cat: 'nav', icon: 'compass', title: 'Compass Direction',
    aliases: ['Direction Calculator', 'Degrees to direction', 'Direction to degrees', 'Compass rose'],
    desc: 'Convert a bearing in degrees to the 16-point compass direction, or a compass point to degrees.',
    formula: 'Index = round(θ ÷ 22.5) mod 16        θ = Index × 22.5°', vars: 'θ = bearing in degrees clockwise from north; each compass point spans 22.5°', exact: true,
    fields: [sel('mode', 'Convert', [['d2c', 'Degrees → direction'], ['c2d', 'Direction → degrees']], 'd2c'),
      num('deg', 'Bearing (degrees)', { min: 0, max: 360, showIf: { k: 'mode', v: 'd2c' } }),
      sel('dir', 'Compass point', DIRS.map(function (d, i) { return [String(i), DABR[i] + ' – ' + d]; }), '0', { showIf: { k: 'mode', v: 'c2d' } })],
    ex: { mode: 'd2c', deg: 135 },
    run: function (v) {
      if (v.mode === 'c2d') { var i = +v.dir; return { res: [['Direction', DABR[i] + ' (' + DIRS[i] + ')', ''], ['Bearing', i * 22.5, '°']], steps: ['Bearing = ' + i + ' × 22.5° = ' + f(i * 22.5, 2) + '°'] }; }
      var idx = Math.round(norm360(v.deg) / 22.5) % 16;
      return { res: [['Direction', compass(v.deg), ''], ['Nearest exact bearing', idx * 22.5, '°']], steps: ['θ = ' + f(v.deg, 2) + '° → θ ÷ 22.5 = ' + f(norm360(v.deg) / 22.5, 3), 'Rounded index = ' + idx + ' → ' + DABR[idx]] };
    } });

  GC.reg({ id: 'antipode', cat: 'nav', cats: ['nav', 'earth'], icon: 'globe', title: 'Antipode Calculator',
    aliases: ['Antipodal Point Calculator', 'Opposite side of the Earth'], desc: 'Find the point diametrically opposite to a location on the globe.',
    formula: 'φ′ = −φ        λ′ = λ + 180° (if λ ≤ 0) or λ − 180° (if λ > 0)', vars: 'φ = latitude, λ = longitude (−180° to 180°)', exact: true,
    fields: [num('lat', 'Latitude', LAT), num('lon', 'Longitude', LON)], ex: { lat: 28.6139, lon: 77.209 },
    run: function (v) {
      var la = v.lat === 0 ? 0 : -v.lat, lo = v.lon > 0 ? v.lon - 180 : v.lon + 180;
      return { res: [['Antipode latitude', la, '°'], ['Antipode longitude', lo, '°'], ['Antipode (DMS)', toDMS(la, 'lat') + ', ' + toDMS(lo, 'lon'), ''], ['Distance to antipode (half circumference)', Math.PI * R, 'km']],
        steps: ['φ′ = −(' + f(v.lat, 4) + ') = ' + f(la, 4) + '°', v.lon > 0 ? 'λ > 0 so λ′ = ' + f(v.lon, 4) + ' − 180 = ' + f(lo, 4) + '°' : 'λ ≤ 0 so λ′ = ' + f(v.lon, 4) + ' + 180 = ' + f(lo, 4) + '°'],
        note: 'Most antipodes of land points fall in the ocean.' };
    } });

  GC.reg({ id: 'dest_point', cat: 'nav', icon: 'route', title: 'Destination Point (Bearing & Distance)',
    aliases: ['Destination from bearing', 'Travel direction and distance'], desc: 'Find where you end up after travelling a distance along a constant initial bearing on a great circle.',
    formula: 'φ₂ = asin( sin φ₁ cos δ + cos φ₁ sin δ cos θ )\nλ₂ = λ₁ + atan2( sin θ sin δ cos φ₁ , cos δ − sin φ₁ sin φ₂ )',
    vars: 'δ = distance ÷ R (angular distance), θ = initial bearing, R = 6371 km', exact: false, approx: 'Approximate (spherical Earth).',
    fields: [num('lat', 'Start latitude', LAT), num('lon', 'Start longitude', LON), num('b', 'Bearing (degrees)', { min: 0, max: 360 }), num('d', 'Distance', { nonneg: true, u: U.len, ud: 'km' })],
    ex: { lat: 28.6139, lon: 77.209, b: 90, d: 500, d_u: 'km' },
    run: function (v) {
      var dk = m(v, 'd') / 1000, dl = dk / R, p1 = rad(v.lat), th = rad(v.b);
      var p2 = Math.asin(Math.sin(p1) * Math.cos(dl) + Math.cos(p1) * Math.sin(dl) * Math.cos(th));
      var l2 = rad(v.lon) + Math.atan2(Math.sin(th) * Math.sin(dl) * Math.cos(p1), Math.cos(dl) - Math.sin(p1) * Math.sin(p2));
      var la = deg(p2), lo = ((deg(l2) + 540) % 360) - 180;
      return { res: [['Destination latitude', la, '°'], ['Destination longitude', lo, '°'], ['Destination (DMS)', toDMS(la, 'lat') + ', ' + toDMS(lo, 'lon'), '']],
        steps: ['δ = ' + f(dk) + ' km ÷ ' + R + ' = ' + f(dl, 6) + ' rad', 'φ₂ = ' + f(la, 6) + '°', 'λ₂ = ' + f(lo, 6) + '° (normalised to −180°…180°)'] };
    } });

  /* ======================= B. LATITUDE & LONGITUDE ======================= */
  GC.reg({ id: 'dd_to_dms', cat: 'coord', cats: ['coord', 'c12map'], icon: 'pin', title: 'Decimal Degrees to DMS',
    aliases: ['Latitude Converter', 'Longitude Converter', 'DD to DMS'], desc: 'Convert decimal degrees to degrees, minutes and seconds.',
    formula: 'D = ⌊|DD|⌋      M = ⌊(|DD| − D) × 60⌋      S = ((|DD| − D) × 60 − M) × 60',
    vars: 'DD = decimal degrees, D = degrees, M = minutes (′), S = seconds (″); 1° = 60′ = 3600″', exact: true,
    fields: [sel('ax', 'Coordinate type', [['lat', 'Latitude'], ['lon', 'Longitude']], 'lat'), num('dd', 'Decimal degrees', { neg: true, ph: 'e.g. 28.6139' })],
    ex: { ax: 'lat', dd: 28.6139 },
    run: function (v) {
      var lim = v.ax === 'lat' ? 90 : 180;
      if (Math.abs(v.dd) > lim) throw fail(v.ax === 'lat' ? 'Latitude must be between −90° and 90°' : 'Longitude must be between −180° and 180°');
      var p = dmsParts(v.dd, 4), a = Math.abs(v.dd);
      return { res: [['Degrees minutes seconds', toDMS(v.dd, v.ax, 4), ''], ['Degrees', p.d, '°'], ['Minutes', p.m, '′'], ['Seconds', p.s, '″'], ['Degrees decimal minutes', toDDM(v.dd, v.ax), '']],
        steps: ['Degrees D = ⌊' + f(a, 6) + '⌋ = ' + p.d, 'Minutes M = ⌊(' + f(a, 6) + ' − ' + p.d + ') × 60⌋ = ' + p.m, 'Seconds S = ((' + f(a, 6) + ' − ' + p.d + ') × 60 − ' + p.m + ') × 60 = ' + f(p.s, 4), 'Hemisphere: ' + (hemiOf(v.dd, v.ax) || '(zero – none)')] };
    } });

  GC.reg({ id: 'dms_to_dd', cat: 'coord', cats: ['coord', 'c12map'], icon: 'pin', title: 'DMS to Decimal Degrees',
    aliases: ['DMS to DD', 'Degrees minutes seconds to decimal'], desc: 'Convert degrees, minutes and seconds to decimal degrees.',
    formula: 'DD = ±(D + M/60 + S/3600)', vars: 'D = degrees, M = minutes, S = seconds; S and W are negative', exact: true,
    fields: [sel('h', 'Hemisphere', [['N', 'N'], ['S', 'S'], ['E', 'E'], ['W', 'W']], 'N'), num('d', 'Degrees', { nonneg: true, int: true }), num('mi', 'Minutes', { nonneg: true, max: 59.99999, def: '0' }), num('s', 'Seconds', { nonneg: true, max: 59.99999, def: '0' })],
    ex: { h: 'N', d: 28, mi: 36, s: 50.04 },
    run: function (v) {
      var lim = (v.h === 'N' || v.h === 'S') ? 90 : 180, dd = v.d + v.mi / 60 + v.s / 3600;
      if (dd > lim + 1e-12) throw fail(lim === 90 ? 'Latitude must be between −90° and 90°' : 'Longitude must be between −180° and 180°');
      var sg = (v.h === 'S' || v.h === 'W') ? -1 : 1;
      return { res: [['Decimal degrees', sg * dd, '°']], steps: ['DD = ' + v.d + ' + ' + v.mi + '/60 + ' + v.s + '/3600', 'DD = ' + f(dd, 6) + '°', 'Hemisphere ' + v.h + ' → sign ' + (sg < 0 ? '−' : '+') + ' → ' + f(sg * dd, 6) + '°'] };
    } });

  GC.reg({ id: 'coord_format', cat: 'coord', cats: ['coord', 'c12map'], icon: 'pin', title: 'Coordinate Format Converter',
    aliases: ['GPS Coordinate Calculator', 'Latitude Converter', 'Longitude Converter', 'Latitude and Longitude', 'Coordinate Conversion', 'Degrees decimal minutes'],
    desc: 'Type a latitude and a longitude in any common format (decimal, DMS, degrees-decimal-minutes, with N/S/E/W or signs) and see them in all formats.',
    formula: 'DD = D + M/60 + S/3600      DDM: minutes = (DD − D) × 60', vars: 'DD = decimal degrees, DMS = degrees-minutes-seconds, DDM = degrees and decimal minutes', exact: true,
    fields: [txt('lat', 'Latitude (any format)', { ph: '28°36′50″N  or  28.6139' }), txt('lon', 'Longitude (any format)', { ph: '77°12′32″E  or  77.2090' })],
    ex: { lat: '28°36\'50"N', lon: '77 12 32 E' },
    run: function (v) {
      var la = parseCoord(v.lat, 'lat'), lo = parseCoord(v.lon, 'lon');
      return { res: [['Latitude (decimal)', la, '°'], ['Longitude (decimal)', lo, '°'], ['Latitude (DMS)', toDMS(la, 'lat'), ''], ['Longitude (DMS)', toDMS(lo, 'lon'), ''],
        ['Latitude (DDM)', toDDM(la, 'lat'), ''], ['Longitude (DDM)', toDDM(lo, 'lon'), ''], ['Map-ready pair', f(la, 6) + ', ' + f(lo, 6), '']],
        steps: ['Parsed latitude → ' + f(la, 6) + '°', 'Parsed longitude → ' + f(lo, 6) + '°', 'DMS = degrees, then (fraction × 60) minutes, then (fraction × 60) seconds'] };
    } });

  GC.reg({ id: 'hemisphere', cat: 'coord', icon: 'globe', title: 'Hemisphere Finder',
    aliases: ['Which hemisphere', 'Heat zone finder', 'Torrid Temperate Frigid zone'], desc: 'Find the hemispheres (N/S and E/W) and the heat zone of a location.',
    formula: 'φ > 0 → Northern; φ < 0 → Southern; λ > 0 → Eastern; λ < 0 → Western\nTorrid: |φ| ≤ 23.5°, Temperate: 23.5°–66.5°, Frigid: ≥ 66.5°',
    vars: 'φ = latitude, λ = longitude; 0° latitude = Equator, 0° longitude = Prime Meridian', exact: true,
    fields: [num('lat', 'Latitude', LAT), num('lon', 'Longitude', LON)], ex: { lat: -33.8688, lon: 151.2093 },
    run: function (v) {
      var ns = v.lat > 0 ? 'Northern Hemisphere' : v.lat < 0 ? 'Southern Hemisphere' : 'On the Equator', ew = v.lon > 0 && v.lon < 180 ? 'Eastern Hemisphere' : v.lon < 0 && v.lon > -180 ? 'Western Hemisphere' : v.lon === 0 ? 'On the Prime Meridian' : 'On the 180° meridian';
      var a = Math.abs(v.lat), zone = a <= 23.5 ? 'Torrid Zone' : a < 66.5 ? 'Temperate Zone' : 'Frigid Zone';
      return { res: [['Latitude hemisphere', ns, ''], ['Longitude hemisphere', ew, ''], ['Heat zone', zone, ''], ['Position', toDMS(v.lat, 'lat') + ', ' + toDMS(v.lon, 'lon'), '']],
        steps: ['Latitude ' + f(v.lat, 4) + '° is ' + (v.lat > 0 ? 'positive' : v.lat < 0 ? 'negative' : 'zero'), 'Longitude ' + f(v.lon, 4) + '° is ' + (v.lon > 0 ? 'positive' : v.lon < 0 ? 'negative' : 'zero'), '|φ| = ' + f(a, 4) + '° → ' + zone] };
    } });

  GC.reg({ id: 'coord_validate', cat: 'coord', icon: 'check', title: 'Coordinate Validation',
    aliases: ['Validate latitude longitude', 'GPS Coordinate Calculator', 'Check coordinates'], desc: 'Check whether a latitude/longitude pair is valid and explain any problem.',
    formula: '−90° ≤ φ ≤ 90°  and  −180° ≤ λ ≤ 180°', vars: 'φ = latitude, λ = longitude', exact: true,
    fields: [txt('lat', 'Latitude (any format)', { ph: 'e.g. 95.2' }), txt('lon', 'Longitude (any format)', { ph: 'e.g. 77.2' })], ex: { lat: '28.6139', lon: '77.2090' },
    run: function (v) {
      var la = null, lo = null, probs = [];
      try { la = parseCoord(v.lat, 'lat'); } catch (e) { probs.push((e.args && e.args.length) ? GC.t(e.message, e.args[0]) : GC.t(e.message)); }
      try { lo = parseCoord(v.lon, 'lon'); } catch (e2) { probs.push((e2.args && e2.args.length) ? GC.t(e2.message, e2.args[0]) : GC.t(e2.message)); }
      if (probs.length) {
        var n1 = parseFloat(String(v.lat).replace('−', '-')), n2 = parseFloat(String(v.lon).replace('−', '-'));
        var swap = (Math.abs(n1) > 90 && Math.abs(n1) <= 180 && Math.abs(n2) <= 90) ? [['Hint', 'Latitude and longitude may be swapped', '']] : [];
        return { res: [['Status', 'Invalid', '']].concat(probs.map(function (p) { return ['Problem', p, '']; }), swap), steps: ['Latitude must be within ±90°, longitude within ±180°'] };
      }
      return { res: [['Status', 'Valid', ''], ['Latitude', la, '°'], ['Longitude', lo, '°'], ['Normalised', f(la, 6) + ', ' + f(lo, 6), '']], steps: ['−90 ≤ ' + f(la, 6) + ' ≤ 90 ✓', '−180 ≤ ' + f(lo, 6) + ' ≤ 180 ✓'], note: Math.abs(la) === 90 ? 'At a pole every longitude refers to the same point.' : '' };
    } });

  /* ======================= C. EARTH & GLOBE ======================= */
  GC.reg({ id: 'earth_props', cat: 'earth', icon: 'globe', title: 'Earth Size Calculator',
    aliases: ["Earth's Radius Calculator", "Earth's Diameter Calculator", "Earth's Circumference Calculator", "Earth's Surface Area Calculator", "Earth's Volume Calculator"],
    desc: 'Radius, diameter, circumference, surface area and volume of the Earth (or any sphere) from any one known quantity.',
    formula: 'D = 2R      C = 2πR      A = 4πR²      V = (4/3)πR³', vars: 'R = radius, D = diameter, C = circumference, A = surface area, V = volume', exact: false,
    approx: 'Approximate: a perfect sphere. The real Earth is an oblate spheroid (equatorial radius 6378.137 km, polar radius 6356.752 km).',
    fields: [sel('known', 'Known quantity', [['std', 'Use standard mean radius (6371 km)'], ['r', 'Radius'], ['d', 'Diameter'], ['c', 'Circumference'], ['a', 'Surface area'], ['v', 'Volume']], 'std'),
      num('val', 'Value', { pos: true, showIf: { k: 'known', v: ['r', 'd', 'c', 'a', 'v'] } }),
      sel('u1', 'Unit', [['km', 'km'], ['mi', 'mi'], ['m', 'm']], 'km', { showIf: { k: 'known', v: ['r', 'd', 'c'] } }),
      sel('u2', 'Unit', [['km2', 'km²'], ['mi2', 'mi²']], 'km2', { showIf: { k: 'known', v: ['a'] } }),
      sel('u3', 'Unit', [['km3', 'km³'], ['mi3', 'mi³']], 'km3', { showIf: { k: 'known', v: ['v'] } })],
    ex: { known: 'c', val: 40075, u1: 'km' },
    run: function (v) {
      var r, k = v.known, st = [];
      if (k === 'std') { r = 6371; st.push('R = 6371 km (standard mean radius)'); }
      else if (k === 'a' || k === 'v') {
        var sc = v.u2 === 'mi2' || v.u3 === 'mi3' ? 1.609344 : 1;
        if (k === 'a') { var akm = v.val * (v.u2 === 'mi2' ? sc * sc : 1); r = Math.sqrt(akm / (4 * Math.PI)); st.push('R = √(A ÷ 4π) = √(' + f(akm) + ' ÷ 4π) = ' + f(r) + ' km'); }
        else { var vkm = v.val * (v.u3 === 'mi3' ? sc * sc * sc : 1); r = Math.cbrt(3 * vkm / (4 * Math.PI)); st.push('R = ∛(3V ÷ 4π) = ' + f(r) + ' km'); }
      } else {
        var km = v.val * { km: 1, mi: 1.609344, m: 0.001 }[v.u1];
        r = k === 'r' ? km : k === 'd' ? km / 2 : km / (2 * Math.PI);
        st.push(k === 'r' ? 'R = ' + f(km) + ' km' : k === 'd' ? 'R = D ÷ 2 = ' + f(r) + ' km' : 'R = C ÷ 2π = ' + f(r) + ' km');
      }
      var d = 2 * r, c = 2 * Math.PI * r, a = 4 * Math.PI * r * r, vo = 4 / 3 * Math.PI * r * r * r, mi = 1.609344;
      st.push('D = 2R = ' + f(d) + ' km', 'C = 2πR = ' + f(c) + ' km', 'A = 4πR² = ' + f(a) + ' km²', 'V = (4/3)πR³ = ' + f(vo) + ' km³');
      return { res: [['Radius', r, 'km'], ['Radius', r / mi, 'mi'], ['Diameter', d, 'km'], ['Diameter', d / mi, 'mi'], ['Circumference', c, 'km'], ['Circumference', c / mi, 'mi'], ['Surface area', a, 'km²'], ['Surface area', a / (mi * mi), 'mi²'], ['Volume', vo, 'km³'], ['Volume', vo / (mi * mi * mi), 'mi³'], ['Difference from 6371 km radius', (r - 6371) / 6371 * 100, '%']], steps: st };
    } });

  GC.reg({ id: 'horizon', cat: 'earth', icon: 'eye', title: 'Horizon Distance Calculator',
    aliases: ['Distance to Horizon', 'How far can I see', 'Line of sight distance'], desc: 'Distance to the horizon for an observer at a given height (optionally to a target of given height).',
    formula: 'd = √(2Rh + h²) ≈ √(2Rh)      with refraction: d ≈ √(2 · (7/6)R · h)', vars: 'R = 6371 km, h = height of eye above sea level, d = distance along the surface (approx.)', exact: false,
    approx: 'Approximate: spherical Earth, no terrain. Atmospheric refraction (standard 7/6 R) extends the visible distance by roughly 8%.',
    fields: [num('h', 'Observer height', { nonneg: true, u: [['m', 'm'], ['ft', 'ft'], ['km', 'km']], ud: 'm' }), num('h2', 'Target height (optional)', { nonneg: true, opt: true, u: [['m', 'm'], ['ft', 'ft'], ['km', 'km']], ud: 'm' })],
    ex: { h: 1.7, h_u: 'm', h2: 0, h2_u: 'm' },
    run: function (v) {
      var h1 = m(v, 'h') / 1000, h2 = v.h2 == null ? 0 : m(v, 'h2') / 1000, g = function (h, r) { return Math.sqrt(2 * r * h + h * h); };
      var d1 = g(h1, R), d2 = g(h2, R), r1 = g(h1, R * 7 / 6), r2 = g(h2, R * 7 / 6);
      var res = [['Geometric horizon distance', d1, 'km'], ['Geometric horizon distance', d1 / 1.609344, 'mi'], ['Horizon with refraction', r1, 'km']];
      if (h2 > 0) res.push(['Max. distance to see the target', d1 + d2, 'km'], ['Max. distance with refraction', r1 + r2, 'km']);
      return { res: res, steps: ['h = ' + f(h1 * 1000) + ' m = ' + f(h1, 6) + ' km', 'd = √(2 × ' + R + ' × ' + f(h1, 6) + ' + ' + f(h1 * h1, 8) + ') = ' + f(d1) + ' km', 'Refraction: R′ = (7/6) × 6371 = ' + f(R * 7 / 6) + ' km → d = ' + f(r1) + ' km'] };
    } });

  GC.reg({ id: 'curvature', cat: 'earth', icon: 'globe', title: 'Earth Curvature Calculator',
    aliases: ['Earth Curvature Drop', 'Hidden height', 'Bulge'], desc: 'How far the Earth’s surface drops below a straight tangent line after a given distance.',
    formula: 'drop = √(R² + d²) − R ≈ d² ÷ (2R)', vars: 'R = 6371 km, d = distance along the line of sight (tangent), drop = curvature drop', exact: false,
    approx: 'Approximate: spherical Earth, ignores atmospheric refraction (which reduces the apparent drop by about 1/7).',
    fields: [num('d', 'Distance', { pos: true, u: [['km', 'km'], ['mi', 'mi'], ['m', 'm']], ud: 'km' })], ex: { d: 10, d_u: 'km' },
    run: function (v) {
      var dk = m(v, 'd') / 1000, drop = Math.sqrt(R * R + dk * dk) - R, ap = dk * dk / (2 * R);
      return { res: [['Curvature drop', drop * 1000, 'm'], ['Curvature drop', drop * 1000 / 0.3048, 'ft'], ['Approximation d²/2R', ap * 1000, 'm']],
        steps: ['d = ' + f(dk) + ' km', 'drop = √(' + R + '² + ' + f(dk) + '²) − ' + R + ' = ' + f(drop * 1000, 6) + ' m', 'Check: d²/2R = ' + f(ap * 1000, 6) + ' m'] };
    } });

  GC.reg({ id: 'earth_motion', cat: 'earth', icon: 'sun', title: 'Earth Rotation & Revolution',
    aliases: ['Earth’s Rotation and Revolution Calculations', 'Rotation speed at latitude', 'Orbital speed'], desc: 'Linear speed of a point on Earth due to rotation at a latitude, plus angles turned by rotation and revolution.',
    formula: 'v = 2πR cos φ ÷ T      rotation angle = 15° × hours (solar)      revolution angle = 360° × days ÷ 365.25',
    vars: 'R = 6371 km, φ = latitude, T = 23.934 h (sidereal day), orbital speed ≈ 29.78 km/s', exact: false, approx: 'Approximate: spherical Earth, mean orbital values.',
    fields: [num('lat', 'Latitude', LAT), num('hrs', 'Hours elapsed (optional)', { nonneg: true, opt: true }), num('days', 'Days elapsed (optional)', { nonneg: true, opt: true })], ex: { lat: 28.6, hrs: 6, days: 91 },
    run: function (v) {
      var T = 23.9345, vk = 2 * Math.PI * R * Math.cos(rad(v.lat)) / T, res = [['Rotation speed at this latitude', vk, 'km/h'], ['Rotation speed at this latitude', vk / 3.6, 'm/s'], ['Equatorial rotation speed', 2 * Math.PI * R / T, 'km/h'], ['Mean orbital speed', 29.78, 'km/s'], ['Mean orbital speed', 29.78 * 3600, 'km/h']];
      var st = ['v = 2π × ' + R + ' × cos(' + f(v.lat, 2) + '°) ÷ ' + T + ' = ' + f(vk) + ' km/h'];
      if (v.hrs != null) { res.push(['Angle rotated in the given hours (solar day)', 15 * v.hrs, '°']); st.push('15° × ' + f(v.hrs) + ' h = ' + f(15 * v.hrs) + '°'); }
      if (v.days != null) { res.push(['Angle revolved around the Sun', 360 * v.days / 365.25, '°']); st.push('360° × ' + f(v.days) + ' ÷ 365.25 = ' + f(360 * v.days / 365.25) + '°'); }
      return { res: res, steps: st, note: 'Rotation: one turn takes about 23 h 56 min (sidereal) or 24 h (solar day).' };
    } });

  /* ======================= D. MAP & SCALE ======================= */
  function scaleFields() {
    return [sel('sm', 'Scale given as', [['rf', 'Representative Fraction (1 : N)'], ['st', 'Statement (1 cm = X)']], 'rf'),
      num('N', 'Scale denominator N (1 : N)', { pos: true, ph: 'e.g. 50000', showIf: { k: 'sm', v: 'rf' } }),
      num('sx', '1 cm on the map represents', { pos: true, showIf: { k: 'sm', v: 'st' }, u: [['km', 'km'], ['m', 'm'], ['mi', 'mi']], ud: 'km' })];
  }
  function getN(v) { return v.sm === 'st' ? v.sx * { km: 1e5, m: 100, mi: 160934.4 }[v.sx_u] : v.N; }
  GC.getN = getN;

  GC.reg({ id: 'map_to_real', cat: 'map', cats: ['map', 'c12map'], icon: 'map', title: 'Real Distance from Map Distance',
    aliases: ['Distance from Map', 'Map Scale Calculator', 'Ground distance'], desc: 'Ground distance from a distance measured on a map and the map scale.',
    formula: 'Ground distance = Map distance × N      (scale RF = 1 : N)', vars: 'N = scale denominator; map distance and ground distance in the same unit before conversion', exact: true,
    fields: [num('md', 'Distance on map', { pos: true, u: [['cm', 'cm'], ['mm', 'mm'], ['in', 'in']], ud: 'cm' })].concat(scaleFields()),
    ex: { md: 4.5, md_u: 'cm', sm: 'rf', N: 50000 },
    run: function (v) {
      var N = getN(v), g = m(v, 'md') * N;
      return { res: [['Ground distance', g / 1000, 'km'], ['Ground distance', g, 'm'], ['Ground distance', g / 1609.344, 'mi']],
        steps: ['N = ' + f(N), 'Ground distance = ' + f(v.md) + ' ' + v.md_u + ' × ' + f(N) + ' = ' + f(v.md * N) + ' ' + v.md_u, 'Convert to metres: ' + f(g) + ' m = ' + f(g / 1000) + ' km'] };
    } });

  GC.reg({ id: 'real_to_map', cat: 'map', cats: ['map', 'c12map'], icon: 'map', title: 'Map Distance from Real Distance',
    aliases: ['Distance on map', 'Map Scale Calculator'], desc: 'Length on the map that represents a given ground distance.',
    formula: 'Map distance = Ground distance ÷ N', vars: 'N = scale denominator (RF = 1 : N)', exact: true,
    fields: [num('gd', 'Ground distance', { pos: true, u: [['km', 'km'], ['m', 'm'], ['mi', 'mi']], ud: 'km' })].concat(scaleFields()),
    ex: { gd: 12, gd_u: 'km', sm: 'rf', N: 100000 },
    run: function (v) {
      var N = getN(v), mm = m(v, 'gd') / N;
      return { res: [['Map distance', mm * 100, 'cm'], ['Map distance', mm * 1000, 'mm'], ['Map distance', mm / 0.0254, 'in']],
        steps: ['Ground distance = ' + f(m(v, 'gd')) + ' m = ' + f(m(v, 'gd') * 100) + ' cm', 'Map distance = ' + f(m(v, 'gd') * 100) + ' ÷ ' + f(N) + ' = ' + f(mm * 100, 6) + ' cm'] };
    } });

  GC.reg({ id: 'scale_converter', cat: 'map', cats: ['map', 'c12map'], icon: 'ruler', title: 'Scale Converter (RF, Statement, Linear)',
    aliases: ['Scale Ratio Converter', 'RF Scale Converter', 'Representative Fraction Calculator', 'Linear Scale Calculator', 'Map Scale', 'RF Scale', 'Linear Scale'],
    desc: 'Convert between Representative Fraction, statement scale and linear (graphical) scale. Also draws a scale bar.',
    formula: 'RF = Map distance ÷ Ground distance (same unit) = 1 : N\nN = ground distance (cm) ÷ map distance (cm)', vars: 'N = how many times the ground is larger than the map; larger N = smaller scale', exact: true,
    fields: [sel('sm', 'Scale given as', [['rf', 'Representative Fraction (1 : N)'], ['st', 'Statement (1 cm = X)'], ['lin', 'Linear: line length = ground distance']], 'rf'),
      num('N', 'Scale denominator N (1 : N)', { pos: true, showIf: { k: 'sm', v: 'rf' }, ph: 'e.g. 50000' }),
      num('sx', '1 cm on the map represents', { pos: true, showIf: { k: 'sm', v: 'st' }, u: [['km', 'km'], ['m', 'm'], ['mi', 'mi']], ud: 'km' }),
      num('ll', 'Line length on map (cm)', { pos: true, showIf: { k: 'sm', v: 'lin' } }),
      num('gd', 'Ground distance it represents', { pos: true, showIf: { k: 'sm', v: 'lin' }, u: [['km', 'km'], ['m', 'm'], ['mi', 'mi']], ud: 'km' })],
    ex: { sm: 'st', sx: 0.5, sx_u: 'km' },
    run: function (v) {
      var N = v.sm === 'lin' ? m(v, 'gd') * 100 / v.ll : getN(v);
      var kmPerCm = N / 1e5, res = [['Representative Fraction', '1 : ' + f(N, 4), ''], ['1 cm on map equals', kmPerCm, 'km'], ['1 cm on map equals', kmPerCm * 1000, 'm'], ['1 inch on map equals', N * 2.54 / 160934.4, 'mi'], ['1 km on ground equals (map)', 1e5 / N, 'cm'], ['1 mile on ground equals (map)', 160934.4 / N / 2.54, 'in']];
      var best = 0, p, mu;
      for (p = -3; p <= 6; p++) [1, 2, 5].forEach(function (k) { var d = k * Math.pow(10, p); if (d / kmPerCm <= 8 && d > best) best = d; });
      var svg = '';
      if (best > 0) {
        var px = best / kmPerCm * 40, lbl = function (x) { return best < 1 ? f(x * 1000, 2) + ' m' : f(x, 2) + ' km'; };
        svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + (px + 80) + ' 70" width="' + (px + 80) + '" height="70" font-family="Arial"><rect width="100%" height="100%" fill="#fff"/>' +
          '<rect x="40" y="26" width="' + px / 2 + '" height="10" fill="#000"/><rect x="' + (40 + px / 2) + '" y="26" width="' + px / 2 + '" height="10" fill="#fff" stroke="#000"/>' +
          [0, 0.5, 1].map(function (t) { return '<text x="' + (40 + px * t) + '" y="52" font-size="11" text-anchor="middle">' + (t === 0 ? '0' : lbl(best * t)) + '</text>'; }).join('') +
          '<text x="' + (40 + px / 2) + '" y="16" font-size="11" text-anchor="middle">Scale 1 : ' + f(N, 0) + '</text></svg>';
      }
      return { res: res, svg: svg, steps: [v.sm === 'lin' ? 'N = ' + f(m(v, 'gd') * 100) + ' cm ÷ ' + f(v.ll) + ' cm = ' + f(N, 4) : 'N = ' + f(N, 4), 'RF = 1 : ' + f(N, 4), '1 cm = N cm = ' + f(kmPerCm, 6) + ' km'], note: 'Smaller N means a larger-scale map (more detail, smaller area).' };
    } });

  GC.reg({ id: 'map_area', cat: 'map', cats: ['map', 'c12map'], icon: 'map', title: 'Map Area Calculator',
    aliases: ['Area from Map', 'Real area from map area'], desc: 'Real area on the ground from an area measured on the map.',
    formula: 'Ground area = Map area × N²', vars: 'N = scale denominator (1 : N); areas are squared, so the scale factor is squared too', exact: true,
    fields: [num('ma', 'Area on map', { pos: true, u: [['cm2', 'cm²'], ['mm2', 'mm²']], ud: 'cm2' })].concat(scaleFields()),
    ex: { ma: 12, ma_u: 'cm2', sm: 'rf', N: 50000 },
    run: function (v) {
      var N = getN(v), cm2 = v.ma * (v.ma_u === 'mm2' ? 0.01 : 1), g = cm2 * N * N / 1e4;
      return { res: areaRows(g, 'Ground area'), steps: ['Map area = ' + f(cm2) + ' cm²', 'Ground area = ' + f(cm2) + ' × ' + f(N) + '² = ' + f(cm2 * N * N) + ' cm²', '1 m² = 10 000 cm² → ' + f(g) + ' m²'] };
    } });

  GC.reg({ id: 'contour_interval', cat: 'map', cats: ['map', 'c12map'], icon: 'mountain', title: 'Contour Interval Calculator',
    aliases: ['Contour Interval', 'Contour values'], desc: 'Contour interval from the elevation range and number of contour lines, or the list of contour values for a chosen interval.',
    formula: 'CI = (H max − H min) ÷ (n − 1)      n = (H max − H min) ÷ CI + 1', vars: 'H = elevation (m), n = number of contour lines (including the highest and lowest), CI = contour interval (m)', exact: true,
    fields: [sel('mode', 'Find', [['ci', 'Contour interval from number of lines'], ['n', 'Contour lines from interval']], 'ci'), num('hmax', 'Highest elevation (m)', { neg: true }), num('hmin', 'Lowest elevation (m)', { neg: true }),
      num('n', 'Number of contour lines', { int: true, min: 2, showIf: { k: 'mode', v: 'ci' } }), num('ci', 'Contour interval (m)', { pos: true, showIf: { k: 'mode', v: 'n' } })],
    ex: { mode: 'ci', hmax: 500, hmin: 100, n: 9 },
    run: function (v) {
      if (v.hmax <= v.hmin) throw fail('Highest elevation must be greater than lowest elevation');
      var rng = v.hmax - v.hmin, ci, n, st = ['Relief = ' + f(v.hmax) + ' − ' + f(v.hmin) + ' = ' + f(rng) + ' m'];
      if (v.mode === 'ci') { n = v.n; ci = rng / (n - 1); st.push('CI = ' + f(rng) + ' ÷ (' + n + ' − 1) = ' + f(ci) + ' m'); }
      else { ci = v.ci; n = rng / ci + 1; st.push('n = ' + f(rng) + ' ÷ ' + f(ci) + ' + 1 = ' + f(n)); }
      var vals = []; for (var i = 0; i < Math.min(Math.floor(n + 1e-9), 40); i++) vals.push(+(v.hmin + i * ci).toFixed(6));
      return { res: [['Contour interval', ci, 'm'], ['Number of contour lines', n, ''], ['Contour values (m)', vals.join(', '), '']], steps: st, warn: (Math.abs(n - Math.round(n)) > 1e-9 ? 'The interval does not divide the elevation range evenly; the highest contour will not coincide with the highest point.' : '') };
    } });

  GC.reg({ id: 'map_resolution', cat: 'map', icon: 'grid', title: 'Map Resolution Calculator',
    aliases: ['Pixel size on ground', 'Ground resolution', 'Raster resolution from map'], desc: 'Ground size of one pixel: from a printed/screen map scale and DPI, or from a ground extent and number of pixels.',
    formula: 'Pixel size = N × 25.4 mm ÷ DPI      or      Pixel size = Ground width ÷ Pixels', vars: 'N = scale denominator, DPI = dots per inch (25.4 mm per inch), Pixels = pixel count across the extent', exact: true,
    fields: [sel('mode', 'Method', [['dpi', 'From scale and DPI'], ['ext', 'From ground extent and pixel count']], 'dpi'),
      num('N', 'Scale denominator N (1 : N)', { pos: true, showIf: { k: 'mode', v: 'dpi' } }), num('dpi', 'Resolution (DPI)', { pos: true, showIf: { k: 'mode', v: 'dpi' }, ph: 'e.g. 300' }),
      num('w', 'Ground width', { pos: true, u: [['km', 'km'], ['m', 'm'], ['mi', 'mi']], ud: 'km', showIf: { k: 'mode', v: 'ext' } }), num('px', 'Pixels across the width', { pos: true, int: true, showIf: { k: 'mode', v: 'ext' } })],
    ex: { mode: 'dpi', N: 50000, dpi: 300 },
    run: function (v) {
      var size, st;
      if (v.mode === 'dpi') { size = v.N * 25.4 / v.dpi / 1000; st = ['Pixel size = ' + f(v.N) + ' × 25.4 mm ÷ ' + f(v.dpi) + ' = ' + f(v.N * 25.4 / v.dpi) + ' mm', '= ' + f(size, 4) + ' m']; }
      else { size = m(v, 'w') / v.px; st = ['Pixel size = ' + f(m(v, 'w')) + ' m ÷ ' + f(v.px) + ' = ' + f(size, 4) + ' m']; }
      return { res: [['Pixel size on the ground', size, 'm'], ['Pixel size on the ground', size * 100, 'cm'], ['Pixels per kilometre', 1000 / size, ''], ['Area of one pixel', size * size, 'm²']], steps: st };
    } });

  /* ======================= E. AREA & LAND ======================= */
  var ALEN = [['m', 'm'], ['km', 'km'], ['ft', 'ft'], ['yd', 'yd'], ['mi', 'mi'], ['cm', 'cm']];
  GC.reg({ id: 'rect_area', cat: 'area', icon: 'square', title: 'Rectangle Area', aliases: ['Area of rectangle'], desc: 'Area, perimeter and diagonal of a rectangle.',
    formula: 'A = l × w      P = 2(l + w)      d = √(l² + w²)', vars: 'l = length, w = width; area in square units', exact: true,
    fields: [num('l', 'Length', { pos: true, u: ALEN, ud: 'm' }), num('w', 'Width', { pos: true, u: ALEN, ud: 'm' })], ex: { l: 120, l_u: 'm', w: 80, w_u: 'm' },
    run: function (v) {
      var l = m(v, 'l'), w = m(v, 'w');
      return { res: areaRows(l * w).concat([['Perimeter', 2 * (l + w), 'm'], ['Diagonal', Math.hypot(l, w), 'm']]), steps: ['l = ' + f(l) + ' m, w = ' + f(w) + ' m', 'A = l × w = ' + f(l * w) + ' m²', 'P = 2 × (' + f(l) + ' + ' + f(w) + ') = ' + f(2 * (l + w)) + ' m'] };
    } });
  GC.reg({ id: 'square_area', cat: 'area', icon: 'square', title: 'Square Area', aliases: ['Area of square'], desc: 'Area, perimeter and diagonal of a square.',
    formula: 'A = s²      P = 4s      d = s√2', vars: 's = side length', exact: true,
    fields: [num('s', 'Side', { pos: true, u: ALEN, ud: 'm' })], ex: { s: 50, s_u: 'm' },
    run: function (v) { var s = m(v, 's'); return { res: areaRows(s * s).concat([['Perimeter', 4 * s, 'm'], ['Diagonal', s * Math.SQRT2, 'm']]), steps: ['s = ' + f(s) + ' m', 'A = s² = ' + f(s * s) + ' m²'] }; } });
  GC.reg({ id: 'triangle_area', cat: 'area', icon: 'triangle', title: 'Triangle Area', aliases: ['Area of triangle', 'Heron formula'], desc: 'Area of a triangle from base and height, three sides (Heron) or two sides and the included angle.',
    formula: 'A = ½ b h      A = √(s(s−a)(s−b)(s−c))  with s = (a+b+c)/2      A = ½ a b sin C', vars: 'b = base, h = height, a, b, c = sides, C = included angle', exact: true,
    fields: [sel('mode', 'Known values', [['bh', 'Base and height'], ['sss', 'Three sides (Heron)'], ['sas', 'Two sides and included angle']], 'bh'),
      num('b', 'Base', { pos: true, showIf: { k: 'mode', v: 'bh' }, u: ALEN, ud: 'm' }), num('h', 'Height', { pos: true, showIf: { k: 'mode', v: 'bh' }, u: ALEN, ud: 'm' }),
      num('a', 'Side a', { pos: true, showIf: { k: 'mode', v: ['sss', 'sas'] }, u: ALEN, ud: 'm' }), num('b2', 'Side b', { pos: true, showIf: { k: 'mode', v: ['sss', 'sas'] }, u: ALEN, ud: 'm' }),
      num('c', 'Side c', { pos: true, showIf: { k: 'mode', v: 'sss' }, u: ALEN, ud: 'm' }), num('ang', 'Included angle (degrees)', { gt: 0, max: 180, showIf: { k: 'mode', v: 'sas' } })],
    ex: { mode: 'sss', a: 30, a_u: 'm', b2: 40, b2_u: 'm', c: 50, c_u: 'm' },
    run: function (v) {
      var A, st;
      if (v.mode === 'bh') { var b = m(v, 'b'), h = m(v, 'h'); A = 0.5 * b * h; st = ['A = ½ × ' + f(b) + ' × ' + f(h) + ' = ' + f(A) + ' m²']; }
      else if (v.mode === 'sss') {
        var a = m(v, 'a'), bb = m(v, 'b2'), c = m(v, 'c');
        if (a + bb <= c || a + c <= bb || bb + c <= a) throw fail('These sides cannot form a triangle (the sum of two sides must exceed the third)');
        var s = (a + bb + c) / 2; A = Math.sqrt(s * (s - a) * (s - bb) * (s - c)); st = ['s = (' + f(a) + ' + ' + f(bb) + ' + ' + f(c) + ') ÷ 2 = ' + f(s), 'A = √(' + f(s) + ' × ' + f(s - a) + ' × ' + f(s - bb) + ' × ' + f(s - c) + ') = ' + f(A) + ' m²'];
      } else { var a2 = m(v, 'a'), b3 = m(v, 'b2'); A = 0.5 * a2 * b3 * Math.sin(rad(v.ang)); st = ['A = ½ × ' + f(a2) + ' × ' + f(b3) + ' × sin(' + f(v.ang) + '°) = ' + f(A) + ' m²']; }
      return { res: areaRows(A), steps: st };
    } });
  GC.reg({ id: 'circle_area', cat: 'area', icon: 'circle', title: 'Circle Area', aliases: ['Area of circle', 'Circumference'], desc: 'Area and circumference of a circle from radius or diameter.',
    formula: 'A = πr²      C = 2πr = πd', vars: 'r = radius, d = diameter', exact: true,
    fields: [sel('mode', 'Known', [['r', 'Radius'], ['d', 'Diameter']], 'r'), num('x', 'Value', { pos: true, u: ALEN, ud: 'm' })], ex: { mode: 'r', x: 100, x_u: 'm' },
    run: function (v) { var x = m(v, 'x'), r = v.mode === 'r' ? x : x / 2; return { res: areaRows(Math.PI * r * r).concat([['Circumference', 2 * Math.PI * r, 'm'], ['Radius', r, 'm']]), steps: ['r = ' + f(r) + ' m', 'A = π × ' + f(r) + '² = ' + f(Math.PI * r * r) + ' m²', 'C = 2π × ' + f(r) + ' = ' + f(2 * Math.PI * r) + ' m'] }; } });

  function segInt(p, q, r, s) {
    function o(a, b, c) { return (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); }
    var d1 = o(p, q, r), d2 = o(p, q, s), d3 = o(r, s, p), d4 = o(r, s, q);
    return d1 * d2 < 0 && d3 * d4 < 0;
  }
  GC.reg({ id: 'polygon_area', cat: 'area', icon: 'polygon', title: 'Polygon Area', aliases: ['Area from coordinates', 'Shoelace formula', 'Surveyor’s formula'], desc: 'Area, perimeter and centroid of a flat polygon from the x, y coordinates of its corners (shoelace formula).',
    formula: 'A = ½ |Σ (xᵢ·yᵢ₊₁ − xᵢ₊₁·yᵢ)|', vars: 'xᵢ, yᵢ = corner coordinates in order around the polygon (planar, same unit)', exact: true,
    approx: 'Exact for a flat (planar) polygon. Do not use raw latitude/longitude – use GIS Area from Lat/Lon for that.',
    fields: [area('pts', 'Corner coordinates (one "x, y" pair per line)', { ph: '0, 0\n100, 0\n100, 60\n0, 60' }), sel('unit', 'Coordinate unit', [['m', 'm'], ['km', 'km'], ['ft', 'ft'], ['yd', 'yd'], ['mi', 'mi']], 'm')],
    ex: { pts: '0, 0\n100, 0\n100, 60\n0, 60', unit: 'm' },
    run: function (v) {
      var rows = S.parseRows(v.pts, false); if (rows.length < 3) throw fail('A polygon needs at least 3 corners');
      var p = rows.map(function (r) { if (r.nums.length !== 2) throw fail('Each line must contain exactly two numbers: x, y'); return r.nums; });
      if (p.length > 3 && p[0][0] === p[p.length - 1][0] && p[0][1] === p[p.length - 1][1]) p.pop();
      var k = C.toBase('length', v.unit, 1), n = p.length, s2 = 0, per = 0, cx = 0, cy = 0, i, j, st = [];
      for (i = 0; i < n; i++) { j = (i + 1) % n; var cr = p[i][0] * p[j][1] - p[j][0] * p[i][1]; s2 += cr; cx += (p[i][0] + p[j][0]) * cr; cy += (p[i][1] + p[j][1]) * cr; per += Math.hypot(p[j][0] - p[i][0], p[j][1] - p[i][1]); if (i < 6) st.push('(' + f(p[i][0]) + ' × ' + f(p[j][1]) + ') − (' + f(p[j][0]) + ' × ' + f(p[i][1]) + ') = ' + f(cr)); }
      if (n > 6) st.push('… (' + (n - 6) + ' more terms)');
      var A = Math.abs(s2) / 2;
      var cross = false; for (i = 0; i < n && !cross; i++) for (j = i + 2; j < n; j++) { if (i === 0 && j === n - 1) continue; if (segInt(p[i], p[(i + 1) % n], p[j], p[(j + 1) % n])) { cross = true; break; } }
      if (A === 0) throw fail(cross ? 'The polygon edges cross each other, so its area cannot be found. Enter the corners in order around the boundary.' : 'The polygon has zero area (points are in a line or identical)');
      st.push('A = ½ × |' + f(s2) + '| = ' + f(A) + ' ' + v.unit + '²');
      return { res: areaRows(A * k * k).concat([['Perimeter', per * k, 'm'], ['Centroid x', cx / (3 * s2), v.unit], ['Centroid y', cy / (3 * s2), v.unit], ['Number of corners', n, '']]), steps: st, warn: cross ? 'The polygon edges cross each other (self-intersecting). The shoelace result is not the true area.' : '' };
    } });

  GC.reg({ id: 'irregular_land', cat: 'area', icon: 'polygon', title: 'Irregular Land Area', aliases: ['Offset method', 'Trapezoidal rule', 'Simpson rule', 'Survey area'], desc: 'Area of an irregular plot from equally spaced offsets measured from a straight baseline (trapezoidal rule and Simpson’s rule).',
    formula: 'Trapezoidal: A = d × (y₀/2 + y₁ + … + yₙ₋₁ + yₙ/2)\nSimpson: A = (d/3) × [y₀ + 4(y₁+y₃+…) + 2(y₂+y₄+…) + yₙ]', vars: 'd = spacing between offsets, y = offset (perpendicular distance from baseline) at each station, n = number of intervals', exact: false,
    approx: 'Approximate: the boundary between offsets is treated as straight lines (trapezoid) or parabolas (Simpson, needs an even number of intervals).',
    fields: [num('d', 'Interval between offsets', { pos: true, u: [['m', 'm'], ['ft', 'ft']], ud: 'm' }), area('y', 'Offsets (same unit, separated by commas or spaces)', { ph: '0, 12, 18, 20, 15, 8, 0' })], ex: { d: 10, d_u: 'm', y: '0, 12, 18, 20, 15, 8, 0' },
    run: function (v) {
      var y = S.parseList(v.y, 3), d = m(v, 'd'), n = y.length - 1, i, mid = 0; for (i = 1; i < n; i++) mid += y[i];
      var T = d * (y[0] / 2 + mid + y[n] / 2), res = [['Area (trapezoidal rule)', T, 'm²']].concat(areaRows(T, 'Area (trapezoidal rule)').slice(1, 0)), st = ['n = ' + n + ' intervals, d = ' + f(d) + ' m', 'Trapezoidal: A = ' + f(d) + ' × (' + f(y[0] / 2) + ' + ' + f(mid) + ' + ' + f(y[n] / 2) + ') = ' + f(T) + ' m²'];
      if (n % 2 === 0) { var od = 0, ev = 0; for (i = 1; i < n; i++) { if (i % 2) od += y[i]; else ev += y[i]; } var Sm = d / 3 * (y[0] + 4 * od + 2 * ev + y[n]); res.push(['Area (Simpson’s rule)', Sm, 'm²']); st.push('Simpson: A = (' + f(d) + '/3) × [' + f(y[0]) + ' + 4×' + f(od) + ' + 2×' + f(ev) + ' + ' + f(y[n]) + '] = ' + f(Sm) + ' m²'); }
      else st.push('Simpson’s rule needs an even number of intervals (here n = ' + n + ') – not applied.');
      res.push(['Area (trapezoidal)', T / 1e4, 'ha'], ['Area (trapezoidal)', T / 4046.8564224, 'acre']);
      return { res: res, steps: st };
    } });

  function convFactory() {
    return GC.calcMap.unit_conv;
  }
  GC.reg({ id: 'land_converter', cat: 'area', icon: 'swap', title: 'Land Unit Converter', aliases: ['Area unit converter', 'Acre to hectare', 'Square kilometre to square mile'], desc: 'Convert land area between m², km², ft², yd², acre, hectare and mi².',
    formula: 'Value (target) = Value × (factor of source ÷ factor of target)      1 ha = 10 000 m², 1 acre = 4046.8564 m², 1 mi² = 2 589 988.11 m²', vars: 'Factors are relative to the square metre', exact: true,
    fields: [num('x', 'Area value', { nonneg: true }), sel('from', 'From', C.opts('area'), 'ha')], ex: { x: 5, from: 'ha' },
    run: function (v) {
      var m2 = C.toBase('area', v.from, v.x);
      return { res: LANDU.map(function (u) { return ['Area', C.fromBase('area', u, m2), C.label('area', u)]; }), steps: [f(v.x) + ' ' + C.label('area', v.from) + ' × ' + f(C.toBase('area', v.from, 1), 8) + ' = ' + f(m2) + ' m²', 'Divide by the factor of each target unit to get the values above'] };
    } });
  GC.reg({ id: 'field_area', cat: 'area', icon: 'square', title: 'Field Area Calculator', aliases: ['Agricultural field area', 'Trapezium field', 'Diagonal offset method'], desc: 'Area of a field shaped like a trapezium, or of any four-sided field by the diagonal-and-offsets method.',
    formula: 'Trapezium: A = ½ (a + b) h\nDiagonal method: A = ½ d (h₁ + h₂)', vars: 'a, b = parallel sides, h = distance between them, d = diagonal, h₁/h₂ = perpendicular offsets from the diagonal', exact: true,
    fields: [sel('mode', 'Field shape', [['trap', 'Trapezium (two parallel sides)'], ['diag', 'Four-sided (diagonal and offsets)']], 'trap'),
      num('a', 'Parallel side a', { pos: true, u: ALEN, ud: 'm', showIf: { k: 'mode', v: 'trap' } }), num('b', 'Parallel side b', { pos: true, u: ALEN, ud: 'm', showIf: { k: 'mode', v: 'trap' } }), num('h', 'Distance between parallel sides', { pos: true, u: ALEN, ud: 'm', showIf: { k: 'mode', v: 'trap' } }),
      num('dg', 'Diagonal d', { pos: true, u: ALEN, ud: 'm', showIf: { k: 'mode', v: 'diag' } }), num('h1', 'Offset h₁', { nonneg: true, u: ALEN, ud: 'm', showIf: { k: 'mode', v: 'diag' } }), num('h2', 'Offset h₂', { nonneg: true, u: ALEN, ud: 'm', showIf: { k: 'mode', v: 'diag' } })],
    ex: { mode: 'trap', a: 80, a_u: 'm', b: 120, b_u: 'm', h: 50, h_u: 'm' },
    run: function (v) {
      var A, st;
      if (v.mode === 'trap') { var a = m(v, 'a'), b = m(v, 'b'), h = m(v, 'h'); A = 0.5 * (a + b) * h; st = ['A = ½ × (' + f(a) + ' + ' + f(b) + ') × ' + f(h) + ' = ' + f(A) + ' m²']; }
      else { var d = m(v, 'dg'), h1 = m(v, 'h1'), h2 = m(v, 'h2'); A = 0.5 * d * (h1 + h2); st = ['A = ½ × ' + f(d) + ' × (' + f(h1) + ' + ' + f(h2) + ') = ' + f(A) + ' m²']; }
      if (A <= 0) throw fail('Area must be greater than zero');
      return { res: areaRows(A), steps: st };
    } });
})(typeof window !== 'undefined' ? window : globalThis);
