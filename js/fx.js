/* AIO — extra motion: scroll progress, soft cursor ring, magnetic buttons, title wipes, portrait parallax.
   Visual only; skipped for reduced-motion visitors and touch cursors. */
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const fine = matchMedia("(hover: hover) and (pointer: fine)").matches;
if (!reduce) {
  document.documentElement.classList.add("fx");
  const bar = document.createElement("div"); bar.className = "fx-bar"; bar.setAttribute("aria-hidden", "true"); document.body.append(bar);
  const photo = () => document.querySelector(".about-photo img");
  let tick = false;
  const onScroll = () => { if (tick) return; tick = true; requestAnimationFrame(() => {
    tick = false; const h = document.documentElement, m = h.scrollHeight - h.clientHeight;
    bar.style.transform = `scaleX(${m > 0 ? h.scrollTop / m : 0})`;
    const p = photo(); if (p) { const r = p.parentElement.getBoundingClientRect(); const k = (r.top + r.height / 2 - innerHeight / 2) / innerHeight; p.style.transform = `translateY(${(k * -28).toFixed(1)}px) scale(1.08)`; }
  }); };
  addEventListener("scroll", onScroll, { passive: true }); onScroll();

  // title wipes: the title is revealed with a clip-path wipe when its row scrolls into view
  // (the parent is observed, because a fully clipped element never counts as visible)
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.querySelector(".wipe")?.classList.add("wipe-in"); io.unobserve(e.target); } }), { threshold: 0.2 });
  document.querySelectorAll(".sec-title, .contact-title").forEach((el) => { el.classList.add("wipe"); io.observe(el.parentElement); });

  if (fine) {
    const ring = document.createElement("div"); ring.className = "fx-ring"; ring.setAttribute("aria-hidden", "true"); document.body.append(ring);
    let x = -100, y = -100, rx = x, ry = y;
    addEventListener("pointermove", (e) => { x = e.clientX; y = e.clientY; ring.style.opacity = "1"; }, { passive: true });
    document.addEventListener("pointerleave", () => (ring.style.opacity = "0"));
    (function loop() { rx += (x - rx) * 0.18; ry += (y - ry) * 0.18; ring.style.transform = `translate(${rx - 20}px,${ry - 20}px)`; requestAnimationFrame(loop); })();
    document.addEventListener("pointerover", (e) => ring.classList.toggle("big", !!e.target.closest("a, button, .card, .service, .chip, input, select, textarea")));
    // magnetic buttons
    document.addEventListener("pointermove", (e) => { const b = e.target.closest(".btn"); if (!b) return; const r = b.getBoundingClientRect(); b.style.transform = `translate(${((e.clientX - r.left - r.width / 2) * 0.14).toFixed(1)}px,${((e.clientY - r.top - r.height / 2) * 0.22).toFixed(1)}px)`; }, { passive: true });
    document.addEventListener("pointerout", (e) => { const b = e.target.closest(".btn"); if (b && !b.contains(e.relatedTarget)) b.style.transform = ""; });
  }
}
