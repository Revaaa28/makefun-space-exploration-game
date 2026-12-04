// economy.js — the voyage's numbers: what a survey pays, what a unit of
// cargo is worth in science and credits, and the tanks' sizes. Science is
// never typed anywhere: scienceOf recomputes it from what was actually
// surveyed, extracted and found, so every printed figure agrees.
var SV = window.SV || (window.SV = {});

SV.Economy = (function () {
  var SCIENCE_PER_SURVEY = 150;
  var SCIENCE_PER_UNIT = 2;
  var RELIC_BONUS = 500;
  var ANOMALY_BONUS = 300;
  var SALE_PRICE = 4;      // credits per unit of cargo, at Aurelia
  var SURVEY_BOUNTY = 150; // credits per completed survey
  var FUEL_MAX = 100;
  var CARGO_MAX = 500;
  var FUEL_PER_LEG = 12;

  var FORMULA = 'Science = 150 x survey + 2 x unit extracted + 500 relic + 300 anomaly';

  function scienceOf(g) {
    var s = SCIENCE_PER_SURVEY * g.surveyed.length + SCIENCE_PER_UNIT * g.extractedUnits;
    if (g.relicFound) s += RELIC_BONUS;
    if (g.anomalyFound) s += ANOMALY_BONUS;
    return s;
  }

  // A survey is paid once per planet: its bounty in credits, and the
  // planet joins the surveyed list the science formula counts.
  function addSurvey(g, planetId) {
    if (g.surveyed.indexOf(planetId) !== -1) return false;
    g.surveyed.push(planetId);
    g.credits += SURVEY_BOUNTY;
    g.science = scienceOf(g);
    return true;
  }

  function burnFuel(g) {
    g.fuel = Math.max(0, g.fuel - FUEL_PER_LEG);
  }

  function refuel(g) {
    g.fuel = FUEL_MAX;
  }

  return {
    SCIENCE_PER_SURVEY: SCIENCE_PER_SURVEY,
    SCIENCE_PER_UNIT: SCIENCE_PER_UNIT,
    RELIC_BONUS: RELIC_BONUS,
    ANOMALY_BONUS: ANOMALY_BONUS,
    SALE_PRICE: SALE_PRICE,
    SURVEY_BOUNTY: SURVEY_BOUNTY,
    FUEL_MAX: FUEL_MAX,
    CARGO_MAX: CARGO_MAX,
    FUEL_PER_LEG: FUEL_PER_LEG,
    FORMULA: FORMULA,
    scienceOf: scienceOf,
    addSurvey: addSurvey,
    burnFuel: burnFuel,
    refuel: refuel
  };
})();
