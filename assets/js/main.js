(() => {
  const root = document.documentElement;
  root.classList.add("js");

  /* ---------- Theme (dark default, remembered) ---------- */
  const saved = localStorage.getItem("theme");
  if (saved) root.setAttribute("data-theme", saved);

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  document.addEventListener("DOMContentLoaded", () => {
    /* ---------- Theme toggle ---------- */
    document.getElementById("theme-toggle")?.addEventListener("click", () => {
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

    /* ---------- Lisbon clock + UTC offset ---------- */
    const clock = document.querySelector("[data-clock]");
    if (clock) {
      const tz = "Europe/Lisbon";
      const tick = () => {
        const now = new Date();
        const time = new Intl.DateTimeFormat("en-GB", { timeZone: tz, hour: "2-digit", minute: "2-digit" }).format(now);
        let off = "UTC+0";
        try {
          const part = new Intl.DateTimeFormat("en", { timeZone: tz, timeZoneName: "shortOffset" })
            .formatToParts(now).find((p) => p.type === "timeZoneName").value;   // "GMT" or "GMT+1"
          off = part.replace("GMT", "UTC");
          if (off === "UTC") off = "UTC+0";
        } catch (_) { /* keep fallback */ }
        clock.textContent = `LISBON · ${off} · ${time}`;
      };
      tick();
      setInterval(tick, 30000);
    }

    /* ---------- Count-up stats ---------- */
    const counters = document.querySelectorAll("[data-count]");
    const format = (el, v) => {
      const pad = parseInt(el.dataset.pad || "0", 10);
      el.textContent = String(v).padStart(pad, "0");
    };
    if (counters.length) {
      if (reduceMotion || !("IntersectionObserver" in window)) {
        counters.forEach((el) => format(el, parseInt(el.dataset.count, 10)));
      } else {
        counters.forEach((el) => format(el, 0));
        const animate = (el) => {
          const target = parseInt(el.dataset.count, 10);
          const duration = 1400;
          const start = performance.now();
          const step = (t) => {
            const p = Math.min((t - start) / duration, 1);
            const eased = 1 - Math.pow(1 - p, 3);            // easeOutCubic
            format(el, Math.round(target * eased));
            if (p < 1) requestAnimationFrame(step);
          };
          requestAnimationFrame(step);
        };
        const cio = new IntersectionObserver(
          (entries) => entries.forEach((e) => {
            if (e.isIntersecting) { animate(e.target); cio.unobserve(e.target); }
          }),
          { threshold: 0.6 }
        );
        counters.forEach((el) => cio.observe(el));
      }
    }

    /* ---------- Toolbox diagram (hub + spokes + ring) ---------- */
    const diagram = document.querySelector("[data-diagram]");
    if (diagram) {
      const svg = diagram.querySelector(".diagram-lines");
      const hub = diagram.querySelector(".hub");
      const cards = [...diagram.querySelectorAll(".tool-card")];
      const byId = Object.fromEntries(cards.map((c) => [c.dataset.id, c]));
      // neighbours around the 3×3 grid, clockwise
      const ring = ["languages", "web", "mobile", "cloud", "spoken", "ai", "leadership", "networking"];
      const wide = window.matchMedia("(min-width: 901px)");
      const NS = "http://www.w3.org/2000/svg";

      const box = (el) => {
        const r = el.getBoundingClientRect();
        const b = diagram.getBoundingClientRect();
        const x = r.left - b.left, y = r.top - b.top;
        return { x, y, w: r.width, h: r.height, cx: x + r.width / 2, cy: y + r.height / 2 };
      };
      const addLine = (x1, y1, x2, y2, type, ids) => {
        const l = document.createElementNS(NS, "line");
        l.setAttribute("x1", x1); l.setAttribute("y1", y1);
        l.setAttribute("x2", x2); l.setAttribute("y2", y2);
        l.setAttribute("class", `line ${type}`);
        l.dataset.ids = ids.join(" ");
        svg.appendChild(l);
      };

      const draw = () => {
        const b = diagram.getBoundingClientRect();
        svg.setAttribute("viewBox", `0 0 ${b.width} ${b.height}`);
        svg.innerHTML = "";
        const h = box(hub);

        // spokes: hub → every category (cards sit on top and hide the overlap)
        cards.forEach((c) => {
          const r = box(c);
          addLine(h.cx, h.cy, r.cx, r.cy, "spoke", [c.dataset.id]);
        });

        // ring: category → neighbouring category (desktop grid only)
        if (wide.matches) {
          ring.forEach((id, i) => {
            const nextId = ring[(i + 1) % ring.length];
            const a = box(byId[id]), n = box(byId[nextId]);
            const horizontal = Math.abs(n.cx - a.cx) > Math.abs(n.cy - a.cy);
            if (horizontal) {
              const x1 = n.cx > a.cx ? a.x + a.w : a.x;
              const x2 = n.cx > a.cx ? n.x : n.x + n.w;
              addLine(x1, a.cy, x2, n.cy, "ring", [id, nextId]);
            } else {
              const y1 = n.cy > a.cy ? a.y + a.h : a.y;
              const y2 = n.cy > a.cy ? n.y : n.y + n.h;
              addLine(a.cx, y1, n.cx, y2, "ring", [id, nextId]);
            }
          });
        }
      };

      // hover: highlight a category and everything linked to it
      cards.forEach((c) => {
        const on = () => {
          diagram.classList.add("has-hl");
          c.classList.add("active");
          svg.querySelectorAll(".line").forEach((l) => {
            l.classList.toggle("hl", l.dataset.ids.split(" ").includes(c.dataset.id));
          });
        };
        const off = () => {
          diagram.classList.remove("has-hl");
          c.classList.remove("active");
          svg.querySelectorAll(".line.hl").forEach((l) => l.classList.remove("hl"));
        };
        c.addEventListener("mouseenter", on);
        c.addEventListener("mouseleave", off);
        c.addEventListener("focusin", on);
        c.addEventListener("focusout", off);
        c.setAttribute("tabindex", "0");
      });

      draw();
      if ("ResizeObserver" in window) new ResizeObserver(draw).observe(diagram);
      window.addEventListener("resize", draw);
      window.addEventListener("load", draw);
      document.fonts?.ready.then(draw);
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