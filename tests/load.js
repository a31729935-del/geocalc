/* Loads GeoCalc modules into globalThis (Node) in the same order as index.html */
const path = require('path'), root = path.join(__dirname, '..', 'js');
globalThis.GC = {};
['calculator', 'converter', 'statistics', 'history', 'charts', 'geography', 'geography2', 'class12', 'engine', 'learn', 'translations'].forEach(function (m) {
  try { require(path.join(root, m + '.js')); } catch (e) { if (e.code === 'MODULE_NOT_FOUND' && /translations/.test(e.message)) return; throw e; }
});
GC.settings = { lang: 'en', theme: 'auto', precision: 4, notation: 'normal', angle: 'deg' };
module.exports = GC;
