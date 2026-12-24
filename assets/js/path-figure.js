/*
 * Home page figure: one Cox-Ingersoll-Ross path
 *
 *   dX_t = kappa (theta - X_t) dt + sigma sqrt(X_t) dW_t
 *
 * simulated by the Euler scheme (full truncation) on a coarse grid and on a
 * fine grid. Both grids use the same Brownian motion: the coarse increments
 * are sums of the fine ones, which is the coupling used in multilevel
 * Monte Carlo.
 */
(function (root) {
  "use strict";

  var MODEL = { kappa: 1.2, theta: 1, sigma: 0.55, x0: 1.6, horizon: 6 };
  var FINEST = 2048;
  var COARSE = 8;
  var WIDTH = 1000;
  var HEIGHT = 240;

  // Small seeded generator (mulberry32) so that a given seed gives a given path.
  function rng(seed) {
    var a = seed >>> 0;
    return function () {
      a = (a + 0x6d2b79f5) >>> 0;
      var t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // Brownian increments on the finest grid (Box-Muller).
  function brownianIncrements(seed) {
    var random = rng(seed);
    var sd = Math.sqrt(MODEL.horizon / FINEST);
    var dW = new Array(FINEST);
    for (var i = 0; i < FINEST; i += 2) {
      var r = Math.sqrt(-2 * Math.log(1 - random()));
      var phi = 2 * Math.PI * random();
      dW[i] = sd * r * Math.cos(phi);
      dW[i + 1] = sd * r * Math.sin(phi);
    }
    return dW;
  }

  // Euler scheme with `steps` time steps driven by the finest increments.
  function euler(dW, steps) {
    var block = FINEST / steps;
    var h = MODEL.horizon / steps;
    var x = new Array(steps + 1);
    x[0] = MODEL.x0;
    for (var k = 0; k < steps; k++) {
      var increment = 0;
      for (var j = k * block; j < (k + 1) * block; j++) increment += dW[j];
      var positive = Math.max(x[k], 0);
      x[k + 1] = x[k] + MODEL.kappa * (MODEL.theta - positive) * h + MODEL.sigma * Math.sqrt(positive) * increment;
    }
    return x;
  }

  // Vertical range shared by all grids of one sample, so the view never jumps.
  function frame(dW) {
    var lo = MODEL.theta;
    var hi = MODEL.theta;
    [COARSE, 32, 128, 512, FINEST].forEach(function (steps) {
      euler(dW, steps).forEach(function (v) {
        if (v < lo) lo = v;
        if (v > hi) hi = v;
      });
    });
    var pad = 0.08 * (hi - lo);
    return { lo: lo - pad, hi: hi + pad };
  }

  function toY(v, f) {
    return HEIGHT - ((v - f.lo) / (f.hi - f.lo)) * HEIGHT;
  }

  function pathData(x, f) {
    var steps = x.length - 1;
    var d = "";
    for (var k = 0; k <= steps; k++) {
      d += (k ? "L" : "M") + ((k / steps) * WIDTH).toFixed(1) + " " + toY(x[k], f).toFixed(1);
    }
    return d;
  }

  // Zero-length segments with round caps draw dots that do not stretch.
  function dotData(x, f) {
    var steps = x.length - 1;
    var d = "";
    for (var k = 0; k <= steps; k++) {
      d += "M" + ((k / steps) * WIDTH).toFixed(1) + " " + toY(x[k], f).toFixed(1) + "h0";
    }
    return d;
  }

  function draw(seed, fineSteps) {
    var dW = brownianIncrements(seed);
    var f = frame(dW);
    var coarse = euler(dW, COARSE);
    return {
      mean: toY(MODEL.theta, f),
      coarse: pathData(coarse, f),
      dots: dotData(coarse, f),
      fine: pathData(euler(dW, fineSteps), f),
      height: HEIGHT,
    };
  }

  root.PathFigure = { draw: draw };

  if (typeof document === "undefined") return;

  function setup(figure) {
    var seed = Number(figure.dataset.seed);
    var steps = Number(figure.dataset.steps);
    var parts = {
      mean: figure.querySelector(".paths-mean"),
      coarse: figure.querySelector(".paths-coarse"),
      dots: figure.querySelector(".paths-dots"),
      fine: figure.querySelector(".paths-fine"),
      theta: figure.querySelector(".paths-theta"),
      output: figure.querySelectorAll("[data-fine-steps]"),
    };
    var buttons = figure.querySelectorAll("button[data-steps]");
    var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

    function render(replay) {
      var s = draw(seed, steps);
      parts.coarse.setAttribute("d", s.coarse);
      parts.dots.setAttribute("d", s.dots);
      parts.fine.setAttribute("d", s.fine);
      parts.mean.setAttribute("y1", s.mean.toFixed(1));
      parts.mean.setAttribute("y2", s.mean.toFixed(1));
      parts.theta.style.top = (100 * s.mean) / s.height + "%";
      parts.output.forEach(function (node) {
        node.textContent = steps;
      });
      buttons.forEach(function (b) {
        b.setAttribute("aria-pressed", String(Number(b.dataset.steps) === steps));
      });
      if (replay && !reduceMotion.matches) {
        // Restart the left-to-right reveal of the paths.
        figure.classList.remove("is-drawing");
        void figure.offsetWidth;
        figure.classList.add("is-drawing");
      }
    }

    buttons.forEach(function (button) {
      button.addEventListener("click", function () {
        steps = Number(button.dataset.steps);
        render(true);
      });
    });
    figure.querySelector("[data-new-path]").addEventListener("click", function () {
      seed = Math.floor(Math.random() * 1e9);
      render(true);
    });
    figure.querySelector(".paths-controls").hidden = false;
    if (!reduceMotion.matches) figure.classList.add("is-drawing");
  }

  document.querySelectorAll("figure.paths").forEach(setup);
})(typeof window === "undefined" ? globalThis : window);
