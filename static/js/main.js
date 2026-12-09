document.addEventListener("DOMContentLoaded", () => {
  // Mobile navigation toggle
  const navToggle = document.querySelector(".nav-toggle");
  const navMenu = document.querySelector(".nav-menu");
  if (navToggle && navMenu) {
    navToggle.addEventListener("click", () => {
      const isOpen = navMenu.classList.toggle("is-open");
      navToggle.setAttribute("aria-expanded", String(isOpen));
    });
  }

  // Dismissible flash alerts
  document.querySelectorAll(".alert-close").forEach((btn) => {
    btn.addEventListener("click", () => {
      const alert = btn.closest(".alert");
      if (alert) alert.remove();
    });
  });

  // Reading progress indicator on article detail pages
  const progressBar = document.querySelector(".reading-progress");
  const articleBody = document.querySelector(".article-content");
  if (progressBar && articleBody) {
    const updateProgress = () => {
      const rect = articleBody.getBoundingClientRect();
      const total = articleBody.offsetHeight - window.innerHeight * 0.4;
      if (total <= 0) {
        progressBar.style.width = "100%";
        return;
      }
      const scrolled = Math.min(Math.max(-rect.top + window.innerHeight * 0.2, 0), total);
      progressBar.style.width = `${Math.round((scrolled / total) * 100)}%`;
    };
    window.addEventListener("scroll", updateProgress, { passive: true });
    updateProgress();
  }
});
