(() => {
  const root = document.documentElement;
  root.classList.add("js");

  /* ---------- Theme (dark default, remembered) ---------- */
  const saved = localStorage.getItem("theme");
  if (saved) root.setAttribute("data-theme", saved);

  document.addEventListener("DOMContentLoaded", () => {
    const themeBtn = document.getElementById("theme-toggle");
    themeBtn?.addEventListener("click", () => {
      const next = root.getAttribute("data-theme") === "light" ? "dark" : "light";
      root.setAttribute("data-theme", next);
      localStorage.setItem("theme", next);
    });

    /* ---------- Mobile menu ---------- */
    const menuBtn = document.getElementById("menu-toggle");
    const links = document.getElementById("nav-links");
    menuBtn?.addEventListener("click", () => {
      const open = links.classList.toggle("open");
      menuBtn.setAttribute("aria-expanded", String(open));
    });
    links?.querySelectorAll("a").forEach((a) =>
      a.addEventListener("click", () => {
        links.classList.remove("open");
        menuBtn?.setAttribute("aria-expanded", "false");
      })
    );

    /* ---------- Footer year ---------- */
    const year = document.getElementById("year");
    if (year) year.textContent = new Date().getFullYear();

    /* ---------- Scroll reveal ---------- */
    const items = document.querySelectorAll(".reveal");
    if ("IntersectionObserver" in window) {
      const io = new IntersectionObserver(
        (entries) => entries.forEach((e) => {
          if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
        }),
        { threshold: 0.12 }
      );
      items.forEach((el) => io.observe(el));
    } else {
      items.forEach((el) => el.classList.add("in"));
    }

    /* ---------- Testimonial stack carousel ---------- */
    const carousel = document.querySelector("[data-carousel]");
    if (carousel) {
      const cards = [...carousel.querySelectorAll(".t-card")];
      const n = cards.length;
      const cur = carousel.querySelector("[data-current]");
      const tot = carousel.querySelector("[data-total]");
      let i = 0;

      const render = () => {
        cards.forEach((card, idx) => {
          const d = (idx - i + n) % n;           // 0 = front, 1.. = stacked behind
          card.style.setProperty("--d", Math.min(d, 3));
          card.dataset.active = String(d === 0);
          card.setAttribute("aria-hidden", String(d !== 0));
        });
        if (cur) cur.textContent = i + 1;
        if (tot) tot.textContent = n;
      };
      const go = (step) => { i = (i + step + n) % n; render(); };

      carousel.querySelector(".next")?.addEventListener("click", () => go(1));
      carousel.querySelector(".prev")?.addEventListener("click", () => go(-1));
      carousel.setAttribute("tabindex", "0");
      carousel.addEventListener("keydown", (e) => {
        if (e.key === "ArrowRight") go(1);
        if (e.key === "ArrowLeft") go(-1);
      });

      // basic swipe support
      let x0 = null;
      carousel.addEventListener("touchstart", (e) => (x0 = e.touches[0].clientX), { passive: true });
      carousel.addEventListener("touchend", (e) => {
        if (x0 === null) return;
        const dx = e.changedTouches[0].clientX - x0;
        if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1);
        x0 = null;
      });

      render();
    }
  });
})();