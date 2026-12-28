import { highlightSearchTerm } from "./highlight-search-term.js";

// Filters and orders the publication list. Four filters combine: the text box
// (#bibsearch), one theme chip, one venue chip and the "only" toggles (full
// papers, first author). Every chip count is recomputed on each change and
// says how many entries that chip would leave given the other filters.
// Entries are shown grouped by type (the page's own sections, .pubs-by-type)
// or by year (the same entries moved into year groups under .pubs-by-year).
// The state lives in the hash: #theme=key&venue=CHI&only=full,first&view=year,
// or a plain search term or bib key.
document.addEventListener("DOMContentLoaded", function () {
  const input = document.getElementById("bibsearch");
  const filters = document.querySelector(".bib-filters");
  const venueRow = document.querySelector(".bib-venues");
  const venueToggle = document.querySelector(".bib-venue-toggle");
  const viewGroup = document.querySelector(".bib-views");
  const emptyNote = document.querySelector(".bib-empty");
  const byType = document.querySelector(".pubs-by-type");
  const byYear = document.querySelector(".pubs-by-year");
  const ENTRY_SELECTOR = ".bibliography > li, .under-review > li";
  const FULL = ["journal", "conference"];
  const ONLY_KEYS = ["full", "first"];
  const state = { theme: "", venue: "", only: [], view: "type" };

  const entries = () => Array.from(document.querySelectorAll(ENTRY_SELECTOR));
  const dataOf = (li, name) => {
    const el = li.hasAttribute(name) ? li : li.querySelector("[" + name + "]");
    return el ? el.getAttribute(name) : "";
  };
  // What each entry carries, read once from its data attributes. The date is
  // "YYYY-MM"; a bare year sorts to the top of that year, as in the CV.
  const meta = new Map();
  entries().forEach((li) => {
    const d = dataOf(li, "data-date");
    meta.set(li, {
      themes: dataOf(li, "data-themes")
        .split(/[\s,]+/)
        .filter(Boolean),
      venue: dataOf(li, "data-venue"),
      full: FULL.includes(dataOf(li, "data-pubtype")),
      first: dataOf(li, "data-first") === "true",
      date: /^\d{4}$/.test(d) ? d + "-13" : d,
    });
  });
  const chips = {
    theme: Array.from(document.querySelectorAll(".bib-theme")),
    venue: Array.from(document.querySelectorAll(".bib-venue")),
    only: Array.from(document.querySelectorAll(".bib-only")),
  };

  const okTheme = (m, theme) => !theme || m.themes.includes(theme);
  const okVenue = (m, venue) => !venue || m.venue === venue;
  const okOnly = (m, only) => only.every((o) => m[o]);

  // Entries hidden by the text filter; refilled by applySearch.
  let searchHidden = new Set();
  const applySearch = (rawTerm) => {
    searchHidden = new Set();
    const term = rawTerm.toLowerCase();
    if (!term) {
      if (CSS.highlights) CSS.highlights.delete("search");
      return;
    }
    // Special case: the term is a bib entry id (e.g. arrived here from a
    // mentee-page paper chip). The raw key is not part of any entry's visible
    // text, so the plain substring search would otherwise hide everything.
    const idTarget = document.getElementById(rawTerm) || document.getElementById(term);
    const targetLi = idTarget ? idTarget.closest(".bibliography > li") : null;
    if (targetLi) {
      entries().forEach((li) => {
        if (li !== targetLi) searchHidden.add(li);
      });
      return;
    }
    if (CSS.highlights) {
      const nonMatching = highlightSearchTerm({ search: term, selector: ENTRY_SELECTOR });
      (nonMatching || []).forEach((el) => searchHidden.add(el));
    } else {
      // Browser without the CSS Custom Highlight API: plain substring match.
      entries().forEach((li) => {
        if (li.innerText.toLowerCase().indexOf(term) == -1) searchHidden.add(li);
      });
    }
  };

  // Does the entry pass every filter except the one named in `skip`
  // ("theme", "venue", "full", "first" or null)? Counts use the skip so a
  // chip can say what choosing it would leave.
  const passes = (li, skip) => {
    const m = meta.get(li);
    if (searchHidden.has(li)) return false;
    if (skip !== "theme" && !okTheme(m, state.theme)) return false;
    if (skip !== "venue" && !okVenue(m, state.venue)) return false;
    return okOnly(
      m,
      state.only.filter((o) => o !== skip)
    );
  };

  const updateCounts = () => {
    const all = entries();
    // A chip that would leave nothing is switched off rather than dimmed
    // only: an inactive control may sit below the contrast ratio text needs.
    const setCount = (btn, n, pressed) => {
      btn.querySelector(".count").textContent = n;
      btn.disabled = n === 0 && !pressed;
      btn.classList.toggle("is-empty", btn.disabled);
    };
    chips.theme.forEach((btn) => {
      const t = btn.dataset.theme;
      setCount(btn, all.filter((li) => passes(li, "theme") && okTheme(meta.get(li), t)).length, t === state.theme);
    });
    chips.venue.forEach((btn) => {
      const v = btn.dataset.venue;
      setCount(btn, all.filter((li) => passes(li, "venue") && okVenue(meta.get(li), v)).length, v === state.venue);
    });
    chips.only.forEach((btn) => {
      const o = btn.dataset.only;
      setCount(btn, all.filter((li) => passes(li, o) && meta.get(li)[o]).length, state.only.includes(o));
    });
  };

  const hideEmptyGroups = () => {
    // al-folio year groups: h2.bibliography followed by h3 and ol elements.
    document.querySelectorAll("h2.bibliography").forEach(function (element) {
      let iterator = element.nextElementSibling;
      let hideFirstGroupingElement = true;
      while (iterator && iterator.tagName !== "H2") {
        if (iterator.tagName === "OL") {
          const ol = iterator;
          const unloadedSiblings = ol.querySelectorAll(":scope > li.unloaded");
          const totalSiblings = ol.querySelectorAll(":scope > li");
          if (unloadedSiblings.length === totalSiblings.length) {
            ol.previousElementSibling.classList.add("unloaded");
            ol.classList.add("unloaded");
          } else {
            hideFirstGroupingElement = false;
          }
        }
        iterator = iterator.nextElementSibling;
      }
      if (hideFirstGroupingElement) {
        element.classList.add("unloaded");
      }
    });
    // Sections on the publications page: h2.pubtype directly followed by its list.
    document.querySelectorAll("h2.pubtype").forEach((heading) => {
      const list = heading.nextElementSibling;
      if (!list || (list.tagName !== "OL" && list.tagName !== "UL")) return;
      const items = list.querySelectorAll(":scope > li");
      const hidden = list.querySelectorAll(":scope > li.unloaded");
      if (items.length > 0 && hidden.length === items.length) {
        heading.classList.add("unloaded");
        list.classList.add("unloaded");
      }
    });
  };

  // Group headings read "Journal articles <span>2 · peer-reviewed</span>":
  // the number follows the filters, the rest of the label stays.
  const updateGroupCounts = () => {
    document.querySelectorAll("h2.pubtype").forEach((heading) => {
      const span = heading.querySelector("span");
      const list = heading.nextElementSibling;
      if (!span || !list) return;
      if (span.dataset.rest === undefined) span.dataset.rest = span.textContent.replace(/^\s*\d+/, "");
      span.textContent = list.querySelectorAll(":scope > li:not(.unloaded)").length + span.dataset.rest;
    });
  };

  const filterItems = (rawTerm) => {
    document.querySelectorAll(".bibliography, .unloaded").forEach((element) => element.classList.remove("unloaded"));
    applySearch(rawTerm || "");
    const all = entries();
    all.forEach((li) => {
      if (!passes(li, null)) li.classList.add("unloaded");
    });
    hideEmptyGroups();
    updateGroupCounts();
    updateCounts();
    if (emptyNote) emptyNote.hidden = all.some((li) => !li.classList.contains("unloaded"));
  };

  const writeHash = () => {
    const parts = [];
    if (state.theme) parts.push("theme=" + state.theme);
    if (state.venue) parts.push("venue=" + encodeURIComponent(state.venue));
    if (state.only.length) parts.push("only=" + state.only.join(","));
    if (state.view === "year") parts.push("view=year");
    history.replaceState(null, "", parts.length ? "#" + parts.join("&") : window.location.pathname + window.location.search);
  };

  // By year: move every entry into year groups, newest first; by type: move
  // them back to the lists they came from. The Map keeps the original order.
  const home = new Map();
  const setView = (view) => {
    if (!byType || !byYear) view = "type";
    if (view === "year" && state.view !== "year") {
      const lis = entries();
      lis.forEach((li) => home.set(li, li.parentElement));
      const sorted = lis.map((li, i) => ({ li, d: meta.get(li).date, i })).sort((a, b) => (a.d === b.d ? a.i - b.i : a.d < b.d ? 1 : -1));
      byYear.innerHTML = "";
      let year = null;
      let list = null;
      sorted.forEach(({ li, d }) => {
        const y = d.slice(0, 4) || "Undated";
        if (y !== year) {
          year = y;
          const heading = document.createElement("h2");
          heading.className = "pubtype";
          heading.id = "year-" + y;
          heading.append(y + " ");
          heading.appendChild(document.createElement("span"));
          list = document.createElement("ol");
          list.className = "bibliography";
          byYear.append(heading, list);
        }
        list.appendChild(li);
      });
      byYear.querySelectorAll("h2.pubtype").forEach((heading) => {
        heading.querySelector("span").textContent = heading.nextElementSibling.children.length;
      });
      byType.hidden = true;
      byYear.hidden = false;
    } else if (view === "type" && state.view === "year") {
      home.forEach((list, li) => list.appendChild(li));
      home.clear();
      byYear.innerHTML = "";
      byYear.hidden = true;
      byType.hidden = false;
    }
    state.view = view;
  };

  const showVenueRow = (open) => {
    if (!venueRow || !venueToggle) return;
    venueRow.hidden = !open;
    venueToggle.setAttribute("aria-expanded", String(open));
  };

  // Reflect the state in the chips and the view switch.
  const paint = () => {
    chips.theme.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.theme === state.theme)));
    chips.venue.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.venue === state.venue)));
    chips.only.forEach((b) => b.setAttribute("aria-pressed", String(state.only.includes(b.dataset.only))));
    document.querySelectorAll(".bib-view").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.view === state.view)));
    if (venueToggle) {
      // The Venue chip names the active venue, so the choice stays visible
      // when the row is folded away.
      venueToggle.querySelector(".count").textContent = state.venue;
      venueToggle.classList.toggle("has-venue", state.venue !== "");
      if (state.venue) showVenueRow(true);
    }
  };

  const apply = (updateHash) => {
    paint();
    if (updateHash) writeHash();
    filterItems(input.value);
  };

  const validTheme = (t) => (chips.theme.some((b) => b.dataset.theme === t) ? t : "");
  const validVenue = (v) => (chips.venue.some((b) => b.dataset.venue === v && !b.hidden) ? v : "");

  if (filters) {
    // Venues without any entry never show; the rest get live counts.
    chips.venue.forEach((btn) => {
      const v = btn.dataset.venue;
      if (v && !entries().some((li) => meta.get(li).venue === v)) btn.hidden = true;
    });
    // Clicking the active chip again goes back to all.
    chips.theme.forEach((btn) =>
      btn.addEventListener("click", () => {
        state.theme = btn.dataset.theme === state.theme ? "" : btn.dataset.theme;
        apply(true);
      })
    );
    chips.venue.forEach((btn) =>
      btn.addEventListener("click", () => {
        state.venue = btn.dataset.venue === state.venue ? "" : btn.dataset.venue;
        apply(true);
      })
    );
    chips.only.forEach((btn) =>
      btn.addEventListener("click", () => {
        const o = btn.dataset.only;
        state.only = state.only.includes(o) ? state.only.filter((x) => x !== o) : state.only.concat(o);
        apply(true);
      })
    );
    if (venueRow && venueToggle) venueToggle.addEventListener("click", () => showVenueRow(venueRow.hidden));
    filters.hidden = false;
  }
  if (viewGroup) {
    viewGroup.querySelectorAll(".bib-view").forEach((btn) => {
      btn.addEventListener("click", () => {
        setView(btn.dataset.view);
        apply(true);
      });
    });
    viewGroup.hidden = false;
  }
  const reset = document.querySelector(".bib-reset");
  if (reset) {
    reset.addEventListener("click", () => {
      input.value = "";
      state.theme = "";
      state.venue = "";
      state.only = [];
      apply(true);
    });
  }

  const updateFromHash = () => {
    const raw = decodeURIComponent(window.location.hash.substring(1));
    if (raw.includes("=")) {
      const params = new URLSearchParams(raw);
      input.value = "";
      setView(params.get("view") === "year" ? "year" : "type");
      state.theme = validTheme(params.get("theme") || "");
      state.venue = validVenue(params.get("venue") || "");
      state.only = (params.get("only") || "").split(",").filter((o) => ONLY_KEYS.includes(o));
      apply(false);
      return;
    }
    input.value = raw;
    filterItems(raw);
  };

  // Only start filtering once there has been no input for 300 ms.
  let timeoutId;
  input.addEventListener("input", function () {
    clearTimeout(timeoutId);
    const value = this.value;
    timeoutId = setTimeout(() => filterItems(value), 300);
  });

  // PDFs hosted on this site are mirrored by jsDelivr, which stays reachable
  // where GitHub Pages is slow (mainland China). Swap the links for visitors there.
  const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone || "";
  if (/^Asia\/(Shanghai|Chongqing|Harbin|Urumqi)$/.test(timeZone) || /^zh-CN/i.test(navigator.language)) {
    document.querySelectorAll('.publications a[href^="/assets/pdf/"]').forEach((a) => {
      a.href = "https://cdn.jsdelivr.net/gh/haukesand/haukesand.github.io@master" + a.getAttribute("href");
    });
  }

  window.addEventListener("hashchange", updateFromHash);
  updateFromHash();
});
