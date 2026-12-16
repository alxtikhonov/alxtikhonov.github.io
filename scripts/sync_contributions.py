#!/usr/bin/env python3
"""Build data/contributions.json from merged GitHub pull requests.

Only external repositories (owner != the profile owner) with at least one
merged PR authored by the profile owner are included. The generated data is
consumed by site.js for the home page and open-source.html.
"""
from __future__ import annotations

import json
import os
import sys
import urllib.error
import urllib.parse
import urllib.request
from datetime import datetime, timezone
from pathlib import Path

USER = os.environ.get("GITHUB_USER", "alxtikhonov")
TOKEN = os.environ.get("GITHUB_TOKEN") or os.environ.get("GH_TOKEN")
API = "https://api.github.com"
ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "data" / "contributions.json"


def api_get(url: str) -> dict:
    headers = {
        "Accept": "application/vnd.github+json",
        "User-Agent": "alxtikhonov-portfolio-sync",
        "X-GitHub-Api-Version": "2022-11-28",
    }
    if TOKEN:
        headers["Authorization"] = f"Bearer {TOKEN}"
    request = urllib.request.Request(url, headers=headers)
    with urllib.request.urlopen(request, timeout=30) as response:
        return json.load(response)


def main() -> int:
    query = f"is:pr is:merged author:{USER}"
    params = urllib.parse.urlencode(
        {"q": query, "per_page": 100, "sort": "updated", "order": "desc"}
    )
    url = f"{API}/search/issues?{params}"
    payload = api_get(url)
    items = payload.get("items", [])

    # Paginate if the profile ever exceeds 100 merged PRs.
    pages = payload.get("total_count", len(items)) // 100 + 1
    for page in range(2, min(pages, 11) + 1):
        items.extend(api_get(f"{url}&page={page}").get("items", []))

    repositories: dict[str, dict] = {}
    for item in items:
        pr = item.get("pull_request") or {}
        merged_at = pr.get("merged_at")
        if not merged_at:
            continue
        repository_url = item.get("repository_url", "")
        if "/repos/" not in repository_url:
            continue
        repo = repository_url.split("/repos/", 1)[1].strip("/")
        if repo.lower().startswith(f"{USER.lower()}/"):
            continue
        entry = repositories.setdefault(
            repo,
            {
                "repository": repo,
                "url": f"https://github.com/{repo}",
                "mergedCount": 0,
                "firstMergedAt": merged_at,
                "latestMergedAt": merged_at,
                "pullRequests": [],
            },
        )
        entry["mergedCount"] += 1
        if merged_at < entry["firstMergedAt"]:
            entry["firstMergedAt"] = merged_at
        if merged_at > entry["latestMergedAt"]:
            entry["latestMergedAt"] = merged_at
        entry["pullRequests"].append(
            {
                "number": item.get("number"),
                "title": item.get("title", ""),
                "url": item.get("html_url", ""),
                "mergedAt": merged_at,
                "comments": item.get("comments", 0),
            }
        )

    repos = sorted(
        repositories.values(),
        key=lambda repo: (repo["latestMergedAt"], repo["mergedCount"]),
        reverse=True,
    )
    for repo in repos:
        repo["pullRequests"].sort(key=lambda pr: pr["mergedAt"], reverse=True)

    generated_at = datetime.now(timezone.utc).replace(microsecond=0).isoformat().replace(
        "+00:00", "Z"
    )
    data = {
        "generatedAt": generated_at,
        "user": USER,
        "source": "https://github.com/search?q=is%3Apr+is%3Amerged+author%3A"
        + USER
        + "&type=pullrequests",
        "totalMergedPullRequests": sum(r["mergedCount"] for r in repos),
        "totalRepositories": len(repos),
        "repositories": repos,
    }
    OUT.parent.mkdir(parents=True, exist_ok=True)
    if OUT.exists():
        try:
            previous = json.loads(OUT.read_text(encoding="utf-8"))
            previous.pop("generatedAt", None)
        except (OSError, json.JSONDecodeError):
            previous = None
        current = dict(data)
        current.pop("generatedAt", None)
        if previous == current:
            print("No contribution data changes.")
            return 0
    OUT.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(
        f"Wrote {OUT.relative_to(ROOT)}: {data['totalMergedPullRequests']} merged PRs "
        f"across {data['totalRepositories']} external repositories"
    )
    return 0


if __name__ == "__main__":
    sys.exit(main())
