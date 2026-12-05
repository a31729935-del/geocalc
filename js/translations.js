/* GeoCalc – centralized translation system.
   English text is the key. Each entry is [english, bengali, hindi].
   GC.t(key, args…) returns the string in the current language (English fallback) and replaces {0}, {1}… */
(function (root) {
  'use strict';
  var GC = root.GC = root.GC || {};
  var D = {};
  GC.LANGS = [['en', 'English'], ['bn', 'বাংলা'], ['hi', 'हिन्दी']];

  GC.addTr = function (list) {
    list.forEach(function (e) { D[e[0]] = { bn: e[1], hi: e[2] }; });
  };
  GC.t = function (key) {
    var lang = (GC.settings && GC.settings.lang) || 'en', s = key;
    if (lang !== 'en' && D[key] && D[key][lang]) s = D[key][lang];
    if (arguments.length > 1) {
      var a = [].slice.call(arguments, 1);
      s = s.replace(/\{(\d+)\}/g, function (m, i) { return a[+i] != null ? a[+i] : m; });
    }
    return s;
  };
  GC.hasTr = function (key, lang) { return !!(D[key] && D[key][lang]); };
  GC.trCount = function () { return Object.keys(D).length; };
})(typeof window !== 'undefined' ? window : globalThis);
