const root = document.documentElement;
const button = document.querySelector("[data-theme-button]");

const label = () => button?.setAttribute("aria-label", `Switch to ${root.dataset.theme === "dark" ? "light" : "dark"} mode`);

button?.addEventListener("click", () => {
  root.dataset.theme = root.dataset.theme === "dark" ? "light" : "dark";
  label();
  try {
    localStorage.setItem("zm-theme", root.dataset.theme);
  } catch {
    // Private windows may block storage. The switch still works on this page.
  }
});
label();
