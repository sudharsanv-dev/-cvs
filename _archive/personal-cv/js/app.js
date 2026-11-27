/**
 * Portfolio application entry point.
 * Stage 2: canvas mount, hero data binding, telemetry bar, navigation behaviour.
 * Later stages add their renderers here (experience, projects, skills, contact).
 */

import { personalData } from "./data.js";
import { initCyberCanvas } from "./canvas-bg.js";

/* ---------- helpers ---------- */

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text != null) node.textContent = text;
  return node;
}

/* ---------- hero ---------- */

function bindHero(data) {
  document.querySelectorAll("[data-bind]").forEach((node) => {
    const value = data[node.dataset.bind];
    if (typeof value === "string" && value) node.textContent = value;
  });
}

/* ---------- telemetry spec bar ---------- */

export function renderTelemetry(metrics, container = document.getElementById("telemetry-bar")) {
  if (!container || !Array.isArray(metrics) || metrics.length === 0) return;

  const fragment = document.createDocumentFragment();
  metrics.forEach((metric) => {
    const item = el("div", "telemetry-item");
    item.append(
      el("dt", "telemetry-label", metric.label),
      el("dd", "telemetry-value", metric.value),
      el("dd", "telemetry-unit", metric.unit)
    );
    if (metric.sub) item.append(el("dd", "telemetry-sub", metric.sub));
    fragment.append(item);
  });

  container.replaceChildren(fragment);
}

/* ---------- about ---------- */

function renderAbout(text, container = document.getElementById("about-body")) {
  if (!container || !text) return;
  const fragment = document.createDocumentFragment();
  text
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean)
    .forEach((p) => fragment.append(el("p", null, p)));
  container.replaceChildren(fragment);
}

/* ---------- navigation ---------- */

function initMobileNav() {
  const toggle = document.querySelector(".nav-toggle");
  const nav = document.getElementById("primary-nav");
  if (!toggle || !nav) return;

  const setOpen = (open) => {
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute("aria-label", open ? "Close navigation menu" : "Open navigation menu");
    nav.classList.toggle("is-open", open);
  };

  toggle.addEventListener("click", () => {
    setOpen(toggle.getAttribute("aria-expanded") !== "true");
  });

  // Close after choosing a destination or pressing Escape
  nav.addEventListener("click", (e) => {
    if (e.target.closest("a")) setOpen(false);
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && toggle.getAttribute("aria-expanded") === "true") {
      setOpen(false);
      toggle.focus();
    }
  });

  // Reset when returning to desktop width
  window.matchMedia("(min-width: 901px)").addEventListener("change", (e) => {
    if (e.matches) setOpen(false);
  });
}

function initActiveNav() {
  const links = [...document.querySelectorAll('.tesla-nav-link[href^="#"]')];
  if (!links.length || !("IntersectionObserver" in window)) return;

  const byId = new Map(links.map((link) => [link.getAttribute("href").slice(1), link]));
  const sections = [...byId.keys()].map((id) => document.getElementById(id)).filter(Boolean);

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        links.forEach((link) => {
          link.classList.remove("active");
          link.removeAttribute("aria-current");
        });
        const link = byId.get(entry.target.id);
        if (link) {
          link.classList.add("active");
          link.setAttribute("aria-current", "true");
        }
      });
    },
    { rootMargin: "-45% 0px -50% 0px" }
  );

  sections.forEach((section) => observer.observe(section));
}

function initHeaderState() {
  const header = document.querySelector(".tesla-header");
  if (!header) return;
  const update = () => header.classList.toggle("is-scrolled", window.scrollY > 8);
  update();
  window.addEventListener("scroll", update, { passive: true });
}

/* ---------- boot ---------- */

function boot() {
  initCyberCanvas("bg-canvas");
  bindHero(personalData);
  renderTelemetry(personalData.telemetry);
  renderAbout(personalData.about);
  initMobileNav();
  initActiveNav();
  initHeaderState();

  const year = document.getElementById("footer-year");
  if (year) year.textContent = String(new Date().getFullYear());
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", boot);
} else {
  boot();
}
