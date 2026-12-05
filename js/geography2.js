/* GeoCalc – categories F–J (Population, Time, Climate, Physical, Unit Converter) */
(function (root) {
  'use strict';
  var GC = root.GC = root.GC || {};
  var H = GC.H, C = GC.Conv, S = GC.Stats, reg = GC.reg;
  var fail = H.fail, num = H.num, sel = H.sel, txt = H.txt, area = H.area, dt = H.dt, date = H.date, f = H.f, rad = H.rad, deg = H.deg, U = H.U, m = H.m, LAT = H.LAT, LON = H.LON;

  /* ======================= F. POPULATION ======================= */
  var AU = [['km2', 'km²'], ['mi2', 'mi²'], ['ha', 'ha'], ['m2', 'm²']];
  reg({ id: 'pop_density', cats: ['pop', 'c12pop'], icon: 'users', title: 'Population Density Calculator',
    aliases: ['Arithmetic density', 'Physiological density', 'Agricultural density', 'Density of population'], desc: 'People per unit area. Optionally also physiological density (per net cultivated area) and agricultural density (agricultural population per cultivated area).',
    formula: 'Density = Population ÷ Area\nPhysiological density = Total population ÷ Net cultivated area\nAgricultural density = Agricultural population ÷ Net cultivated area',
    vars: 'Population = number of persons; Area in km², mi², ha or m²; result in persons per km²', exact: true,
    fields: [num('p', 'Population', { pos: true }), num('a', 'Area', { pos: true, u: AU, ud: 'km2' }), num('ca', 'Net cultivated area (optional)', { pos: true, opt: true, u: AU, ud: 'km2' }), num('ap', 'Agricultural population (optional)', { nonneg: true, opt: true })],
    ex: { p: 1210000000, a: 3287263, a_u: 'km2' },
    run: function (v) {
      var km2 = C.toBase('area', v.a_u, v.a) / 1e6, d = v.p / km2, res = [['Population density', d, 'persons/km²'], ['Population density', d * 2.589988110336, 'persons/mi²']], st = ['Area = ' + f(km2) + ' km²', 'Density = ' + f(v.p) + ' ÷ ' + f(km2) + ' = ' + f(d) + ' persons per km²'];
      if (v.ca != null) {
        var ck = C.toBase('area', v.ca_u, v.ca) / 1e6; if (ck > km2 * (1 + 1e-9)) throw fail('Cultivated area cannot exceed total area');
        res.push(['Physiological density', v.p / ck, 'persons/km² of cultivated land']); st.push('Physiological density = ' + f(v.p) + ' ÷ ' + f(ck) + ' = ' + f(v.p / ck));
        if (v.ap != null) { if (v.ap > v.p) throw fail('Agricultural population cannot exceed total population'); res.push(['Agricultural density', v.ap / ck, 'persons/km² of cultivated land']); st.push('Agricultural density = ' + f(v.ap) + ' ÷ ' + f(ck) + ' = ' + f(v.ap / ck)); }
      }
      return { res: res, steps: st };
    } });

  reg({ id: 'pop_growth', cat: 'pop', icon: 'trend', title: 'Population Growth Calculator', aliases: ['Future population', 'Population projection'], desc: 'Projected population after a number of years for a constant yearly growth rate.',
    formula: 'Compound: P = P₀ (1 + r/100)ᵗ     Linear: P = P₀ (1 + r·t/100)     Continuous: P = P₀ · e^(r·t/100)', vars: 'P₀ = initial population, r = annual growth rate (%), t = years, P = final population', exact: false,
    approx: 'A projection, not a forecast: real growth rates change over time.',
    fields: [num('p0', 'Initial population', { pos: true }), num('r', 'Annual growth rate (%)', { neg: true, min: -100 }), num('t', 'Number of years', { nonneg: true }), sel('model', 'Growth model', [['c', 'Compound (geometric)'], ['l', 'Linear (arithmetic)'], ['e', 'Continuous (exponential)']], 'c')],
    ex: { p0: 50000, r: 2, t: 10, model: 'c' },
    run: function (v) {
      var g = v.model === 'c' ? v.p0 * Math.pow(1 + v.r / 100, v.t) : v.model === 'l' ? v.p0 * (1 + v.r * v.t / 100) : v.p0 * Math.exp(v.r * v.t / 100);
      if (g < 0) throw fail('Result is negative – check the growth rate and years');
      return { res: [['Final population', g, 'persons'], ['Population change', g - v.p0, 'persons'], ['Total change', (g / v.p0 - 1) * 100, '%']], steps: [v.model === 'c' ? 'P = ' + f(v.p0) + ' × (1 + ' + f(v.r) + '/100)^' + f(v.t) : v.model === 'l' ? 'P = ' + f(v.p0) + ' × (1 + ' + f(v.r) + ' × ' + f(v.t) + '/100)' : 'P = ' + f(v.p0) + ' × e^(' + f(v.r) + ' × ' + f(v.t) + '/100)', 'P = ' + f(g)] };
    } });

  reg({ id: 'growth_rate', cats: ['pop', 'c12pop'], icon: 'trend', title: 'Population Growth Rate',
    aliases: ['Decadal Growth Rate', 'Annual Growth Rate', 'Percentage growth', 'Growth of population', 'Absolute growth'], desc: 'Absolute change, percentage (decadal) growth, average yearly change and compound annual growth rate between two census counts.',
    formula: 'Absolute growth = P₂ − P₁\nGrowth rate (%) = (P₂ − P₁) ÷ P₁ × 100\nAnnual (arithmetic) = growth % ÷ years\nCompound annual = [(P₂ ÷ P₁)^(1/t) − 1] × 100', vars: 'P₁ = earlier population, P₂ = later population, t = years between counts (10 for a decadal rate)', exact: true,
    fields: [num('p1', 'Earlier population (P₁)', { pos: true }), num('p2', 'Later population (P₂)', { nonneg: true }), num('t', 'Years between the two counts', { pos: true, def: '10' })],
    ex: { p1: 846421039, p2: 1028737436, t: 10 },
    run: function (v) {
      var ab = v.p2 - v.p1, pc = ab / v.p1 * 100, cg = v.p2 === 0 ? -100 : (Math.pow(v.p2 / v.p1, 1 / v.t) - 1) * 100;
      return { res: [['Absolute change', ab, 'persons'], ['Growth rate over the period', pc, '%'], ['Average annual growth (arithmetic)', pc / v.t, '% per year'], ['Compound annual growth rate', cg, '% per year'], ['Average annual change', ab / v.t, 'persons per year']],
        steps: ['Change = ' + f(v.p2) + ' − ' + f(v.p1) + ' = ' + f(ab), 'Growth % = ' + f(ab) + ' ÷ ' + f(v.p1) + ' × 100 = ' + f(pc) + '%', 'Annual (arithmetic) = ' + f(pc) + ' ÷ ' + f(v.t) + ' = ' + f(pc / v.t) + '% per year', 'Compound: (' + f(v.p2) + ' ÷ ' + f(v.p1) + ')^(1/' + f(v.t) + ') − 1 = ' + f(cg, 6) + '%'], note: 'A negative value means the population declined.' };
    } });

  reg({ id: 'urban_rural', cats: ['pop', 'c12pop'], icon: 'users', title: 'Urban & Rural Population Percentage', aliases: ['Urban Population Percentage', 'Rural Population Percentage', 'Urbanisation level'], desc: 'Share of urban and rural population in the total.',
    formula: 'Urban % = Urban population ÷ Total population × 100\nRural % = 100 − Urban %', vars: 'Urban population ≤ total population', exact: true,
    fields: [num('tot', 'Total population', { pos: true }), num('urb', 'Urban population', { nonneg: true })], ex: { tot: 1210854977, urb: 377106125 },
    run: function (v) {
      if (v.urb > v.tot) throw fail('Urban population cannot exceed total population');
      var u = v.urb / v.tot * 100;
      return { res: [['Urban population', u, '%'], ['Rural population', 100 - u, '%'], ['Rural population count', v.tot - v.urb, 'persons']], steps: ['Urban % = ' + f(v.urb) + ' ÷ ' + f(v.tot) + ' × 100 = ' + f(u) + '%', 'Rural % = 100 − ' + f(u) + ' = ' + f(100 - u) + '%'] };
    } });

  function rateCalc(id, title, label, nLabel, aliases, desc, formula, ex) {
    reg({ id: id, cats: ['pop', 'c12pop'], icon: 'users', title: title, aliases: aliases, desc: desc, formula: formula, vars: nLabel + ' during one year; Mid-year population; result is per 1000 persons', exact: true,
      fields: [num('n', nLabel, { nonneg: true }), num('p', 'Mid-year population', { pos: true })], ex: ex,
      run: function (v) { var r = v.n / v.p * 1000; return { res: [[label, r, 'per 1000'], [label, r / 10, '%']], steps: [label + ' = ' + f(v.n) + ' ÷ ' + f(v.p) + ' × 1000 = ' + f(r) + ' per thousand'] }; } });
  }
  rateCalc('birth_rate', 'Birth Rate Calculator', 'Crude birth rate', 'Number of live births', ['Crude Birth Rate', 'CBR'], 'Crude birth rate – live births per 1000 people in a year.', 'CBR = (Live births ÷ Mid-year population) × 1000', { n: 24000, p: 1000000 });
  rateCalc('death_rate', 'Death Rate Calculator', 'Crude death rate', 'Number of deaths', ['Crude Death Rate', 'CDR', 'Mortality rate'], 'Crude death rate – deaths per 1000 people in a year.', 'CDR = (Deaths ÷ Mid-year population) × 1000', { n: 8000, p: 1000000 });

  reg({ id: 'natural_growth', cats: ['pop', 'c12pop'], icon: 'trend', title: 'Natural Growth Rate', aliases: ['Natural increase', 'Rate of natural increase'], desc: 'Natural increase of population = births minus deaths, as a rate.',
    formula: 'Natural growth rate (per 1000) = CBR − CDR      Natural growth (%) = (CBR − CDR) ÷ 10', vars: 'CBR = crude birth rate, CDR = crude death rate (per 1000 persons)', exact: true,
    fields: [sel('mode', 'Input', [['rates', 'Birth rate and death rate'], ['counts', 'Births, deaths and population']], 'rates'),
      num('cbr', 'Crude birth rate (per 1000)', { nonneg: true, showIf: { k: 'mode', v: 'rates' } }), num('cdr', 'Crude death rate (per 1000)', { nonneg: true, showIf: { k: 'mode', v: 'rates' } }),
      num('b', 'Births in the year', { nonneg: true, showIf: { k: 'mode', v: 'counts' } }), num('d', 'Deaths in the year', { nonneg: true, showIf: { k: 'mode', v: 'counts' } }), num('p', 'Mid-year population', { pos: true, showIf: { k: 'mode', v: 'counts' } })],
    ex: { mode: 'rates', cbr: 24, cdr: 8 },
    run: function (v) {
      var cb = v.mode === 'rates' ? v.cbr : v.b / v.p * 1000, cd = v.mode === 'rates' ? v.cdr : v.d / v.p * 1000, g = cb - cd;
      return { res: [['Crude birth rate', cb, 'per 1000'], ['Crude death rate', cd, 'per 1000'], ['Natural growth rate', g, 'per 1000'], ['Natural growth rate', g / 10, '%']], steps: ['CBR = ' + f(cb) + ', CDR = ' + f(cd), 'Natural growth = ' + f(cb) + ' − ' + f(cd) + ' = ' + f(g) + ' per 1000 = ' + f(g / 10) + '%'] };
    } });

  reg({ id: 'doubling_time', cat: 'pop', icon: 'trend', title: 'Doubling Time Calculator', aliases: ['Rule of 70', 'Time to double population'], desc: 'Years needed for a population to double at a constant growth rate.',
    formula: 'Exact: t = ln 2 ÷ ln(1 + r/100)      Rule of 70: t ≈ 70 ÷ r', vars: 'r = annual growth rate (%), t = years', exact: false, approx: 'The rule of 70 is an approximation; the exact compound value is also shown.',
    fields: [num('r', 'Annual growth rate (%)', { gt: 0 })], ex: { r: 2 },
    run: function (v) { var t = Math.log(2) / Math.log(1 + v.r / 100); return { res: [['Doubling time (exact, compound)', t, 'years'], ['Doubling time (rule of 70)', 70 / v.r, 'years']], steps: ['t = ln 2 ÷ ln(1 + ' + f(v.r) + '/100) = 0.693147 ÷ ' + f(Math.log(1 + v.r / 100), 6) + ' = ' + f(t) + ' years', 'Rule of 70: 70 ÷ ' + f(v.r) + ' = ' + f(70 / v.r) + ' years'] }; } });

  reg({ id: 'migration', cats: ['pop', 'c12pop'], icon: 'users', title: 'Net Migration Rate', aliases: ['Migration Rate', 'Migration Rate Calculator', 'In-migration rate', 'Out-migration rate'], desc: 'Net migration and migration rates per 1000 of the population.',
    formula: 'Net migration = Immigrants − Emigrants\nNet migration rate = (Immigrants − Emigrants) ÷ Population × 1000', vars: 'Immigrants = people moving in, Emigrants = people moving out during a year', exact: true,
    fields: [num('im', 'Number of immigrants (in-migrants)', { nonneg: true }), num('em', 'Number of emigrants (out-migrants)', { nonneg: true }), num('p', 'Mid-year population', { pos: true })], ex: { im: 15000, em: 9000, p: 2000000 },
    run: function (v) { var n = v.im - v.em; return { res: [['Net migration', n, 'persons'], ['Net migration rate', n / v.p * 1000, 'per 1000'], ['In-migration rate', v.im / v.p * 1000, 'per 1000'], ['Out-migration rate', v.em / v.p * 1000, 'per 1000']], steps: ['Net = ' + f(v.im) + ' − ' + f(v.em) + ' = ' + f(n), 'Rate = ' + f(n) + ' ÷ ' + f(v.p) + ' × 1000 = ' + f(n / v.p * 1000) + ' per 1000'], note: n >= 0 ? 'Positive: the area gains population by migration.' : 'Negative: the area loses population by migration.' }; } });

  reg({ id: 'pop_dist', cat: 'pop', icon: 'chart', title: 'Population Distribution Calculator', aliases: ['Population share', 'Regional share of population'], desc: 'Share of each region in the total population, with density if the area is given.',
    formula: 'Share (%) = Region population ÷ Total population × 100      Density = Population ÷ Area', vars: 'One line per region: name, population[, area in km²]', exact: true,
    fields: [area('d', 'Regions (name, population, optional area km²)', { ph: 'North, 450000, 3000\nSouth, 300000, 5000\nEast, 250000' })], ex: { d: 'North, 450000, 3000\nSouth, 300000, 5000\nEast, 250000, 2000' },
    run: function (v) {
      var rows = S.parseRows(v.d, true); if (rows.length < 2) throw fail('Enter at least 2 regions');
      var tot = 0, hasA = true; rows.forEach(function (r) { if (r.nums.length < 1) throw fail('Each line needs: name, population'); if (r.nums[0] < 0) throw fail('Population cannot be negative'); tot += r.nums[0]; if (r.nums.length < 2 || r.nums[1] <= 0) hasA = false; });
      if (tot === 0) throw fail('Total population is zero');
      var tb = rows.map(function (r) { var row = [r.label, r.nums[0], r.nums[0] / tot * 100]; if (hasA) row.push(r.nums[0] / r.nums[1]); return row; });
      return { res: [['Total population', tot, 'persons'], ['Number of regions', rows.length, '']], table: { head: ['Region', 'Population', 'Share (%)'].concat(hasA ? ['Density (per km²)'] : []), rows: tb },
        svg: GC.Charts.pie({ title: 'Population share', labels: rows.map(function (r) { return r.label; }), values: rows.map(function (r) { return r.nums[0]; }) }), steps: ['Total = ' + f(tot), 'Share = population ÷ ' + f(tot) + ' × 100 for each region'] };
    } });

  reg({ id: 'sex_ratio', cats: ['pop', 'c12pop'], icon: 'users', title: 'Sex Ratio Calculator', aliases: ['Sex Ratio', 'Females per 1000 males'], desc: 'Sex ratio as used in the Census of India: number of females per 1000 males.',
    formula: 'Sex ratio = (Number of females ÷ Number of males) × 1000', vars: 'Number of females and males in the same population', exact: true,
    fields: [num('f', 'Number of females', { nonneg: true }), num('m', 'Number of males', { pos: true })], ex: { f: 587584719, m: 623270258 },
    run: function (v) { var r = v.f / v.m * 1000, tot = v.f + v.m; return { res: [['Sex ratio', r, 'females per 1000 males'], ['Female share', v.f / tot * 100, '%'], ['Male share', v.m / tot * 100, '%']], steps: ['Sex ratio = ' + f(v.f) + ' ÷ ' + f(v.m) + ' × 1000 = ' + f(r)], note: r < 1000 ? 'Fewer females than males.' : 'Females equal or outnumber males.' }; } });

  reg({ id: 'literacy', cats: ['pop', 'c12pop'], icon: 'book', title: 'Literacy Rate Calculator', aliases: ['Literacy Rate', 'Effective literacy rate'], desc: 'Crude literacy rate and, if the 0–6 age population is given, the effective literacy rate (as used in the Census of India).',
    formula: 'Crude literacy rate = Literates ÷ Total population × 100\nEffective literacy rate = Literates ÷ (Total population − Population aged 0–6) × 100', vars: 'Literates, total population, population aged 0–6 years (optional)', exact: true,
    fields: [num('lit', 'Number of literate persons', { nonneg: true }), num('tot', 'Total population', { pos: true }), num('ch', 'Population aged 0–6 (optional)', { nonneg: true, opt: true })], ex: { lit: 778454120, tot: 1210854977, ch: 158789287 },
    run: function (v) {
      if (v.lit > v.tot) throw fail('Literates cannot exceed total population');
      var res = [['Crude literacy rate', v.lit / v.tot * 100, '%']], st = ['Crude = ' + f(v.lit) + ' ÷ ' + f(v.tot) + ' × 100 = ' + f(v.lit / v.tot * 100) + '%'];
      if (v.ch != null) { var base = v.tot - v.ch; if (base <= 0) throw fail('Population aged 0–6 must be less than the total population'); if (v.lit > base) throw fail('Literates cannot exceed the population aged 7 and above'); res.push(['Effective literacy rate', v.lit / base * 100, '%']); st.push('Effective = ' + f(v.lit) + ' ÷ (' + f(v.tot) + ' − ' + f(v.ch) + ') × 100 = ' + f(v.lit / base * 100) + '%'); }
      res.push(['Illiteracy rate (crude)', 100 - v.lit / v.tot * 100, '%']);
      return { res: res, steps: st };
    } });

  /* ======================= G. TIME ======================= */
  var ZONES = [['UTC', 'UTC'], ['Asia/Kolkata', 'India – Kolkata'], ['Asia/Dhaka', 'Bangladesh – Dhaka'], ['Asia/Kathmandu', 'Nepal – Kathmandu'], ['Asia/Karachi', 'Pakistan – Karachi'], ['Asia/Colombo', 'Sri Lanka – Colombo'], ['Asia/Dubai', 'UAE – Dubai'],
    ['Asia/Tehran', 'Iran – Tehran'], ['Asia/Kabul', 'Afghanistan – Kabul'], ['Asia/Bangkok', 'Thailand – Bangkok'], ['Asia/Singapore', 'Singapore'], ['Asia/Shanghai', 'China – Shanghai'], ['Asia/Tokyo', 'Japan – Tokyo'], ['Australia/Perth', 'Australia – Perth'], ['Australia/Sydney', 'Australia – Sydney'],
    ['Pacific/Auckland', 'New Zealand – Auckland'], ['Pacific/Kiritimati', 'Kiribati – Kiritimati'], ['Pacific/Honolulu', 'USA – Honolulu'], ['Pacific/Pago_Pago', 'American Samoa – Pago Pago'], ['America/Anchorage', 'USA – Anchorage'], ['America/Los_Angeles', 'USA – Los Angeles'], ['America/Denver', 'USA – Denver'],
    ['America/Chicago', 'USA – Chicago'], ['America/New_York', 'USA – New York'], ['America/Mexico_City', 'Mexico City'], ['America/Sao_Paulo', 'Brazil – São Paulo'], ['Atlantic/Reykjavik', 'Iceland – Reykjavik'], ['Europe/London', 'UK – London'], ['Europe/Paris', 'France – Paris'], ['Europe/Moscow', 'Russia – Moscow'],
    ['Africa/Lagos', 'Nigeria – Lagos'], ['Africa/Cairo', 'Egypt – Cairo'], ['Africa/Nairobi', 'Kenya – Nairobi'], ['Africa/Johannesburg', 'South Africa – Johannesburg']];
  function tzOffsetMin(ms, zone) {
    var dtf = new Intl.DateTimeFormat('en-US', { timeZone: zone, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' }), p = {};
    dtf.formatToParts(new Date(ms)).forEach(function (x) { p[x.type] = x.value; });
    var asUTC = Date.UTC(+p.year, +p.month - 1, +p.day, (+p.hour) % 24, +p.minute, +p.second);
    return Math.round((asUTC - Math.floor(ms / 1000) * 1000) / 60000);
  }
  function parseDT(s) {
    var mt = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(String(s || ''));
    if (!mt) throw fail('Enter a valid date and time');
    return { y: +mt[1], mo: +mt[2], d: +mt[3], h: +mt[4], mi: +mt[5] };
  }
  function wallToUTC(p, zone) {
    var guess = Date.UTC(p.y, p.mo - 1, p.d, p.h, p.mi, 0), off = tzOffsetMin(guess, zone), t = guess - off * 60000, off2 = tzOffsetMin(t, zone);
    if (off2 !== off) t = guess - off2 * 60000; return t;
  }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function offStr(min) { var s = min < 0 ? '−' : '+', a = Math.abs(min); return 'UTC' + s + pad(Math.floor(a / 60)) + ':' + pad(a % 60); }
  function inZone(ms, zone) {
    var off = tzOffsetMin(ms, zone), d = new Date(ms + off * 60000), days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    return { date: d.getUTCFullYear() + '-' + pad(d.getUTCMonth() + 1) + '-' + pad(d.getUTCDate()), time: pad(d.getUTCHours()) + ':' + pad(d.getUTCMinutes()), wd: days[d.getUTCDay()], off: off };
  }
  GC.tz = { tzOffsetMin: tzOffsetMin, wallToUTC: wallToUTC, inZone: inZone };
  var ZOPTS = ZONES;
  function nowLocalDT() { var d = new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + 'T' + pad(d.getHours()) + ':' + pad(d.getMinutes()); }
  GC.nowLocalDT = nowLocalDT;

  reg({ id: 'tz_convert', cat: 'time', icon: 'clock', title: 'Time Zone Converter', aliases: ['UTC to Local Time', 'Local Time to UTC', 'World clock converter', 'Time conversion between cities'], desc: 'Convert a date and time from one time zone to another (including UTC), with daylight-saving rules from your device’s time-zone database.',
    formula: 'UTC = Local time − UTC offset      Target local time = UTC + target offset', vars: 'UTC offset of each zone (hours:minutes), which may change with daylight saving time', exact: true, offline: true,
    fields: [dt('when', 'Date and time'), sel('from', 'From time zone', ZOPTS, 'UTC'), sel('to', 'To time zone', ZOPTS, 'Asia/Kolkata')], ex: { when: '2026-11-29T12:00', from: 'UTC', to: 'Asia/Kolkata' },
    run: function (v) {
      var p = parseDT(v.when), utc = wallToUTC(p, v.from), a = inZone(utc, v.from), b = inZone(utc, v.to), u = inZone(utc, 'UTC');
      return { res: [['Converted time', b.date + ' ' + b.time + ' (' + b.wd + ')', ''], ['Target UTC offset', offStr(b.off), ''], ['Source UTC offset', offStr(a.off), ''], ['Time difference', (b.off - a.off) / 60, 'h'], ['Same moment in UTC', u.date + ' ' + u.time, '']],
        steps: ['Source local time ' + a.date + ' ' + a.time + ' with offset ' + offStr(a.off), 'UTC = local − offset = ' + u.date + ' ' + u.time, 'Target = UTC + ' + offStr(b.off) + ' = ' + b.date + ' ' + b.time] };
    } });
  reg({ id: 'tz_diff', cat: 'time', icon: 'clock', title: 'Time Difference Between Cities', aliases: ['Time difference', 'Hours ahead or behind'], desc: 'How many hours one place is ahead of or behind another on a chosen date.',
    formula: 'Difference = UTC offset of B − UTC offset of A', vars: 'Offsets depend on the date (daylight saving time)', exact: true, offline: true,
    fields: [sel('a', 'City A', ZOPTS, 'Asia/Kolkata'), sel('b', 'City B', ZOPTS, 'America/New_York'), date('day', 'Date (optional – today if empty)', { opt: true })], ex: { a: 'Asia/Kolkata', b: 'America/New_York', day: '2026-11-29' },
    run: function (v) {
      var p = v.day ? { y: +v.day.slice(0, 4), mo: +v.day.slice(5, 7), d: +v.day.slice(8, 10), h: 12, mi: 0 } : (function () { var n = new Date(); return { y: n.getFullYear(), mo: n.getMonth() + 1, d: n.getDate(), h: 12, mi: 0 }; })();
      var t = Date.UTC(p.y, p.mo - 1, p.d, 12, 0), oa = tzOffsetMin(t, v.a), ob = tzOffsetMin(t, v.b), d = (ob - oa) / 60;
      return { res: [['City A offset', offStr(oa), ''], ['City B offset', offStr(ob), ''], ['City B minus City A', d, 'h'], ['Result', d === 0 ? 'Same time' : (d > 0 ? 'City B is ahead of City A' : 'City B is behind City A'), '']], steps: ['Offset A = ' + offStr(oa) + ', Offset B = ' + offStr(ob), 'B − A = ' + f(d, 2) + ' h'] };
    } });

  reg({ id: 'idl', cat: 'time', icon: 'clock', title: 'International Date Line Calculator', aliases: ['Date line crossing', '180 degree meridian'], desc: 'Local time and date at another longitude for the same instant, and whether travelling between the two crosses the 180° meridian (International Date Line).',
    formula: 'Nominal zone Z = round(λ ÷ 15°) hours from UTC      Time at B = Time at A − Z(A) + Z(B)', vars: 'λ = longitude (east positive); crossing the 180° meridian eastward: subtract one calendar day, westward: add one', exact: false,
    approx: 'Uses nominal 15° zones. Real civil time zones and the actual date line follow political boundaries.', offline: true,
    fields: [num('lonA', 'Longitude of A', LON), dt('when', 'Local date and time at A'), num('lonB', 'Longitude of B', LON), sel('dir', 'Direction of travel', [['e', 'Eastward'], ['w', 'Westward']], 'e')], ex: { lonA: 170, when: '2026-11-29T10:00', lonB: -170, dir: 'e' },
    run: function (v) {
      var p = parseDT(v.when), za = Math.round(v.lonA / 15), zb = Math.round(v.lonB / 15), t = Date.UTC(p.y, p.mo - 1, p.d, p.h, p.mi) + (zb - za) * 3600000, d = new Date(t);
      var days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
      var crosses = v.dir === 'e' ? v.lonB < v.lonA : v.lonB > v.lonA;
      return { res: [['Nominal zone of A', 'UTC' + (za >= 0 ? '+' : '−') + Math.abs(za), ''], ['Nominal zone of B', 'UTC' + (zb >= 0 ? '+' : '−') + Math.abs(zb), ''], ['Local time at B (same instant)', d.getUTCFullYear() + '-' + pad(d.getUTCMonth() + 1) + '-' + pad(d.getUTCDate()) + ' ' + pad(d.getUTCHours()) + ':' + pad(d.getUTCMinutes()) + ' (' + days[d.getUTCDay()] + ')', ''],
        ['Crosses the 180° meridian', crosses ? 'Yes' : 'No', ''], ['Calendar rule when crossing', !crosses ? '—' : v.dir === 'e' ? 'Going east: set the date back by one day' : 'Going west: advance the date by one day', '']],
        steps: ['Z(A) = round(' + f(v.lonA, 2) + ' ÷ 15) = ' + za + ', Z(B) = round(' + f(v.lonB, 2) + ' ÷ 15) = ' + zb, 'Time at B = time at A + (' + zb + ' − ' + za + ') h'] };
    } });

  /* sunrise / sunset (NOAA low-precision algorithm) */
  function solarParams(y, mo, d) {
    var N = Math.round((Date.UTC(y, mo - 1, d) - Date.UTC(y, 0, 0)) / 864e5), leap = (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0, g = 2 * Math.PI / (leap ? 366 : 365) * (N - 1);
    var eq = 229.18 * (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g) - 0.014615 * Math.cos(2 * g) - 0.040849 * Math.sin(2 * g));
    var dec = 0.006918 - 0.399912 * Math.cos(g) + 0.070257 * Math.sin(g) - 0.006758 * Math.cos(2 * g) + 0.000907 * Math.sin(2 * g) - 0.002697 * Math.cos(3 * g) + 0.00148 * Math.sin(3 * g);
    return { eq: eq, dec: dec, N: N };
  }
  GC.solarParams = solarParams;
  function hm(min) { min = ((min % 1440) + 1440) % 1440; var h = Math.floor(min / 60), mi = Math.round(min - h * 60); if (mi === 60) { mi = 0; h = (h + 1) % 24; } return pad(h) + ':' + pad(mi); }
  function sunRun(v) {
    var dparts = v.day ? { y: +v.day.slice(0, 4), mo: +v.day.slice(5, 7), d: +v.day.slice(8, 10) } : (function () { var n = new Date(); return { y: n.getFullYear(), mo: n.getMonth() + 1, d: n.getDate() }; })();
    var sp = solarParams(dparts.y, dparts.mo, dparts.d), la = rad(v.lat), cosH = Math.cos(rad(90.833)) / (Math.cos(la) * Math.cos(sp.dec)) - Math.tan(la) * Math.tan(sp.dec);
    var noon = 720 - 4 * v.lon - sp.eq + v.tz * 60;
    if (cosH > 1) return { res: [['Result', 'Polar night – the Sun does not rise', ''], ['Day length', 0, 'h'], ['Solar noon (local clock)', hm(noon), '']], steps: ['cos H = ' + f(cosH, 4) + ' > 1 → Sun stays below the horizon'] };
    if (cosH < -1) return { res: [['Result', 'Midnight Sun – the Sun does not set', ''], ['Day length', 24, 'h'], ['Solar noon (local clock)', hm(noon), '']], steps: ['cos H = ' + f(cosH, 4) + ' < −1 → Sun stays above the horizon'] };
    var ha = deg(Math.acos(cosH)), rise = 720 - 4 * (v.lon + ha) - sp.eq + v.tz * 60, set = 720 - 4 * (v.lon - ha) - sp.eq + v.tz * 60, len = 8 * ha;
    return { res: [['Sunrise (local clock)', hm(rise), ''], ['Sunset (local clock)', hm(set), ''], ['Solar noon (local clock)', hm(noon), ''], ['Day length', len / 60, 'h'], ['Day length (h:min)', Math.floor(len / 60) + ' h ' + Math.round(len % 60) + ' min', ''], ['Solar declination', deg(sp.dec), '°']],
      steps: ['Day of year N = ' + sp.N + ', declination δ = ' + f(deg(sp.dec), 3) + '°, equation of time = ' + f(sp.eq, 2) + ' min', 'cos H = cos 90.833° ÷ (cos φ cos δ) − tan φ tan δ = ' + f(cosH, 5) + ' → H = ' + f(ha, 3) + '°', 'Sunrise = 720 − 4(λ + H) − EoT + 60·tz minutes; Sunset = 720 − 4(λ − H) − EoT + 60·tz', 'Day length = 8 × H minutes = ' + f(len, 2) + ' min'],
      note: 'Approximate to about ±2 minutes; ignores terrain, elevation and weather.' };
  }
  var sunFields = [num('lat', 'Latitude', LAT), num('lon', 'Longitude', LON), num('tz', 'UTC offset of your clock (hours)', { neg: true, min: -12, max: 14, ph: 'e.g. 5.5 for India' }), date('day', 'Date (optional – today if empty)', { opt: true })];
  reg({ id: 'sun_times', cat: 'time', icon: 'sun', title: 'Sunrise and Sunset Calculator', aliases: ['Sunrise', 'Sunset', 'Solar noon'], desc: 'Sunrise, sunset and solar noon for any latitude, longitude and date. Works offline; location permission is only needed if you tap “Use my location”.',
    formula: 'cos H = cos 90.833° ÷ (cos φ · cos δ) − tan φ · tan δ\nSunrise = 720 − 4(λ + H) − EoT  (minutes UTC)', vars: 'φ = latitude, λ = longitude (east +), δ = solar declination, H = hour angle (°), EoT = equation of time (min)', exact: false, approx: 'Approximate (about ±2 minutes).', geo: true, offline: true,
    fields: sunFields, ex: { lat: 28.6139, lon: 77.209, tz: 5.5, day: '2026-06-21' }, run: sunRun });
  reg({ id: 'day_length', cat: 'time', icon: 'sun', title: 'Day Length Calculator', aliases: ['Length of day', 'Hours of daylight'], desc: 'Hours of daylight at a place on a given date. Works offline; location permission is optional.',
    formula: 'Day length = 2H ÷ 15° hours      cos H = cos 90.833° ÷ (cos φ cos δ) − tan φ tan δ', vars: 'H = half-day arc in degrees, φ = latitude, δ = solar declination', exact: false, approx: 'Approximate (about ±2 minutes); includes the standard refraction correction (90.833°).', geo: true, offline: true,
    fields: sunFields, ex: { lat: 66.5, lon: 25, tz: 2, day: '2026-06-21' }, run: sunRun });

  reg({ id: 'solar_time', cat: 'time', icon: 'sun', title: 'Solar Time Calculator', aliases: ['Local mean time', 'Apparent solar time', 'Standard time vs local time'], desc: 'Local mean time of a place from the standard time of its time zone, and apparent (sundial) solar time if a date is given.',
    formula: 'LMT = Standard time + 4 min × (λ − λstd)      Apparent solar time = LMT + Equation of Time', vars: 'λ = longitude of the place, λstd = standard meridian of the time zone (e.g. 82.5°E for India), 4 min per degree', exact: false, approx: 'Apparent solar time uses an approximate equation of time.',
    fields: [num('lon', 'Longitude of the place', LON), num('std', 'Standard meridian longitude', { neg: true, min: -180, max: 180, ph: 'e.g. 82.5' }), num('hh', 'Clock time – hour (0–23)', { int: true, min: 0, max: 23 }), num('mm', 'Clock time – minute (0–59)', { int: true, min: 0, max: 59 }), date('day', 'Date (optional, for apparent solar time)', { opt: true })],
    ex: { lon: 88.36, std: 82.5, hh: 12, mm: 0, day: '2026-11-29' },
    run: function (v) {
      var diff = 4 * (v.lon - v.std), t0 = v.hh * 60 + v.mm, lmt = t0 + diff, res = [['Difference in longitude', v.lon - v.std, '°'], ['Time correction', diff, 'min'], ['Local mean time', hm(lmt), '']], st = ['Δλ = ' + f(v.lon, 4) + ' − ' + f(v.std, 4) + ' = ' + f(v.lon - v.std, 4) + '°', 'Correction = 4 × ' + f(v.lon - v.std, 4) + ' = ' + f(diff, 3) + ' min', 'LMT = ' + hm(t0) + ' + (' + f(diff, 3) + ' min) = ' + hm(lmt)];
      if (v.day) { var sp = solarParams(+v.day.slice(0, 4), +v.day.slice(5, 7), +v.day.slice(8, 10)); res.push(['Equation of time', sp.eq, 'min'], ['Apparent solar time', hm(lmt + sp.eq), '']); st.push('Apparent solar time = LMT + EoT = ' + hm(lmt) + ' + (' + f(sp.eq, 2) + ' min) = ' + hm(lmt + sp.eq)); }
      return { res: res, steps: st };
    } });
  reg({ id: 'lon_time', cat: 'time', icon: 'clock', title: 'Longitude-Based Time Difference', aliases: ['Time difference by longitude', '4 minutes per degree'], desc: 'Difference in local (solar) time between two meridians: the Earth turns 15° per hour, so 1° equals 4 minutes.',
    formula: 'Time difference = Δλ × 4 minutes = Δλ ÷ 15 hours', vars: 'Δλ = longitude of B − longitude of A (east is ahead)', exact: true,
    fields: [num('l1', 'Longitude of A', LON), num('l2', 'Longitude of B', LON)], ex: { l1: 77.2, l2: -74 },
    run: function (v) {
      var d = v.l2 - v.l1, dn = ((d + 540) % 360) - 180, h = dn / 15;
      return { res: [['Longitude difference (shorter way)', dn, '°'], ['Time difference', dn * 4, 'min'], ['Time difference', h, 'h'], ['Result', h === 0 ? 'Same local solar time' : (h > 0 ? 'B is ahead of A' : 'B is behind A'), '']], steps: ['Δλ = ' + f(v.l2, 4) + ' − ' + f(v.l1, 4) + ' = ' + f(d, 4) + '° (normalised to ' + f(dn, 4) + '°)', 'Time = ' + f(dn, 4) + ' × 4 = ' + f(dn * 4, 3) + ' min = ' + f(h, 4) + ' h'] };
    } });

  /* ======================= H. CLIMATE ======================= */
  reg({ id: 'temp_convert', cat: 'clim', icon: 'thermo', title: 'Temperature Converter', aliases: ['Celsius to Fahrenheit', 'Fahrenheit to Celsius', 'Kelvin Converter'], desc: 'Convert temperature between Celsius, Fahrenheit and Kelvin.',
    formula: '°F = °C × 9/5 + 32      °C = (°F − 32) × 5/9      K = °C + 273.15', vars: 'Absolute zero = −273.15 °C = −459.67 °F = 0 K', exact: true,
    fields: [num('x', 'Temperature', { neg: true, u: U.temp, ud: 'C' })], ex: { x: 36.6, x_u: 'C' },
    run: function (v) {
      var c = C.toBase('temp', v.x_u, v.x); if (c < -273.15 - 1e-9) throw fail('Temperature is below absolute zero');
      return { res: [['Celsius', c, '°C'], ['Fahrenheit', c * 9 / 5 + 32, '°F'], ['Kelvin', c + 273.15, 'K']], steps: ['°C = ' + f(c, 4), '°F = ' + f(c, 4) + ' × 9/5 + 32 = ' + f(c * 9 / 5 + 32, 4), 'K = ' + f(c, 4) + ' + 273.15 = ' + f(c + 273.15, 4)] };
    } });
  reg({ id: 'temp_diff', cat: 'clim', icon: 'thermo', title: 'Temperature Difference Calculator', aliases: ['Temperature change'], desc: 'Difference between two temperatures (e.g. day and night, two places).',
    formula: 'ΔT = T₂ − T₁      Δ°F = Δ°C × 9/5      ΔK = Δ°C', vars: 'Differences in Celsius and Kelvin are equal; Fahrenheit degrees are 5/9 as large', exact: true,
    fields: [num('t1', 'Temperature 1', { neg: true, u: U.temp, ud: 'C' }), num('t2', 'Temperature 2', { neg: true, u: U.temp, ud: 'C' })], ex: { t1: 12, t1_u: 'C', t2: 31.5, t2_u: 'C' },
    run: function (v) { var a = C.toBase('temp', v.t1_u, v.t1), b = C.toBase('temp', v.t2_u, v.t2); if (a < -273.15 || b < -273.15) throw fail('Temperature is below absolute zero'); var d = b - a; return { res: [['Difference (T₂ − T₁)', d, '°C'], ['Difference', d * 9 / 5, '°F'], ['Difference', d, 'K']], steps: ['T₁ = ' + f(a) + ' °C, T₂ = ' + f(b) + ' °C', 'ΔT = ' + f(b) + ' − ' + f(a) + ' = ' + f(d) + ' °C'] }; } });
  reg({ id: 'rain_conv', cat: 'clim', icon: 'cloud', title: 'Rainfall Unit Converter', aliases: ['Precipitation converter', 'mm to inches rainfall'], desc: 'Convert rainfall depth between mm, cm, inches, metres, litres per m² and m³ per hectare.',
    formula: '1 in = 25.4 mm      1 mm = 1 L/m² = 10 m³/ha', vars: 'Depth of water over a surface', exact: true,
    fields: [num('x', 'Rainfall', { nonneg: true }), sel('u', 'Unit', C.opts('rain'), 'mm')], ex: { x: 120, u: 'mm' },
    run: function (v) { var mm = C.toBase('rain', v.u, v.x); return { res: C.cats.rain.units.map(function (u) { return ['Rainfall', C.fromBase('rain', u[0], mm), u[1]]; }), steps: [f(v.x) + ' ' + C.label('rain', v.u) + ' = ' + f(mm) + ' mm'] }; } });
  reg({ id: 'avg_temp', cat: 'clim', icon: 'thermo', title: 'Average Temperature Calculator', aliases: ['Mean temperature', 'Daily mean temperature'], desc: 'Mean of a list of temperatures; or the daily mean from the maximum and minimum.',
    formula: 'Mean = Σ T ÷ n      Daily mean = (T max + T min) ÷ 2', vars: 'T = temperature readings, n = number of readings', exact: true,
    fields: [area('t', 'Temperatures (comma or space separated)', { ph: '12.5, 14, 18.2, 21' })], ex: { t: '12.5, 14, 18.2, 21, 19.4' },
    run: function (v) { var a = S.parseList(v.t, 1), mn = S.mean(a); return { res: [['Average temperature', mn, '°C'], ['Number of readings', a.length, ''], ['Highest', Math.max.apply(null, a), '°C'], ['Lowest', Math.min.apply(null, a), '°C'], ['Daily mean (max + min) ÷ 2', (Math.max.apply(null, a) + Math.min.apply(null, a)) / 2, '°C']], steps: ['Σ T = ' + f(S.sum(a)) + ', n = ' + a.length, 'Mean = ' + f(S.sum(a)) + ' ÷ ' + a.length + ' = ' + f(mn)] }; } });
  reg({ id: 'temp_range', cat: 'clim', icon: 'thermo', title: 'Temperature Range Calculator', aliases: ['Annual range of temperature', 'Diurnal range'], desc: 'Range of temperature: daily (maximum − minimum) or annual (warmest month − coldest month).',
    formula: 'Range = T max − T min      Annual range = warmest monthly mean − coldest monthly mean', vars: 'T max and T min in °C', exact: true,
    fields: [sel('mode', 'Input', [['two', 'Maximum and minimum'], ['list', 'List of values (e.g. 12 monthly means)']], 'two'), num('mx', 'Maximum temperature', { neg: true, showIf: { k: 'mode', v: 'two' } }), num('mn', 'Minimum temperature', { neg: true, showIf: { k: 'mode', v: 'two' } }), area('l', 'Temperatures', { showIf: { k: 'mode', v: 'list' } })],
    ex: { mode: 'list', l: '14, 17, 24, 30, 34, 33, 29, 28, 28, 25, 19, 15' },
    run: function (v) {
      var mx, mn; if (v.mode === 'two') { mx = v.mx; mn = v.mn; } else { var a = S.parseList(v.l, 2); mx = Math.max.apply(null, a); mn = Math.min.apply(null, a); }
      if (mx < mn) throw fail('Maximum must not be lower than minimum');
      return { res: [['Temperature range', mx - mn, '°C'], ['Maximum', mx, '°C'], ['Minimum', mn, '°C'], ['Mean of maximum and minimum', (mx + mn) / 2, '°C']], steps: ['Range = ' + f(mx) + ' − (' + f(mn) + ') = ' + f(mx - mn) + ' °C'] };
    } });
  reg({ id: 'rel_humidity', cat: 'clim', icon: 'cloud', title: 'Relative Humidity Calculator', aliases: ['Humidity', 'Dew point humidity'], desc: 'Relative humidity from the actual water vapour and the maximum the air can hold, or from air temperature and dew point.',
    formula: 'RH = (Actual vapour content ÷ Saturation capacity) × 100\nFrom dew point (Magnus): RH = 100 × exp(17.625·Td ÷ (243.04+Td)) ÷ exp(17.625·T ÷ (243.04+T))', vars: 'Vapour content and capacity in the same unit (g/m³ or g/kg or hPa); T and Td in °C', exact: false, approx: 'The dew-point method uses the Magnus approximation (valid about −45 °C to 60 °C).',
    fields: [sel('mode', 'Method', [['cap', 'Vapour content and capacity'], ['dew', 'Temperature and dew point']], 'cap'), num('act', 'Actual water vapour present', { nonneg: true, showIf: { k: 'mode', v: 'cap' } }), num('max', 'Maximum vapour the air can hold', { pos: true, showIf: { k: 'mode', v: 'cap' } }), num('T', 'Air temperature (°C)', { neg: true, min: -45, max: 60, showIf: { k: 'mode', v: 'dew' } }), num('Td', 'Dew point (°C)', { neg: true, min: -45, max: 60, showIf: { k: 'mode', v: 'dew' } })],
    ex: { mode: 'cap', act: 10, max: 25 },
    run: function (v) {
      var rh, st;
      if (v.mode === 'cap') { if (v.act > v.max) throw fail('Actual vapour cannot exceed the maximum capacity (that would be over 100%)'); rh = v.act / v.max * 100; st = ['RH = ' + f(v.act) + ' ÷ ' + f(v.max) + ' × 100 = ' + f(rh) + '%']; }
      else { if (v.Td > v.T) throw fail('Dew point cannot be higher than air temperature'); rh = 100 * Math.exp(17.625 * v.Td / (243.04 + v.Td)) / Math.exp(17.625 * v.T / (243.04 + v.T)); st = ['RH = 100 × exp(17.625×' + f(v.Td) + '/(243.04+' + f(v.Td) + ')) ÷ exp(17.625×' + f(v.T) + '/(243.04+' + f(v.T) + ')) = ' + f(rh) + '%']; }
      return { res: [['Relative humidity', rh, '%'], ['Air condition', rh >= 100 ? 'Saturated' : rh >= 70 ? 'Humid' : rh >= 30 ? 'Comfortable / moderate' : 'Dry', '']], steps: st };
    } });
  reg({ id: 'wind_conv', cat: 'clim', icon: 'wind', title: 'Wind Speed Converter', aliases: ['Beaufort scale', 'knots to km/h'], desc: 'Convert wind speed between m/s, km/h, mph and knots, with the approximate Beaufort number.',
    formula: '1 m/s = 3.6 km/h      1 kn = 1.852 km/h      Beaufort B ≈ (v ÷ 0.836)^(2/3), v in m/s', vars: 'v = wind speed', exact: false, approx: 'The Beaufort number is an approximation from the empirical formula.',
    fields: [num('x', 'Wind speed', { nonneg: true, u: C.opts('speed'), ud: 'kmh' })], ex: { x: 50, x_u: 'kmh' },
    run: function (v) { var ms = C.toBase('speed', v.x_u, v.x), b = Math.min(12, Math.round(Math.pow(ms / 0.836, 2 / 3))); return { res: C.cats.speed.units.map(function (u) { return ['Wind speed', C.fromBase('speed', u[0], ms), u[1]]; }).concat([['Beaufort number (approx.)', b, '']]), steps: [f(v.x) + ' ' + C.label('speed', v.x_u) + ' = ' + f(ms, 4) + ' m/s', 'B = (' + f(ms, 4) + ' ÷ 0.836)^(2/3) ≈ ' + f(Math.pow(ms / 0.836, 2 / 3), 3) + ' → ' + b] }; } });
  reg({ id: 'pressure_conv', cat: 'clim', icon: 'gauge', title: 'Atmospheric Pressure Converter', aliases: ['Pressure units', 'millibar to hPa', 'mmHg to hPa'], desc: 'Convert pressure between Pa, hPa, mb, kPa, bar, atm, mmHg, inHg and psi.',
    formula: '1 atm = 1013.25 hPa = 101 325 Pa = 760 mmHg      1 mb = 1 hPa', vars: 'Base unit: pascal (Pa)', exact: true,
    fields: [num('x', 'Pressure', { nonneg: true, u: C.opts('pressure'), ud: 'hPa' })], ex: { x: 1013.25, x_u: 'hPa' },
    run: function (v) { var pa = C.toBase('pressure', v.x_u, v.x); return { res: C.cats.pressure.units.map(function (u) { return ['Pressure', C.fromBase('pressure', u[0], pa), u[1]]; }), steps: [f(v.x) + ' ' + C.label('pressure', v.x_u) + ' × ' + f(C.toBase('pressure', v.x_u, 1), 8) + ' = ' + f(pa) + ' Pa'] }; } });
  reg({ id: 'mat', cat: 'clim', icon: 'thermo', title: 'Mean Annual Temperature', aliases: ['Annual mean temperature'], desc: 'Mean annual temperature from the 12 monthly mean temperatures.',
    formula: 'MAT = (T₁ + T₂ + … + T₁₂) ÷ 12', vars: 'Tᵢ = mean temperature of month i', exact: true,
    fields: [area('t', 'Twelve monthly mean temperatures (Jan–Dec)', { ph: '14, 17, 24, 30, 34, 33, 29, 28, 28, 25, 19, 15' })], ex: { t: '14, 17, 24, 30, 34, 33, 29, 28, 28, 25, 19, 15' },
    run: function (v) { var a = S.parseList(v.t); if (a.length !== 12) throw fail('Enter exactly 12 monthly values'); var mn = S.mean(a); return { res: [['Mean annual temperature', mn, '°C'], ['Annual range of temperature', Math.max.apply(null, a) - Math.min.apply(null, a), '°C'], ['Warmest month value', Math.max.apply(null, a), '°C'], ['Coldest month value', Math.min.apply(null, a), '°C']], steps: ['Σ = ' + f(S.sum(a)), 'MAT = ' + f(S.sum(a)) + ' ÷ 12 = ' + f(mn) + ' °C'] }; } });
  reg({ id: 'temp_anomaly', cat: 'clim', icon: 'thermo', title: 'Temperature Anomaly Calculator', aliases: ['Temperature departure from normal', 'Deviation from mean'], desc: 'How far an observed temperature is from a baseline (normal) value.',
    formula: 'Anomaly = Observed − Baseline mean      z = Anomaly ÷ σ (if a baseline list is given)', vars: 'Observed and baseline in °C; σ = standard deviation of the baseline', exact: true,
    fields: [num('obs', 'Observed temperature (°C)', { neg: true }), sel('mode', 'Baseline', [['mean', 'Known baseline mean'], ['list', 'List of baseline values']], 'mean'), num('bm', 'Baseline mean (°C)', { neg: true, showIf: { k: 'mode', v: 'mean' } }), area('bl', 'Baseline values (e.g. 30 years)', { showIf: { k: 'mode', v: 'list' } })],
    ex: { obs: 31.2, mode: 'mean', bm: 29.5 },
    run: function (v) {
      var bm, res = [], st = [];
      if (v.mode === 'mean') bm = v.bm; else { var a = S.parseList(v.bl, 2); bm = S.mean(a); var sd = Math.sqrt(S.variance(a, false)); st.push('Baseline mean = ' + f(bm) + ' °C, σ = ' + f(sd)); if (sd > 0) res.push(['Standardised anomaly (z)', (v.obs - bm) / sd, '']); }
      var an = v.obs - bm; res.unshift(['Temperature anomaly', an, '°C'], ['Baseline mean', bm, '°C'], ['Compared with baseline', an > 0 ? 'Warmer than normal' : an < 0 ? 'Colder than normal' : 'Equal to normal', '']);
      st.push('Anomaly = ' + f(v.obs) + ' − ' + f(bm) + ' = ' + f(an) + ' °C'); return { res: res, steps: st };
    } });
  reg({ id: 'lapse', cat: 'clim', icon: 'mountain', title: 'Temperature with Altitude (Lapse Rate)', aliases: ['Normal lapse rate', 'Temperature at height'], desc: 'Estimated air temperature at another altitude using the normal lapse rate (about 6.5 °C per 1000 m).',
    formula: 'T₂ = T₁ − (h₂ − h₁) ÷ 1000 × L', vars: 'T = temperature (°C), h = altitude (m), L = lapse rate (°C per 1000 m), normal L ≈ 6.5', exact: false, approx: 'Approximate: real lapse rates vary with humidity and weather.',
    fields: [num('t1', 'Temperature at known altitude (°C)', { neg: true }), num('h1', 'Known altitude (m)', { neg: true }), num('h2', 'Target altitude (m)', { neg: true }), num('L', 'Lapse rate (°C per 1000 m)', { neg: true, def: '6.5' })], ex: { t1: 30, h1: 0, h2: 3000, L: 6.5 },
    run: function (v) { var t2 = v.t1 - (v.h2 - v.h1) / 1000 * v.L; return { res: [['Temperature at target altitude', t2, '°C'], ['Change in temperature', t2 - v.t1, '°C']], steps: ['Δh = ' + f(v.h2) + ' − ' + f(v.h1) + ' = ' + f(v.h2 - v.h1) + ' m', 'T₂ = ' + f(v.t1) + ' − ' + f((v.h2 - v.h1) / 1000) + ' × ' + f(v.L) + ' = ' + f(t2) + ' °C'] }; } });

  /* ======================= I. PHYSICAL ======================= */
  var ELU = [['m', 'm'], ['ft', 'ft'], ['km', 'km']];
  reg({ id: 'elevation', cat: 'phys', icon: 'mountain', title: 'Elevation Calculator', aliases: ['Elevation gain', 'Ascent and descent', 'Elevation profile statistics'], desc: 'Total ascent, descent, net change, highest and lowest points for a list of elevations along a route.',
    formula: 'Ascent = Σ positive changes      Descent = Σ |negative changes|      Net = last − first', vars: 'Elevations in order along the route, in metres or feet', exact: true,
    fields: [area('e', 'Elevations along the route (in order)', { ph: '100, 140, 135, 200, 180' }), sel('u', 'Unit', ELU.slice(0, 2), 'm')], ex: { e: '100, 140, 135, 200, 180', u: 'm' },
    run: function (v) {
      var a = S.parseList(v.e, 2), up = 0, dn = 0, i; for (i = 1; i < a.length; i++) { var d = a[i] - a[i - 1]; if (d > 0) up += d; else dn -= d; }
      return { res: [['Total ascent', up, v.u], ['Total descent', dn, v.u], ['Net elevation change', a[a.length - 1] - a[0], v.u], ['Highest point', Math.max.apply(null, a), v.u], ['Lowest point', Math.min.apply(null, a), v.u], ['Relief', Math.max.apply(null, a) - Math.min.apply(null, a), v.u]], steps: ['Changes between points: ' + a.slice(1).map(function (x, k) { return f(x - a[k]); }).slice(0, 12).join(', '), 'Ascent = ' + f(up) + ', Descent = ' + f(dn)] };
    } });
  reg({ id: 'pressure_alt', cat: 'phys', icon: 'gauge', title: 'Altitude from Air Pressure', aliases: ['Barometric altitude', 'Elevation from pressure'], desc: 'Estimate elevation from air pressure with the international standard atmosphere formula.',
    formula: 'h = 44330.77 × [1 − (P ÷ P₀)^0.190284]', vars: 'P = station pressure, P₀ = sea-level pressure (standard 1013.25 hPa), h = altitude in metres', exact: false, approx: 'Approximate: assumes a standard atmosphere; weather changes pressure by about ±30 hPa (≈ ±250 m).',
    fields: [num('p', 'Station pressure (hPa)', { pos: true }), num('p0', 'Sea-level pressure (hPa)', { pos: true, def: '1013.25' })], ex: { p: 899, p0: 1013.25 },
    run: function (v) { var h = 44330.77 * (1 - Math.pow(v.p / v.p0, 0.190284)); return { res: [['Estimated altitude', h, 'm'], ['Estimated altitude', h / 0.3048, 'ft']], steps: ['P ÷ P₀ = ' + f(v.p) + ' ÷ ' + f(v.p0) + ' = ' + f(v.p / v.p0, 6), 'h = 44330.77 × (1 − ' + f(Math.pow(v.p / v.p0, 0.190284), 6) + ') = ' + f(h) + ' m'] }; } });
  reg({ id: 'height_diff', cat: 'phys', icon: 'mountain', title: 'Height Difference Calculator', aliases: ['Difference in elevation', 'Relative height'], desc: 'Difference in height between two points.',
    formula: 'Δh = h₂ − h₁', vars: 'h₁, h₂ = elevations above mean sea level', exact: true,
    fields: [num('h1', 'Elevation of point 1', { neg: true, u: ELU, ud: 'm' }), num('h2', 'Elevation of point 2', { neg: true, u: ELU, ud: 'm' })], ex: { h1: 215, h1_u: 'm', h2: 1480, h2_u: 'm' },
    run: function (v) { var a = m(v, 'h1'), b = m(v, 'h2'), d = b - a; return { res: [['Height difference', Math.abs(d), 'm'], ['Height difference', Math.abs(d) / 0.3048, 'ft'], ['Direction', d > 0 ? 'Point 2 is higher' : d < 0 ? 'Point 1 is higher' : 'Same height', '']], steps: ['h₁ = ' + f(a) + ' m, h₂ = ' + f(b) + ' m', 'Δh = ' + f(b) + ' − ' + f(a) + ' = ' + f(d) + ' m'] }; } });
  reg({ id: 'slope', cats: ['phys', 'c12map'], icon: 'mountain', title: 'Slope & Gradient Calculator', aliases: ['Slope', 'Gradient', 'Slope Calculator', 'Gradient Calculator', 'Horizontal and Vertical Distance Calculator', 'Slope percentage', 'Slope angle', 'Rise over run'],
    desc: 'Gradient, slope percentage, angle and ratio from vertical rise and horizontal distance – or solve for the missing distance.',
    formula: 'Gradient = Vertical rise ÷ Horizontal distance\nSlope % = Gradient × 100      Angle = tan⁻¹(Gradient)', vars: 'Rise = vertical difference (h₂ − h₁), Run = horizontal map distance, Slope length = distance along the slope', exact: true,
    fields: [sel('mode', 'Known values', [['rr', 'Rise and horizontal distance'], ['sl', 'Rise and slope length'], ['ar', 'Angle and horizontal distance → rise'], ['av', 'Angle and rise → horizontal distance'], ['pr', 'Slope % and horizontal distance → rise']], 'rr'),
      num('rise', 'Vertical rise', { nonneg: true, u: [['m', 'm'], ['ft', 'ft'], ['km', 'km']], ud: 'm', showIf: { k: 'mode', v: ['rr', 'sl', 'av'] } }),
      num('run', 'Horizontal distance', { pos: true, u: [['m', 'm'], ['ft', 'ft'], ['km', 'km']], ud: 'm', showIf: { k: 'mode', v: ['rr', 'ar', 'pr'] } }),
      num('sl', 'Slope length', { pos: true, u: [['m', 'm'], ['ft', 'ft'], ['km', 'km']], ud: 'm', showIf: { k: 'mode', v: 'sl' } }),
      num('ang', 'Slope angle (degrees)', { gt: 0, max: 89.999, showIf: { k: 'mode', v: ['ar', 'av'] } }), num('pc', 'Slope percentage (%)', { gt: 0, showIf: { k: 'mode', v: 'pr' } })],
    ex: { mode: 'rr', rise: 150, rise_u: 'm', run: 1200, run_u: 'm' },
    run: function (v) {
      var rise, run, st = [];
      if (v.mode === 'rr') { rise = m(v, 'rise'); run = m(v, 'run'); }
      else if (v.mode === 'sl') { rise = m(v, 'rise'); var L = m(v, 'sl'); if (rise > L) throw fail('Rise cannot be longer than the slope length'); run = Math.sqrt(L * L - rise * rise); st.push('Horizontal distance = √(L² − rise²) = √(' + f(L) + '² − ' + f(rise) + '²) = ' + f(run) + ' m'); }
      else if (v.mode === 'ar') { run = m(v, 'run'); rise = run * Math.tan(rad(v.ang)); st.push('Rise = run × tan(' + f(v.ang) + '°) = ' + f(rise) + ' m'); }
      else if (v.mode === 'av') { rise = m(v, 'rise'); run = rise / Math.tan(rad(v.ang)); st.push('Run = rise ÷ tan(' + f(v.ang) + '°) = ' + f(run) + ' m'); }
      else { run = m(v, 'run'); rise = run * v.pc / 100; st.push('Rise = run × slope% ÷ 100 = ' + f(rise) + ' m'); }
      if (run <= 0) throw fail('Horizontal distance must be greater than zero');
      var g = rise / run, a = deg(Math.atan(g)); st.push('Gradient = ' + f(rise) + ' ÷ ' + f(run) + ' = ' + f(g, 6), 'Slope % = ' + f(g * 100) + '%', 'Angle = tan⁻¹(' + f(g, 6) + ') = ' + f(a) + '°');
      return { res: [['Gradient', g, ''], ['Slope percentage', g * 100, '%'], ['Slope angle', a, '°'], ['Ratio (1 in n)', g === 0 ? 'Level (no slope)' : '1 in ' + f(1 / g), ''], ['Vertical rise', rise, 'm'], ['Horizontal distance', run, 'm'], ['Slope length', Math.hypot(rise, run), 'm']], steps: st };
    } });
  reg({ id: 'river_gradient', cat: 'phys', icon: 'wave', title: 'River Gradient Calculator', aliases: ['Stream gradient', 'River slope'], desc: 'Average slope of a river between two points.',
    formula: 'Gradient = (Elevation at source − Elevation at mouth) ÷ River length', vars: 'Elevations in metres, river length along the channel in km; result in m per km', exact: true,
    fields: [num('h1', 'Elevation at source / upstream point (m)', { neg: true }), num('h2', 'Elevation at mouth / downstream point (m)', { neg: true }), num('len', 'River length between them', { pos: true, u: [['km', 'km'], ['mi', 'mi'], ['m', 'm']], ud: 'km' })], ex: { h1: 4100, h2: 200, len: 520, len_u: 'km' },
    run: function (v) { var drop = v.h1 - v.h2, L = m(v, 'len'), g = drop / L; return { res: [['River gradient', g * 1000, 'm per km'], ['River gradient', g * 1000 / 0.3048 * 1.609344, 'ft per mile'], ['Total fall', drop, 'm'], ['Gradient as ratio', g === 0 ? 'Level' : '1 in ' + f(Math.abs(1 / g), 0), ''], ['Slope angle', deg(Math.atan(g)), '°']], steps: ['Fall = ' + f(v.h1) + ' − ' + f(v.h2) + ' = ' + f(drop) + ' m', 'Length = ' + f(L / 1000) + ' km', 'Gradient = ' + f(drop) + ' ÷ ' + f(L / 1000) + ' = ' + f(g * 1000) + ' m/km'], warn: drop < 0 ? 'The downstream elevation is higher than the upstream point (negative fall). Check the inputs.' : '' }; } });
  reg({ id: 'relief', cats: ['phys', 'c12map'], icon: 'mountain', title: 'Relief Calculator', aliases: ['Absolute relief', 'Relief ratio', 'Total relief'], desc: 'Relief of an area (highest minus lowest elevation) and the relief ratio of a drainage basin.',
    formula: 'Relief H = H max − H min      Relief ratio = H ÷ L', vars: 'H max, H min = highest and lowest elevation; L = basin length (same unit as H)', exact: true,
    fields: [num('hmax', 'Highest elevation (m)', { neg: true }), num('hmin', 'Lowest elevation (m)', { neg: true }), num('L', 'Basin length (m, optional)', { pos: true, opt: true })], ex: { hmax: 2400, hmin: 300, L: 35000 },
    run: function (v) { if (v.hmax < v.hmin) throw fail('Highest elevation must not be lower than the lowest'); var H = v.hmax - v.hmin, res = [['Relief', H, 'm'], ['Relief', H / 0.3048, 'ft']], st = ['H = ' + f(v.hmax) + ' − ' + f(v.hmin) + ' = ' + f(H) + ' m']; if (v.L != null) { res.push(['Relief ratio (H ÷ L)', H / v.L, ''], ['Relief ratio', H / v.L * 1000, 'm per km']); st.push('Relief ratio = ' + f(H) + ' ÷ ' + f(v.L) + ' = ' + f(H / v.L, 6)); } return { res: res, steps: st }; } });
  reg({ id: 'vert_exag', cats: ['phys', 'c12map'], icon: 'ruler', title: 'Vertical Exaggeration Calculator', aliases: ['Vertical Exaggeration', 'VE of profile'], desc: 'How much a cross-section or profile exaggerates heights compared with horizontal distances.',
    formula: 'VE = Horizontal scale denominator ÷ Vertical scale denominator = (Vertical scale ÷ Horizontal scale)', vars: 'Scales written as RF 1 : N; or ground metres represented by 1 cm on each axis', exact: true,
    fields: [sel('mode', 'Scales given as', [['rf', 'RF denominators (1 : N)'], ['cm', 'Metres per 1 cm']], 'rf'), num('H', 'Horizontal scale denominator', { pos: true, showIf: { k: 'mode', v: 'rf' } }), num('V', 'Vertical scale denominator', { pos: true, showIf: { k: 'mode', v: 'rf' } }), num('hm', 'Horizontal: metres represented by 1 cm', { pos: true, showIf: { k: 'mode', v: 'cm' } }), num('vm', 'Vertical: metres represented by 1 cm', { pos: true, showIf: { k: 'mode', v: 'cm' } })],
    ex: { mode: 'rf', H: 50000, V: 5000 },
    run: function (v) { var ve = v.mode === 'rf' ? v.H / v.V : v.hm / v.vm; return { res: [['Vertical exaggeration', ve, '×'], ['Meaning', ve > 1 ? 'Heights are exaggerated' : ve < 1 ? 'Heights are compressed' : 'No exaggeration', '']], steps: [v.mode === 'rf' ? 'VE = ' + f(v.H) + ' ÷ ' + f(v.V) + ' = ' + f(ve) : 'VE = ' + f(v.hm) + ' ÷ ' + f(v.vm) + ' = ' + f(ve)] }; } });
  reg({ id: 'drainage_density', cat: 'phys', icon: 'wave', title: 'Drainage Density Calculator', aliases: ['Stream frequency', 'Drainage texture', 'Drainage basin measures'], desc: 'Drainage density (total stream length per basin area), with optional stream frequency and drainage texture.',
    formula: 'Dd = ΣL ÷ A      Stream frequency Fs = N ÷ A      Drainage texture T = N ÷ P', vars: 'ΣL = total length of all streams (km), A = basin area (km²), N = number of streams, P = basin perimeter (km)', exact: true,
    fields: [num('L', 'Total stream length (km)', { pos: true }), num('A', 'Basin area (km²)', { pos: true }), num('N', 'Number of streams (optional)', { pos: true, opt: true, int: true }), num('P', 'Basin perimeter, km (optional)', { pos: true, opt: true })], ex: { L: 240, A: 80, N: 96, P: 45 },
    run: function (v) { var d = v.L / v.A, res = [['Drainage density', d, 'km/km²'], ['Constant of channel maintenance (1/Dd)', 1 / d, 'km²/km']], st = ['Dd = ' + f(v.L) + ' ÷ ' + f(v.A) + ' = ' + f(d) + ' km/km²']; if (v.N != null) { res.push(['Stream frequency', v.N / v.A, 'streams/km²']); st.push('Fs = ' + f(v.N) + ' ÷ ' + f(v.A) + ' = ' + f(v.N / v.A)); if (v.P != null) { res.push(['Drainage texture', v.N / v.P, 'streams/km']); st.push('T = ' + f(v.N) + ' ÷ ' + f(v.P) + ' = ' + f(v.N / v.P)); } } return { res: res, steps: st }; } });
  reg({ id: 'stream_order', cat: 'phys', icon: 'wave', title: 'Stream Order Calculator', aliases: ['Strahler stream order', 'Bifurcation ratio'], desc: 'Bifurcation ratios from the number of streams of each Strahler order.',
    formula: 'Rb = Nᵤ ÷ Nᵤ₊₁      Mean Rb = average of the Rb values', vars: 'Nᵤ = number of streams of order u (start with order 1, the smallest headwater streams)', exact: true,
    fields: [area('n', 'Number of streams for order 1, 2, 3, … (in order)', { ph: '45, 12, 4, 1' })], ex: { n: '45, 12, 4, 1' },
    run: function (v) {
      var a = S.parseList(v.n, 2); a.forEach(function (x) { if (x <= 0 || Math.floor(x) !== x) throw fail('Stream counts must be positive whole numbers'); });
      var rows = [], rb = [], i; for (i = 0; i < a.length; i++) { var r = i < a.length - 1 ? a[i] / a[i + 1] : null; if (r != null) rb.push(r); rows.push([i + 1, a[i], r == null ? '—' : r]); }
      var warn = ''; for (i = 1; i < a.length; i++) if (a[i] > a[i - 1]) warn = 'Stream numbers normally decrease with order – check the sequence.';
      return { res: [['Highest stream order', a.length, ''], ['Total number of streams', S.sum(a), ''], ['Mean bifurcation ratio', S.mean(rb), '']], table: { head: ['Order', 'Number of streams', 'Bifurcation ratio Rb'], rows: rows }, steps: rb.map(function (r, k) { return 'Rb(' + (k + 1) + '→' + (k + 2) + ') = ' + f(a[k]) + ' ÷ ' + f(a[k + 1]) + ' = ' + f(r); }).concat(['Mean Rb = ' + f(S.mean(rb))]), warn: warn };
    } });
  reg({ id: 'relative_relief', cats: ['phys', 'c12map'], icon: 'mountain', title: 'Relative Relief & Dissection Index', aliases: ['Relative Relief Calculator', 'Dissection index', 'Ruggedness'], desc: 'Relative relief of a grid square (highest − lowest spot height) and the dissection index (relative relief ÷ absolute relief).',
    formula: 'Relative relief = H max − H min (within the grid cell)\nDissection index = Relative relief ÷ Absolute relief (H max)', vars: 'Spot heights or contour values inside one grid square, in metres', exact: true,
    fields: [area('h', 'Spot heights in the grid square (m)', { ph: '320, 410, 505, 380, 290' })], ex: { h: '320, 410, 505, 380, 290' },
    run: function (v) { var a = S.parseList(v.h, 2), mx = Math.max.apply(null, a), mn = Math.min.apply(null, a), rr = mx - mn, res = [['Relative relief', rr, 'm'], ['Highest point (absolute relief)', mx, 'm'], ['Lowest point', mn, 'm']]; if (mx > 0) res.push(['Dissection index', rr / mx, '']); return { res: res, steps: ['Relative relief = ' + f(mx) + ' − ' + f(mn) + ' = ' + f(rr) + ' m', mx > 0 ? 'Dissection index = ' + f(rr) + ' ÷ ' + f(mx) + ' = ' + f(rr / mx, 4) : 'Dissection index needs a positive highest elevation'] }; } });

  /* ======================= J. UNIT CONVERTER ======================= */
  var CATKEYS = ['length', 'area', 'speed', 'temp', 'rain', 'pressure', 'time', 'angle'], CATLABEL = { length: 'Length', area: 'Area', speed: 'Speed', temp: 'Temperature', rain: 'Rainfall', pressure: 'Pressure', time: 'Time', angle: 'Angle (degrees, minutes, seconds)' };
  function unitConv(id, title, keys, defCat, aliases, extra) {
    var fields = [sel('cat', 'Quantity', keys.map(function (k) { return [k, CATLABEL[k]]; }), defCat), num('x', 'Value', { neg: true })], defs = { length: ['km', 'mi'], area: ['ha', 'acre'], speed: ['kn', 'kmh'], temp: ['C', 'F'], rain: ['mm', 'in'], pressure: ['hPa', 'atm'], time: ['h', 'min'], angle: ['deg', 'arcmin'] };
    keys.forEach(function (k) { fields.push(sel('f_' + k, 'From', C.opts(k), defs[k][0], { showIf: { k: 'cat', v: k } }), sel('t_' + k, 'To', C.opts(k), defs[k][1], { showIf: { k: 'cat', v: k } })); });
    reg({ id: id, cat: extra ? 'c12gis' : 'conv', icon: 'swap', title: title, aliases: aliases, desc: 'Convert values between units with exact conversion factors; all units of the chosen quantity are shown.',
      formula: 'Target = Value × (factor of source unit ÷ factor of target unit)      °F = °C × 9/5 + 32      K = °C + 273.15', vars: 'Each unit has a fixed factor relative to a base unit (m, m², m/s, s, Pa, °, mm)', exact: true,
      fields: fields, ex: { cat: defCat, x: 10, f_length: 'km', t_length: 'mi', f_area: 'ha', t_area: 'acre' },
      run: function (v) {
        var cat = v.cat, from = v['f_' + cat], to = v['t_' + cat], out;
        if (cat === 'temp') { var c = C.toBase('temp', from, v.x); if (c < -273.15 - 1e-9) throw fail('Temperature is below absolute zero'); }
        else if (v.x < 0 && cat !== 'angle') throw fail('Value cannot be negative for this quantity');
        out = C.convert(cat, from, to, v.x); var base = C.toBase(cat, from, v.x);
        var rows = C.cats[cat].units.map(function (u) { return ['In ' + u[1], C.fromBase(cat, u[0], base), u[1]]; });
        var res = [[CATLABEL[cat], out, C.label(cat, to)]].concat(rows);
        if (cat === 'angle') { var dd = Math.abs(C.toBase('angle', from, v.x)), d = Math.floor(dd + 1e-12), mf = (dd - d) * 60, mi = Math.floor(mf + 1e-12), s = (mf - mi) * 60; res.push(['As degrees-minutes-seconds', d + '° ' + mi + '′ ' + f(s < 0 ? 0 : s, 3) + '″', '']); }
        return { res: res, steps: [f(v.x) + ' ' + C.label(cat, from) + (cat === 'temp' ? ' → ' + f(C.toBase('temp', from, v.x), 4) + ' °C (base)' : ' × ' + f(C.toBase(cat, from, 1), 10) + ' = ' + f(base, 8) + ' ' + C.cats[cat].base + ' (base)'), '→ ' + f(out, 8) + ' ' + C.label(cat, to)] };
      } });
  }
  unitConv('unit_conv', 'Geography Unit Converter', CATKEYS, 'length', ['Kilometers and Miles', 'Meters and Feet', 'Nautical Miles', 'Knots and Kilometers per Hour', 'Acres and Hectares', 'Square Kilometers and Square Miles', 'Celsius, Fahrenheit and Kelvin', 'Millimeters and Inches', 'Atmospheric Pressure Units', 'Seconds, Minutes and Hours', 'Degrees, Minutes and Seconds']);
  unitConv('gis_units', 'GIS Unit Conversion', ['length', 'area', 'angle'], 'area', ['Spatial unit conversion', 'Map units', 'Ha to km²'], true);
})(typeof window !== 'undefined' ? window : globalThis);
