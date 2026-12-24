/*
 * EN / FR switch: carry the current filters and anchor over to the other
 * version of the page.
 */
(function () {
  "use strict";

  document.querySelectorAll("a[data-lang-switch]").forEach(function (link) {
    var page = link.getAttribute("href");
    function carry() {
      link.setAttribute("href", page + window.location.search + window.location.hash);
    }
    ["pointerdown", "focus", "click"].forEach(function (type) {
      link.addEventListener(type, carry);
    });
  });
})();
