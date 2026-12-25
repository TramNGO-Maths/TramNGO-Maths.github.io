// World map of visits on the home page. The counts are read from the list that Jekyll
// writes under the map; the country outlines are fetched when the map nears the screen.
(() => {
  const map = document.querySelector(".visitors-map");
  if (!map) return;
  const section = map.closest(".visitors");
  const number = new Intl.NumberFormat(document.documentElement.lang || "en");

  const countries = new Map();
  for (const item of section.querySelectorAll("li[data-code]")) {
    const name = item.querySelector(".visitors-country").textContent.trim();
    countries.set(item.dataset.code, { name, count: Number(item.dataset.count) });
  }
  for (const element of section.querySelectorAll("[data-number]")) {
    element.textContent = number.format(Number(element.dataset.number));
  }

  // The same steps as the legend in _includes/visitor_map.liquid.
  const level = (count) => (count >= 100 ? "is-level-4" : count >= 20 ? "is-level-3" : count >= 5 ? "is-level-2" : "is-level-1");

  const tip = document.createElement("p");
  tip.className = "visitors-tip";
  tip.hidden = true;

  const hideTip = () => {
    tip.hidden = true;
  };

  // The dots standing for small countries, as [code, x, y] in the units of the drawing.
  const dots = [];
  let drawingWidth = 1;

  // A dot is tiny, above all under a finger, so a pointer close to it counts.
  const codeAt = (event, box) => {
    const scale = box.width / drawingWidth;
    const reach = event.pointerType === "mouse" ? 5 : 16;
    const x = event.clientX - box.left;
    const y = event.clientY - box.top;
    const dot = dots.find(([, dotX, dotY]) => Math.hypot(x - dotX * scale, y - dotY * scale) <= reach);
    return dot ? dot[0] : event.target.dataset?.code;
  };

  const showTip = (event) => {
    const box = map.getBoundingClientRect();
    const country = countries.get(codeAt(event, box));
    if (!country) return hideTip();
    const unit = country.count === 1 ? map.dataset.visit : map.dataset.visits;
    tip.textContent = `${country.name}, ${number.format(country.count)} ${unit}`;
    tip.hidden = false;
    // Above the pointer, without leaving the map on either side.
    const half = tip.offsetWidth / 2;
    tip.style.left = `${Math.min(Math.max(event.clientX - box.left, half), box.width - half)}px`;
    tip.style.top = `${event.clientY - box.top}px`;
  };

  const draw = ({ viewBox, shapes, points }) => {
    const namespace = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(namespace, "svg");
    svg.setAttribute("viewBox", viewBox);
    drawingWidth = Number(viewBox.split(" ")[2]);
    svg.setAttribute("role", "img");
    svg.setAttribute("aria-label", map.dataset.label);
    const add = (d, code, kind) => {
      const path = document.createElementNS(namespace, "path");
      path.setAttribute("d", d);
      path.setAttribute("class", kind);
      if (countries.has(code)) {
        path.dataset.code = code;
        path.classList.add(level(countries.get(code).count));
      }
      svg.append(path);
    };
    for (const [code, d] of shapes) add(d, code, "visitors-land");
    // Countries too small to have an outline get a dot once someone has visited from there.
    for (const [code, [x, y]] of Object.entries(points)) {
      if (!countries.has(code)) continue;
      add(`M${x} ${y}h0.01`, code, "visitors-dot");
      dots.push([code, x, y]);
    }
    map.append(svg, tip);
    map.addEventListener("pointermove", showTip);
    map.addEventListener("click", showTip);
    map.addEventListener("pointerleave", (event) => {
      // A finger "leaves" as soon as it is lifted; keep the label until the next tap.
      if (event.pointerType === "mouse") hideTip();
    });
    document.addEventListener("click", (event) => {
      if (!map.contains(event.target)) hideTip();
    });
  };

  const load = () =>
    fetch(map.dataset.map)
      .then((response) => (response.ok ? response.json() : Promise.reject(new Error(response.status))))
      .then(draw)
      .catch(() => {
        // The list below the map already says everything.
        map.hidden = true;
        section.querySelector(".visitors-legend").hidden = true;
      });

  if (!("IntersectionObserver" in window)) return load();
  const observer = new IntersectionObserver(
    (entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        observer.disconnect();
        load();
      }
    },
    { rootMargin: "400px" }
  );
  observer.observe(map);
})();
