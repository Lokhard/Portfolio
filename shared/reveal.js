"use strict";

// Animate each editorial section once, only when it enters the viewport.
if (!matchMedia("(prefers-reduced-motion: reduce)").matches && "IntersectionObserver" in window && Element.prototype.animate) {
  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.animate([
        { opacity: 0.45, transform: "translateY(20px)" },
        { opacity: 1, transform: "translateY(0)" }
      ], { duration: 650, easing: "cubic-bezier(.2,.75,.2,1)" });
      observer.unobserve(entry.target);
    }
  }, { threshold: 0.12 });
  document.querySelectorAll("[data-reveal]").forEach(element => observer.observe(element));
}
