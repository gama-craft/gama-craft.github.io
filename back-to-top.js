(() => {
  const link = document.querySelector(".back-to-top");
  if (!link) return;

  function updateVisibility() {
    link.hidden = window.scrollY < 400 && document.activeElement !== link;
  }

  window.addEventListener("scroll", updateVisibility, {passive: true});
  window.addEventListener("pageshow", updateVisibility);
  link.addEventListener("blur", () => requestAnimationFrame(updateVisibility));
  updateVisibility();
})();
