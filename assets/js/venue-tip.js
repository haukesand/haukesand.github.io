// Hover cards for the venue badges and venue chips. Any element with
// data-tip-name (and optionally data-tip-kind, data-tip-meta) gets one: it
// opens at once on hover or keyboard focus, below the element, and closes on
// leave, blur or Escape. On touch screens, where there is no hover, the first
// tap on a badge link opens the card and the second tap follows the link.
(function () {
  const SELECTOR = "[data-tip-name]";
  if (!document.querySelector(SELECTOR)) return;

  const tip = document.createElement("div");
  tip.className = "venue-tip";
  tip.id = "venue-tip";
  tip.setAttribute("role", "tooltip");
  document.body.appendChild(tip);

  let current = null;
  let hideTimer = null;

  const describe = (el, on) => {
    const target = el.matches("a, button, [tabindex]") ? el : el.querySelector("a, button") || el;
    if (on) target.setAttribute("aria-describedby", tip.id);
    else target.removeAttribute("aria-describedby");
  };

  const fill = (el) => {
    tip.textContent = "";
    const add = (cls, text) => {
      if (!text) return;
      const node = document.createElement("span");
      node.className = cls;
      node.textContent = text;
      tip.appendChild(node);
    };
    add("tip-name", el.dataset.tipName);
    add("tip-kind", el.dataset.tipKind);
    add("tip-meta", el.dataset.tipMeta);
  };

  const place = (el) => {
    const r = el.getBoundingClientRect();
    const gap = 6;
    const margin = 8;
    tip.style.left = "0px";
    tip.style.top = "0px";
    const w = tip.offsetWidth;
    const h = tip.offsetHeight;
    let left = r.left;
    if (left + w > window.innerWidth - margin) left = Math.max(margin, window.innerWidth - margin - w);
    let top = r.bottom + gap;
    if (top + h > window.innerHeight - margin && r.top - gap - h > margin) top = r.top - gap - h;
    tip.style.left = Math.round(left + window.scrollX) + "px";
    tip.style.top = Math.round(top + window.scrollY) + "px";
  };

  const show = (el) => {
    clearTimeout(hideTimer);
    if (current && current !== el) describe(current, false);
    current = el;
    fill(el);
    describe(el, true);
    tip.classList.add("is-visible");
    place(el);
  };

  const hide = () => {
    tapped = null;
    if (!current) return;
    describe(current, false);
    current = null;
    tip.classList.remove("is-visible");
  };

  // A short grace period so moving from the badge onto the card does not flicker.
  const hideSoon = () => {
    clearTimeout(hideTimer);
    hideTimer = setTimeout(hide, 60);
  };

  // Touch browsers fire emulated hover events before the tap's click, so the
  // card is already open when the click arrives; remember which element was
  // tapped to tell a first tap from a second.
  const noHover = window.matchMedia("(hover: none)").matches;
  let tapped = null;

  document.addEventListener("mouseover", (e) => {
    const el = e.target.closest(SELECTOR);
    if (el) show(el);
    else if (!tip.contains(e.target)) hideSoon();
  });
  document.addEventListener("mouseout", (e) => {
    const el = e.target.closest(SELECTOR);
    if (el && !el.contains(e.relatedTarget)) hideSoon();
  });
  document.addEventListener("focusin", (e) => {
    const el = e.target.closest(SELECTOR);
    if (el) show(el);
  });
  document.addEventListener("focusout", (e) => {
    const el = e.target.closest(SELECTOR);
    if (el && !el.contains(e.relatedTarget)) hide();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") hide();
  });
  document.addEventListener(
    "click",
    (e) => {
      const el = e.target.closest(SELECTOR);
      if (!el) {
        hide();
        return;
      }
      // Touch: first tap opens the card, second tap follows the link.
      if (noHover && el.querySelector("a") && tapped !== el) {
        e.preventDefault();
        show(el);
        tapped = el;
      }
    },
    true
  );
  window.addEventListener("scroll", () => current && place(current), { passive: true });
  window.addEventListener("resize", () => current && place(current));
})();
