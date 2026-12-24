/*
 * Publications page: filter by type, research area and text, and open or close
 * the Abstract and BibTeX panels.
 */
(function () {
  "use strict";

  var list = document.querySelector(".publications");
  if (!list) return;
  var entries = Array.prototype.slice.call(list.querySelectorAll("article.pub"));

  // Wrap each year with its entries, so that the year stays in view only
  // while its own entries scroll past.
  list.querySelectorAll("h2.bibliography").forEach(function (heading) {
    var items = heading.nextElementSibling;
    if (!items || !items.matches("ol.bibliography")) return;
    var group = document.createElement("section");
    group.className = "pub-year";
    heading.parentNode.insertBefore(group, heading);
    group.appendChild(heading);
    group.appendChild(items);
  });

  // Abstract and BibTeX panels
  list.addEventListener("click", function (event) {
    var button = event.target.closest("button.pub-toggle");
    if (!button) return;
    var panel = document.getElementById(button.getAttribute("aria-controls"));
    var open = button.getAttribute("aria-expanded") !== "true";
    button.setAttribute("aria-expanded", String(open));
    panel.hidden = !open;
  });

  // Filters
  var filters = document.querySelector(".pub-filters");
  if (!filters) return;
  var search = filters.querySelector("#bibsearch");
  var status = filters.querySelector(".pub-status");
  var buttons = Array.prototype.slice.call(filters.querySelectorAll("button[data-filter]"));
  var state = { kind: "", topic: "", q: "" };

  function fold(text) {
    // Ignore case and accents, so that "levy" finds "Lévy".
    return text
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase();
  }

  var texts = entries.map(function (entry) {
    var parts = entry.querySelectorAll(".pub-title, .pub-authors, .pub-venue, .pub-note, .pub-abstract");
    return fold(
      Array.prototype.map
        .call(parts, function (node) {
          return node.textContent;
        })
        .join(" ")
        .replace(/\s+/g, " ")
    );
  });

  function apply() {
    var words = fold(state.q).split(/\s+/).filter(Boolean);
    var shown = 0;
    entries.forEach(function (entry, i) {
      var match =
        (!state.kind || entry.dataset.kind === state.kind) &&
        (!state.topic || entry.dataset.topic === state.topic) &&
        words.every(function (word) {
          return texts[i].indexOf(word) !== -1;
        });
      entry.parentElement.hidden = !match;
      if (match) shown++;
    });
    // Hide years that have nothing left to show.
    list.querySelectorAll("h2.bibliography").forEach(function (year) {
      var items = year.nextElementSibling;
      var empty = !items.querySelector(":scope > li:not([hidden])");
      year.hidden = empty;
      items.hidden = empty;
    });
    buttons.forEach(function (button) {
      button.setAttribute("aria-pressed", String(state[button.dataset.filter] === button.dataset.value));
    });
    // The wording comes from the page, in its language.
    status.textContent =
      shown === entries.length ? "" : shown ? status.dataset.shown.replace("{shown}", shown).replace("{total}", entries.length) : status.dataset.none;
  }

  function remember() {
    var params = new URLSearchParams();
    ["kind", "topic", "q"].forEach(function (key) {
      if (state[key]) params.set(key, state[key]);
    });
    var query = params.toString();
    history.replaceState(null, "", window.location.pathname + (query ? "?" + query : "") + window.location.hash);
  }

  buttons.forEach(function (button) {
    var key = button.dataset.filter;
    var value = button.dataset.value;
    if (value) {
      var count = entries.filter(function (entry) {
        return entry.dataset[key] === value;
      }).length;
      var badge = document.createElement("span");
      badge.className = "pub-count";
      badge.textContent = count;
      button.appendChild(badge);
      button.hidden = count === 0;
    }
    button.addEventListener("click", function () {
      // Area buttons toggle off when pressed again.
      state[key] = key === "topic" && state[key] === value ? "" : value;
      apply();
      remember();
    });
  });

  search.addEventListener("input", function () {
    state.q = search.value;
    apply();
    remember();
  });

  var params = new URLSearchParams(window.location.search);
  state.kind = params.get("kind") || "";
  state.topic = params.get("topic") || "";
  state.q = params.get("q") || "";
  search.value = state.q;
  filters.hidden = false;
  apply();

  // Links from the home page point at one entry: highlight it.
  var target = window.location.hash && document.getElementById(decodeURIComponent(window.location.hash.slice(1)));
  if (target && target.classList.contains("pub")) {
    target.classList.add("is-target");
    var abstract = target.querySelector('button.pub-toggle[aria-controls^="abstract-"]');
    if (abstract) abstract.click();
    target.scrollIntoView({ block: "start" });
  }
})();
