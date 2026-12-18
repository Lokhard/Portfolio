/* Kept separate from the canvas: this only animates page content. */
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

if (!reduceMotion.matches && "IntersectionObserver" in window && Element.prototype.animate) {
  const visible = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;

      entry.target.animate(
        [{ opacity: 0.4, transform: "translateY(18px)" }, { opacity: 1, transform: "translateY(0)" }],
        { duration: 550, easing: "cubic-bezier(.2,.7,.3,1)" }
      );
      visible.unobserve(entry.target);
    }
  }, { threshold: 0.2 });

  document.querySelectorAll(".deck, .object, .details article").forEach((element) => visible.observe(element));
}
