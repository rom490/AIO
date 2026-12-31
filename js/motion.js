/* AIO — premium motion layer: Lenis smooth scroll + GSAP/ScrollTrigger.
   Everything here is progressive enhancement: with reduced motion, or if a library fails to load,
   the original CSS animations and the native scroll stay in place. */
const root = document.documentElement;
const fail = () => { root.classList.remove("gsap"); document.querySelector(".fx-wipe")?.remove(); };
const fine = matchMedia("(hover: hover) and (pointer: fine)").matches;

function init() {
  const { gsap, ScrollTrigger, Lenis } = window;
  gsap.registerPlugin(ScrollTrigger);
  gsap.defaults({ ease: "power3.out" });
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];

  /* ---------- Smooth scroll (Lenis) driven by the GSAP ticker ---------- */
  const lenis = new Lenis({ duration: 1.15, easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)), smoothWheel: true });
  root.classList.add("lenis");
  lenis.on("scroll", ScrollTrigger.update);
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
  // pause scrolling while the mobile menu or a project is open
  new MutationObserver(() => { document.body.classList.contains("menu-open") || document.body.classList.contains("no-scroll") ? lenis.stop() : lenis.start(); })
    .observe(document.body, { attributes: true, attributeFilter: ["class"] });

  /* ---------- Progress bar ---------- */
  const bar = document.createElement("div"); bar.className = "fx-bar"; bar.setAttribute("aria-hidden", "true"); document.body.append(bar);
  gsap.to(bar, { scaleX: 1, ease: "none", scrollTrigger: { start: 0, end: "max", scrub: 0.2 } });

  /* ---------- Hero: kinetic typography ---------- */
  const chars = [];
  $$(".hero-title .line > span").forEach((s) => {
    const text = s.textContent; s.textContent = "";
    [...text].forEach((c) => { const el = document.createElement("span"); el.className = "char"; el.textContent = c === " " ? "\u00a0" : c; el.setAttribute("aria-hidden", "true"); s.append(el); chars.push(el); });
    s.setAttribute("aria-label", text);
  });
  gsap.set(chars, { yPercent: 115, rotate: 7, transformOrigin: "0% 100%" });
  gsap.set([".hero-top", ".hero-bottom", ".timeline"], { autoAlpha: 0, y: 24 });
  const heroIn = gsap.timeline({ paused: true, defaults: { ease: "expo.out" } })
    .to(chars, { yPercent: 0, rotate: 0, duration: 1.35, stagger: { each: 0.035, from: "start" } }, 0)
    .to(".hero-top", { autoAlpha: 1, y: 0, duration: 1 }, 0.5)
    .to(".hero-bottom", { autoAlpha: 1, y: 0, duration: 1 }, 0.75)
    .to(".timeline", { autoAlpha: 1, y: 0, duration: 1 }, 0.95);
  // hero exit while scrolling away
  gsap.to(".hero-wrap", { yPercent: -14, autoAlpha: 0.15, ease: "none", scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true } });
  // letters react to the pointer
  if (fine) {
    const title = $(".hero-title"); let raf = 0, px = 0, py = 0;
    const move = () => { raf = 0; chars.forEach((c) => { const r = c.getBoundingClientRect(), d = Math.hypot(px - (r.left + r.width / 2), py - (r.top + r.height / 2)), k = Math.max(0, 1 - d / 220); gsap.to(c, { y: -k * 22, skewX: -k * 9, duration: 0.45, overwrite: "auto" }); }); };
    title.addEventListener("pointermove", (e) => { px = e.clientX; py = e.clientY; if (!raf) raf = requestAnimationFrame(move); });
    title.addEventListener("pointerleave", () => gsap.to(chars, { y: 0, skewX: 0, duration: 0.7 }));
  }

  /* ---------- Section titles: masked line reveal ---------- */
  $$(".sec-title, .contact-title").forEach((t) => {
    t.classList.remove("reveal");
    const mask = document.createElement("span"), inner = document.createElement("span");
    mask.className = "t-mask"; inner.className = "t-inner"; inner.innerHTML = t.innerHTML; mask.append(inner); t.innerHTML = ""; t.append(mask);
    gsap.set(t, { opacity: 1, y: 0 });
    gsap.fromTo(inner, { yPercent: 110, rotate: 3 }, { yPercent: 0, rotate: 0, duration: 1.2, ease: "expo.out", scrollTrigger: { trigger: t, start: "top 88%", once: true } });
  });
  $$(".eyebrow, .sec-num").forEach((e) => { if (e.closest(".hero")) return; gsap.from(e, { autoAlpha: 0, x: -16, duration: 0.8, scrollTrigger: { trigger: e, start: "top 92%", once: true } }); });

  /* ---------- Staggered reveals for cards, rows and blocks ---------- */
  const armed = new WeakSet();
  const arm = () => {
    const items = $$(".reveal").filter((el) => !armed.has(el) && !el.closest(".about-photo") && !el.matches(".about-photo"));
    items.forEach((el) => { armed.add(el); el.classList.remove("reveal"); el.classList.remove("in"); });
    if (items.length) {
      gsap.set(items, { autoAlpha: 0, y: 46 });
      ScrollTrigger.batch(items, { start: "top 90%", once: true, onEnter: (b) => gsap.to(b, { autoAlpha: 1, y: 0, duration: 1.1, stagger: 0.1, ease: "power3.out", overwrite: true }) });
    }
    // project card thumbnails: clip-path mask + scale
    $$(".card-media").filter((m) => !armed.has(m)).forEach((m) => {
      armed.add(m);
      gsap.fromTo(m, { clipPath: "inset(0 0 100% 0)" }, { clipPath: "inset(0 0 0% 0)", duration: 1.3, ease: "expo.inOut", scrollTrigger: { trigger: m, start: "top 92%", once: true } });
      const img = $("img", m); if (img) gsap.fromTo(img, { scale: 1.35 }, { scale: 1, duration: 1.6, ease: "expo.out", scrollTrigger: { trigger: m, start: "top 92%", once: true } });
    });
    ScrollTrigger.refresh();
  };
  arm();
  document.addEventListener("aio:content-rendered", () => requestAnimationFrame(arm));
  setTimeout(arm, 1200); // projects load asynchronously

  /* ---------- Image reveal + parallax (portrait) ---------- */
  const fig = $(".about-photo");
  if (fig) {
    fig.classList.remove("reveal"); fig.classList.remove("in");
    const img = $("img", fig);
    gsap.fromTo(fig, { clipPath: "inset(100% 0 0 0)" }, { clipPath: "inset(0% 0 0 0)", duration: 1.5, ease: "expo.inOut", scrollTrigger: { trigger: fig, start: "top 85%", once: true } });
    if (img) {
      gsap.fromTo(img, { scale: 1.45 }, { scale: 1.14, duration: 1.8, ease: "expo.out", scrollTrigger: { trigger: fig, start: "top 85%", once: true } });
      gsap.fromTo(img, { yPercent: -7 }, { yPercent: 7, ease: "none", scrollTrigger: { trigger: fig, start: "top bottom", end: "bottom top", scrub: true } });
    }
  }

  /* ---------- Parallax: toolkit rows, footer word, marquee skew ---------- */
  const tools = $(".tools"); if (tools) gsap.fromTo(tools, { xPercent: 4 }, { xPercent: -4, ease: "none", scrollTrigger: { trigger: tools, start: "top bottom", end: "bottom top", scrub: 0.6 } });
  const fw = $(".footer-word"); if (fw) {
    fw.innerHTML = [...fw.textContent].map((c) => `<span class="fw-c"><span>${c}</span></span>`).join("");
    gsap.set(".fw-c > span", { yPercent: 105 });
    gsap.to(".fw-c > span", { yPercent: 0, duration: 1.3, stagger: 0.09, ease: "expo.out", scrollTrigger: { trigger: ".footer", start: "top 75%", once: true } });
  }
  /* nav pill: hide on scroll down, show on scroll up */
  const navEl = $("#nav"); let lastY = 0;
  lenis.on("scroll", ({ scroll }) => { const d = scroll - lastY; if (Math.abs(d) > 6) { navEl.classList.toggle("nav-hide", d > 0 && scroll > 400 && !document.body.classList.contains("menu-open")); lastY = scroll; } });
  const mq = $(".marquee-track"); if (mq) { const skew = gsap.quickTo(mq, "skewX", { duration: 0.4 }); lenis.on("scroll", ({ velocity }) => skew(Math.max(-8, Math.min(8, -velocity * 0.45)))); }
  $$(".service").forEach((s) => { s.classList.add("svc-line"); gsap.fromTo(s, { "--ln": 0 }, { "--ln": 1, duration: 1.2, ease: "expo.out", scrollTrigger: { trigger: s, start: "top 92%", once: true } }); });

  /* ---------- Showreel overlay ---------- */
  const rb = $("#reelBtn"), ro = $("#reelOv"), rv = $("#reelVid");
  const openReel = () => { ro.hidden = false; requestAnimationFrame(() => { ro.classList.add("open"); document.body.classList.add("no-scroll"); rv.play().catch(() => {}); }); };
  const closeReel = () => { ro.classList.remove("open"); document.body.classList.remove("no-scroll"); rv.pause(); setTimeout(() => (ro.hidden = true), 800); };
  rb?.addEventListener("click", openReel); $("#reelX")?.addEventListener("click", closeReel);
  addEventListener("keydown", (e) => { if (e.key === "Escape" && !ro.hidden) closeReel(); });

  /* ---------- Hover: magnetic buttons + cursor ring ---------- */
  if (fine) {
    $$(".btn, .menu-btn, .wa-fab, .link").forEach((b) => {
      const qx = gsap.quickTo(b, "x", { duration: 0.5, ease: "power3.out" }), qy = gsap.quickTo(b, "y", { duration: 0.5, ease: "power3.out" });
      b.addEventListener("pointermove", (e) => { const r = b.getBoundingClientRect(); qx((e.clientX - r.left - r.width / 2) * 0.22); qy((e.clientY - r.top - r.height / 2) * 0.3); });
      b.addEventListener("pointerleave", () => { qx(0); qy(0); });
    });
    const ring = document.createElement("div"); ring.className = "fx-ring"; ring.setAttribute("aria-hidden", "true"); document.body.append(ring);
    const rx = gsap.quickTo(ring, "x", { duration: 0.35, ease: "power3.out" }), ry = gsap.quickTo(ring, "y", { duration: 0.35, ease: "power3.out" });
    addEventListener("pointermove", (e) => { rx(e.clientX - 20); ry(e.clientY - 20); ring.style.opacity = "1"; }, { passive: true });
    document.addEventListener("pointerleave", () => (ring.style.opacity = "0"));
    document.addEventListener("pointerover", (e) => ring.classList.toggle("big", !!e.target.closest("a, button, .card, .service, input, select, textarea, .chip")));
  }

  /* ---------- Mobile menu: animated open / close ---------- */
  const menu = $("#mobileMenu"), links = $$("a", menu);
  gsap.set(menu, { clipPath: "inset(0 0 100% 0)" });
  let menuTl;
  new MutationObserver(() => {
    const open = menu.classList.contains("open"); menuTl?.kill();
    menuTl = gsap.timeline();
    if (open) menuTl.to(menu, { clipPath: "inset(0 0 0% 0)", duration: 0.8, ease: "expo.inOut" }).fromTo(links, { yPercent: 70, autoAlpha: 0, skewY: 6 }, { yPercent: 0, autoAlpha: 1, skewY: 0, duration: 0.9, stagger: 0.07, ease: "expo.out" }, 0.3);
    else menuTl.to(links, { autoAlpha: 0, y: -20, duration: 0.3, stagger: 0.03 }).to(menu, { clipPath: "inset(0 0 100% 0)", duration: 0.65, ease: "expo.inOut" }, 0.1);
  }).observe(menu, { attributes: true, attributeFilter: ["class"] });

  /* ---------- Section transitions: staggered panels + smooth jump; page entrance ---------- */
  const wipe = $(".fx-wipe"), cols = $$("i", wipe);
  let busy = false;
  const go = (hash) => {
    if (busy) return; busy = true;
    const target = hash === "#home" ? 0 : $(hash);
    if (!target && hash !== "#home") { busy = false; return; }
    gsap.timeline({ onComplete: () => { busy = false; wipe.style.display = "none"; } })
      .set(wipe, { display: "flex" })
      .set(cols, { transformOrigin: "50% 100%", scaleY: 0 })
      .to(cols, { scaleY: 1, duration: 0.55, stagger: 0.05, ease: "power4.inOut" })
      .add(() => { if (location.hash !== hash) history.pushState(null, "", hash); lenis.scrollTo(target, { immediate: true, force: true, offset: hash === "#home" ? 0 : -64 }); ScrollTrigger.refresh(); })
      .set(cols, { transformOrigin: "50% 0%" })
      .to(cols, { scaleY: 0, duration: 0.6, stagger: 0.05, ease: "power4.inOut" });
  };
  document.addEventListener("click", (e) => {
    const a = e.target.closest('a[href^="#"]'); if (!a) return;
    const h = a.getAttribute("href"); if (!/^#(home|work|about|services|contact)$/.test(h)) return;
    e.preventDefault(); go(h);
  });

  // entrance: the panels that cover the page at load lift away, then the hero plays
  gsap.set(wipe, { display: "flex" }); gsap.set(cols, { transformOrigin: "50% 0%", scaleY: 1 });
  const start = () => gsap.timeline({ onComplete: () => (wipe.style.display = "none") })
    .to(cols, { scaleY: 0, duration: 0.9, stagger: 0.07, ease: "power4.inOut", delay: 0.15 }).add(() => heroIn.play(), 0.45);
  (document.fonts?.ready || Promise.resolve()).then(start);
  root.classList.add("gsap-ready");
  window.__aioMotion = true;
  addEventListener("load", () => ScrollTrigger.refresh());
}

try {
  if (root.classList.contains("gsap") && window.gsap && window.ScrollTrigger && window.Lenis) init(); else fail();
} catch (e) { console.warn("AIO motion disabled:", e); fail(); }
