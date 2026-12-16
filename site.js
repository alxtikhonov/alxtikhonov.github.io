document.addEventListener("DOMContentLoaded", () => {
  const page = location.pathname.split("/").pop() || "index.html";
  document.querySelectorAll(".nav-links a").forEach((a) => {
    const href = a.getAttribute("href");
    if (href === page || (page === "index.html" && href === "./")) a.classList.add("active");
  });
  const year = document.querySelector("[data-year]");
  if (year) year.textContent = new Date().getFullYear();
});
