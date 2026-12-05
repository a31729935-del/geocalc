/* GeoCalc – unit conversion tables (factors relative to a base unit) */
(function (root) {
  'use strict';
  var GC = root.GC = root.GC || {};

  var CATS = {
    length: { label: 'Length', base: 'm', units: [
      ['m', 'm', 1], ['km', 'km', 1000], ['cm', 'cm', 0.01], ['mm', 'mm', 0.001],
      ['mi', 'mi', 1609.344], ['ft', 'ft', 0.3048], ['in', 'in', 0.0254], ['yd', 'yd', 0.9144], ['nmi', 'nmi', 1852]] },
    area: { label: 'Area', base: 'm²', units: [
      ['m2', 'm²', 1], ['km2', 'km²', 1e6], ['ha', 'ha', 1e4], ['acre', 'acre', 4046.8564224],
      ['ft2', 'ft²', 0.09290304], ['yd2', 'yd²', 0.83612736], ['mi2', 'mi²', 2589988.110336]] },
    speed: { label: 'Speed', base: 'm/s', units: [
      ['ms', 'm/s', 1], ['kmh', 'km/h', 1 / 3.6], ['mph', 'mph', 0.44704], ['kn', 'kn', 1852 / 3600], ['fps', 'ft/s', 0.3048]] },
    time: { label: 'Time', base: 's', units: [
      ['s', 's', 1], ['min', 'min', 60], ['h', 'h', 3600], ['day', 'day', 86400]] },
    pressure: { label: 'Pressure', base: 'Pa', units: [
      ['Pa', 'Pa', 1], ['hPa', 'hPa', 100], ['mb', 'mb', 100], ['kPa', 'kPa', 1000], ['bar', 'bar', 100000],
      ['atm', 'atm', 101325], ['mmHg', 'mmHg', 133.322387415], ['inHg', 'inHg', 3386.388640341], ['psi', 'psi', 6894.757293168]] },
    angle: { label: 'Angle', base: '°', units: [
      ['deg', '°', 1], ['arcmin', '′', 1 / 60], ['arcsec', '″', 1 / 3600], ['rad', 'rad', 180 / Math.PI], ['grad', 'grad', 0.9]] },
    rain: { label: 'Rainfall', base: 'mm', units: [
      ['mm', 'mm', 1], ['cm', 'cm', 10], ['in', 'in', 25.4], ['m', 'm', 1000], ['Lm2', 'L/m²', 1], ['m3ha', 'm³/ha', 0.1]] },
    temp: { label: 'Temperature', base: '°C', units: [['C', '°C', 1], ['F', '°F', 1], ['K', 'K', 1]] }
  };

  function toC(u, v) { return u === 'C' ? v : u === 'F' ? (v - 32) * 5 / 9 : v - 273.15; }
  function fromC(u, c) { return u === 'C' ? c : u === 'F' ? c * 9 / 5 + 32 : c + 273.15; }

  function factor(cat, unit) {
    var us = CATS[cat].units;
    for (var i = 0; i < us.length; i++) if (us[i][0] === unit) return us[i][2];
    throw new Error('Unknown unit ' + unit);
  }
  function toBase(cat, unit, v) { return cat === 'temp' ? toC(unit, v) : v * factor(cat, unit); }
  function fromBase(cat, unit, v) { return cat === 'temp' ? fromC(unit, v) : v / factor(cat, unit); }
  function convert(cat, from, to, v) {
    if (cat === 'temp') {
      var c = toC(from, v);
      if (c < -273.15 - 1e-9) throw new Error('Temperature is below absolute zero');
      return fromC(to, c);
    }
    return v * factor(cat, from) / factor(cat, to);
  }
  function opts(cat) { return CATS[cat].units.map(function (u) { return [u[0], u[1]]; }); }
  function label(cat, unit) {
    var us = CATS[cat].units; for (var i = 0; i < us.length; i++) if (us[i][0] === unit) return us[i][1]; return unit;
  }

  GC.Conv = { cats: CATS, convert: convert, toBase: toBase, fromBase: fromBase, opts: opts, label: label };
})(typeof window !== 'undefined' ? window : globalThis);
