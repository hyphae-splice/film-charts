var Plotly = require('plotly.js/lib/core');
Plotly.register([require('plotly.js/lib/bar'),require('plotly.js/lib/choropleth'),require('plotly.js/lib/treemap'),require('plotly.js/lib/scatter3d')]);
module.exports = Plotly;

window.Plotly = module.exports;
