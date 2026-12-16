document.addEventListener("DOMContentLoaded", () => {
  const page = location.pathname.split("/").pop() || "index.html";
  document.querySelectorAll(".nav-links a").forEach((a) => {
    const href = a.getAttribute("href");
    if (href === page || (page === "index.html" && href === "./")) a.classList.add("active");
  });
  const year = document.querySelector("[data-year]");
  if (year) year.textContent = new Date().getFullYear();
  loadContributions();
});

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function formatDate(iso) {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return escapeHtml(iso);
  return date.toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric", timeZone: "UTC" });
}

async function loadContributions() {
  if (!document.getElementById("home-contributions") && !document.getElementById("contributions-full")) return;
  try {
    const response = await fetch("data/contributions.json", { cache: "no-store" });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const data = await response.json();
    renderHomeContributions(data);
    renderFullContributions(data);
  } catch (error) {
    document.querySelectorAll("[data-contributions-error]").forEach((el) => {
      el.textContent = "Could not load contribution data from GitHub. See the GitHub profile for the current list.";
    });
  }
}

function renderHomeContributions(data) {
  const target = document.getElementById("home-contributions");
  if (!target) return;

  const rows = data.repositories
    .map((repo) => {
      const latest = repo.pullRequests[0];
      const label = repo.mergedCount === 1 ? "merged PR" : "merged PRs";
      return `<tr>
        <td><a href="${escapeHtml(repo.url)}">${escapeHtml(repo.repository)}</a></td>
        <td>${repo.mergedCount} ${label}</td>
        <td><a href="${escapeHtml(latest.url)}">${escapeHtml(latest.title)}</a></td>
        <td>${formatDate(latest.mergedAt)}</td>
      </tr>`;
    })
    .join("");

  target.innerHTML = `
    <p class="lead">Accepted contributions to external open-source projects, synced automatically from GitHub merged pull requests: <strong>${data.totalMergedPullRequests} merged PRs</strong> across <strong>${data.totalRepositories} repositories</strong>.</p>
    <table>
      <tr><th>Project</th><th>Accepted contributions</th><th>Latest merged PR</th><th>Merged</th></tr>
      ${rows}
    </table>
    <p class="muted">Last synced: ${formatDate(data.generatedAt)} · <a href="open-source.html">View the full contribution chain →</a> · <a href="https://github.com/alxtikhonov">GitHub profile</a></p>
  `;
}

function renderFullContributions(data) {
  const target = document.getElementById("contributions-full");
  if (!target) return;

  const stats = document.getElementById("contrib-stats");
  if (stats) {
    stats.innerHTML = `
      <div class="item"><strong>${data.totalMergedPullRequests}</strong><span>Merged PRs</span></div>
      <div class="item"><strong>${data.totalRepositories}</strong><span>External repositories</span></div>
      <div class="item"><strong>${data.repositories.filter((r) => r.mergedCount > 1).length}</strong><span>Repositories with 2+ PRs</span></div>
      <div class="item"><strong>${formatDate(data.repositories[0]?.latestMergedAt)}</strong><span>Latest merge</span></div>
    `;
  }
  const generated = document.getElementById("contrib-generated");
  if (generated) generated.textContent = formatDate(data.generatedAt);

  target.innerHTML = data.repositories
    .map((repo) => {
      const rows = repo.pullRequests
        .map(
          (pr) => `<tr>
            <td><a href="${escapeHtml(pr.url)}">#${escapeHtml(pr.number)} ${escapeHtml(pr.title)}</a></td>
            <td>${formatDate(pr.mergedAt)}</td>
            <td>${pr.comments ?? 0}</td>
            <td>Merged</td>
          </tr>`
        )
        .join("");
      return `<article class="card" style="margin:18px 0">
        <span class="tag">External repository</span>
        <h2><a href="${escapeHtml(repo.url)}">${escapeHtml(repo.repository)}</a></h2>
        <p class="muted">${repo.mergedCount} merged pull request${repo.mergedCount === 1 ? "" : "s"} · first merge ${formatDate(repo.firstMergedAt)} · latest merge ${formatDate(repo.latestMergedAt)}</p>
        <table>
          <tr><th>Pull request</th><th>Merged</th><th>Comments</th><th>Status</th></tr>
          ${rows}
        </table>
        <div class="links"><a class="btn" href="${escapeHtml(repo.url)}">Open repository</a></div>
      </article>`;
    })
    .join("");
}
