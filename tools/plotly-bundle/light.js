var Plotly = require('plotly.js/lib/core');
Plotly.register([require('plotly.js/lib/bar'),require('plotly.js/lib/choropleth'),require('plotly.js/lib/treemap')]);
window.Plotly = module.exports = Plotly;
