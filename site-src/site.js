(() => {
  async function showCrossrefCitations() {
    const badges = document.querySelectorAll("[data-crossref-doi]");
    if (!badges.length) return;

    const dois = [...new Set(
      [...badges].map(({ dataset }) => dataset.crossrefDoi.toLowerCase()),
    )].sort();
    const url = new URL("https://api.crossref.org/works");
    url.search = new URLSearchParams({
      filter: dois.map((doi) => `doi:${doi}`).join(","),
      select: "DOI,is-referenced-by-count",
      rows: dois.length,
    });

    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(5000) });
      if (!response.ok) return;

      const { message } = await response.json();
      const counts = new Map(
        message.items.map((work) => [work.DOI.toLowerCase(), work["is-referenced-by-count"]]),
      );
      for (const badge of badges) {
        const count = counts.get(badge.dataset.crossrefDoi.toLowerCase());
        if (!Number.isSafeInteger(count) || count < 1) continue;
        badge.textContent = `${count.toLocaleString("en")} Crossref ${count === 1 ? "citation" : "citations"}`;
        badge.hidden = false;
      }
    } catch {
      // Keep badges hidden when Crossref is unavailable.
    }
  }

  showCrossrefCitations();

  const root = document.documentElement;
  const themeButton = document.querySelector(".theme-toggle");
  const menuButton = document.querySelector(".menu-toggle");
  const nav = document.querySelector(".site-nav");
  function readStoredTheme() {
    try {
      const value = localStorage.getItem("colour-scheme");
      return value === "dark" || value === "light" ? value : null;
    } catch {
      return null;
    }
  }

  function storeTheme(theme) {
    try {
      localStorage.setItem("colour-scheme", theme);
    } catch {
      // Storage can be blocked; the choice then lasts for this page only.
    }
  }

  const storedTheme = readStoredTheme();
  const preferredDark = window.matchMedia("(prefers-color-scheme: dark)").matches;

  function applyTheme(theme) {
    root.dataset.theme = theme;
    const isDark = theme === "dark";
    themeButton?.setAttribute(
      "aria-label",
      isDark ? "Use light colour scheme" : "Use dark colour scheme",
    );
  }

  applyTheme(storedTheme || (preferredDark ? "dark" : "light"));

  themeButton?.addEventListener("click", () => {
    const next = root.dataset.theme === "dark" ? "light" : "dark";
    storeTheme(next);
    applyTheme(next);
  });

  function isMenuOpen() {
    return menuButton?.getAttribute("aria-expanded") === "true";
  }

  function setMenu(open, { returnFocus = false } = {}) {
    if (!menuButton) return;
    menuButton.setAttribute("aria-expanded", String(open));
    if (open) {
      nav?.setAttribute("data-open", "true");
    } else {
      nav?.removeAttribute("data-open");
      if (returnFocus) menuButton.focus();
    }
  }

  menuButton?.addEventListener("click", () => {
    setMenu(!isMenuOpen());
  });

  nav?.addEventListener("click", (event) => {
    if (!event.target.closest("a")) return;
    setMenu(false);
  });

  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape" || !isMenuOpen()) return;
    setMenu(false, { returnFocus: true });
  });

  document.addEventListener("click", (event) => {
    if (!isMenuOpen()) return;
    if (nav?.contains(event.target) || menuButton?.contains(event.target)) return;
    setMenu(false);
  });

  nav?.addEventListener("focusout", (event) => {
    if (!isMenuOpen()) return;
    const next = event.relatedTarget;
    if (!next || nav.contains(next) || menuButton?.contains(next)) return;
    setMenu(false);
  });
})();
