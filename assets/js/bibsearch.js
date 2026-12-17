import { highlightSearchTerm } from "./highlight-search-term.js";

// Filters and orders the publication list. Entries can be filtered by text
// (the #bibsearch input), by theme chip (.bib-themes) and by venue chip
// (.bib-venues, a row the Venue chip opens), combined, and shown grouped by
// type (the page's own sections, .pubs-by-type) or by year (the same entries
// moved into year groups under .pubs-by-year). The state lives in the hash:
// #theme=key&venue=CHI&view=year, or a plain search term or bib key.
document.addEventListener("DOMContentLoaded", function () {
  const input = document.getElementById("bibsearch");
  const themeNav = document.querySelector(".bib-themes");
  const venueRow = document.querySelector(".bib-venues");
  const venueToggle = themeNav ? themeNav.querySelector(".bib-venue-toggle") : null;
  const viewGroup = document.querySelector(".bib-views");
  const byType = document.querySelector(".pubs-by-type");
  const byYear = document.querySelector(".pubs-by-year");
  const ENTRY_SELECTOR = ".bibliography > li, .under-review > li";
  let activeTheme = "";
  let activeVenue = "";
  let activeView = "type";

  const entries = () => Array.from(document.querySelectorAll(ENTRY_SELECTOR));
  const dataOf = (li, name) => {
    const el = li.hasAttribute(name) ? li : li.querySelector("[" + name + "]");
    return el ? el.getAttribute(name) : "";
  };
  const themesOf = (li) =>
    dataOf(li, "data-themes")
      .split(/[\s,]+/)
      .filter(Boolean);
  // The venue family from _data/venues.yml; under-review items have none.
  const venueOf = (li) => dataOf(li, "data-venue");
  // "YYYY-MM"; a bare year sorts to the top of that year, as in the CV.
  const dateOf = (li) => {
    const d = dataOf(li, "data-date");
    return /^\d{4}$/.test(d) ? d + "-13" : d;
  };

  // Text pass: hide entries whose text does not contain the search term.
  const applySearch = (rawTerm) => {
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
        if (li !== targetLi) li.classList.add("unloaded");
      });
      return;
    }
    if (CSS.highlights) {
      const nonMatching = highlightSearchTerm({ search: term, selector: ENTRY_SELECTOR });
      (nonMatching || []).forEach((el) => el.classList.add("unloaded"));
    } else {
      // Browser without the CSS Custom Highlight API: plain substring match.
      entries().forEach((li) => {
        if (li.innerText.toLowerCase().indexOf(term) == -1) li.classList.add("unloaded");
      });
    }
  };

  // Theme pass: hide entries that do not carry the active theme.
  const applyTheme = () => {
    if (!activeTheme) return;
    entries().forEach((li) => {
      if (!themesOf(li).includes(activeTheme)) li.classList.add("unloaded");
    });
  };

  // Venue pass: hide entries that are not at the active venue family.
  const applyVenue = () => {
    if (!activeVenue) return;
    entries().forEach((li) => {
      if (venueOf(li) !== activeVenue) li.classList.add("unloaded");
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

  const filterItems = (rawTerm) => {
    document.querySelectorAll(".bibliography, .unloaded").forEach((element) => element.classList.remove("unloaded"));
    applySearch(rawTerm || "");
    applyTheme();
    applyVenue();
    hideEmptyGroups();
  };

  const writeHash = () => {
    const parts = [];
    if (activeTheme) parts.push("theme=" + activeTheme);
    if (activeVenue) parts.push("venue=" + encodeURIComponent(activeVenue));
    if (activeView === "year") parts.push("view=year");
    history.replaceState(null, "", parts.length ? "#" + parts.join("&") : window.location.pathname + window.location.search);
  };

  // By year: move every entry into year groups, newest first; by type: move
  // them back to the lists they came from. The Map keeps the original order.
  const home = new Map();
  const setView = (view) => {
    if (!byType || !byYear) view = "type";
    if (view === "year" && activeView !== "year") {
      const lis = entries();
      lis.forEach((li) => home.set(li, li.parentElement));
      const sorted = lis.map((li, i) => ({ li, d: dateOf(li), i })).sort((a, b) => (a.d === b.d ? a.i - b.i : a.d < b.d ? 1 : -1));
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
    } else if (view === "type" && activeView === "year") {
      home.forEach((list, li) => list.appendChild(li));
      home.clear();
      byYear.innerHTML = "";
      byYear.hidden = true;
      byType.hidden = false;
    }
    activeView = view;
    document.querySelectorAll(".bib-view").forEach((btn) => {
      btn.setAttribute("aria-pressed", String(btn.dataset.view === view));
    });
  };

  const setTheme = (theme, updateHash) => {
    if (!themeNav || !Array.from(themeNav.querySelectorAll(".bib-theme[data-theme]")).some((b) => b.dataset.theme === theme)) theme = "";
    activeTheme = theme;
    if (themeNav) {
      themeNav.querySelectorAll(".bib-theme[data-theme]").forEach((btn) => {
        btn.setAttribute("aria-pressed", String(btn.dataset.theme === theme));
      });
    }
    if (updateHash) writeHash();
    filterItems(input.value);
  };

  const showVenueRow = (open) => {
    if (!venueRow || !venueToggle) return;
    venueRow.hidden = !open;
    venueToggle.setAttribute("aria-expanded", String(open));
  };

  const setVenue = (venue, updateHash) => {
    if (!venueRow || !Array.from(venueRow.querySelectorAll(".bib-venue")).some((b) => b.dataset.venue === venue && !b.hidden)) venue = "";
    activeVenue = venue;
    if (venueRow) {
      venueRow.querySelectorAll(".bib-venue").forEach((btn) => {
        btn.setAttribute("aria-pressed", String(btn.dataset.venue === venue));
      });
    }
    if (venueToggle) {
      // The Venue chip names the active venue, so the choice stays visible
      // when the row is folded away.
      venueToggle.querySelector(".count").textContent = venue;
      venueToggle.classList.toggle("has-venue", venue !== "");
      if (venue) showVenueRow(true);
    }
    if (updateHash) writeHash();
    filterItems(input.value);
  };

  if (themeNav) {
    const counts = {};
    const venueCounts = {};
    entries().forEach((li) => {
      themesOf(li).forEach((t) => {
        counts[t] = (counts[t] || 0) + 1;
      });
      const v = venueOf(li);
      if (v) venueCounts[v] = (venueCounts[v] || 0) + 1;
    });
    themeNav.querySelectorAll(".bib-theme[data-theme]").forEach((btn) => {
      const count = btn.querySelector(".count");
      if (count && btn.dataset.theme) count.textContent = counts[btn.dataset.theme] || 0;
      // Clicking the active chip again goes back to all.
      btn.addEventListener("click", () => setTheme(btn.dataset.theme === activeTheme ? "" : btn.dataset.theme, true));
    });
    if (venueRow && venueToggle) {
      venueRow.querySelectorAll(".bib-venue").forEach((btn) => {
        const n = venueCounts[btn.dataset.venue] || 0;
        btn.querySelector(".count").textContent = n;
        btn.hidden = n === 0;
        btn.addEventListener("click", () => setVenue(btn.dataset.venue === activeVenue ? "" : btn.dataset.venue, true));
      });
      venueToggle.addEventListener("click", () => showVenueRow(venueRow.hidden));
    }
    themeNav.hidden = false;
  }
  if (viewGroup) {
    viewGroup.querySelectorAll(".bib-view").forEach((btn) => {
      btn.addEventListener("click", () => {
        setView(btn.dataset.view);
        writeHash();
        filterItems(input.value);
      });
    });
    viewGroup.hidden = false;
  }

  const updateFromHash = () => {
    const raw = decodeURIComponent(window.location.hash.substring(1));
    if (raw.includes("=")) {
      const params = new URLSearchParams(raw);
      input.value = "";
      setView(params.get("view") === "year" ? "year" : "type");
      activeTheme = "";
      setVenue(params.get("venue") || "", false);
      setTheme(params.get("theme") || "", false);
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
