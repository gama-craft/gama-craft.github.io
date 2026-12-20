"""Record public Windows ZIP download counters once per Korean calendar day."""

import base64
from datetime import datetime, timedelta, timezone
import json
import os
import re
from urllib.error import HTTPError
from urllib.request import Request, urlopen


BRANCH = "route-download-history"
HISTORY = "route-in-motion-download-history.json"
KOREA = timezone(timedelta(hours=9))
TAG = re.compile(r"(route-in-motion|route-studio)-v\d+\.\d+\.\d+(?:-r\d+)?")
ARCHIVES = {
    "route-in-motion": "RouteInMotion-Windows-x64.zip",
    "route-studio": "RouteStudio-Windows-x64.zip",
}


def github(path, method="GET", payload=None):
    url = f"https://api.github.com/repos/{os.environ['GITHUB_REPOSITORY']}/{path}"
    key = os.environ["GITHUB_TOKEN"]
    headers = {
        "Accept": "application/vnd.github+json",
        "Authorization": f"Bearer {key}",
        "Content-Type": "application/json",
    }
    body = None if payload is None else json.dumps(payload).encode("utf-8")
    request = Request(url, data=body, headers=headers, method=method)
    try:
        with urlopen(request, timeout=20) as response:
            return json.load(response)
    except HTTPError as error:
        if error.code == 404 and method == "GET":
            return None
        raise RuntimeError(f"GitHub {method} {path} returned HTTP {error.code}") from None


def release_counts():
    counts = {}
    page = 1
    while True:
        releases = github(f"releases?per_page=100&page={page}")
        if not isinstance(releases, list):
            raise ValueError("Invalid GitHub releases response")
        for release in releases:
            tag = release["tag_name"]
            match = TAG.fullmatch(tag)
            if release["draft"] or not match:
                continue
            for asset in release["assets"]:
                if asset["name"] != ARCHIVES[match[1]] or asset["state"] != "uploaded":
                    continue
                count = asset["download_count"]
                if type(count) is not int or not 0 <= count < 2**53:
                    raise ValueError(f"Invalid download count for {tag}")
                counts[tag] = {"asset": asset["id"], "count": count}
                break
        if len(releases) < 100:
            return counts
        page += 1


def main():
    counts = release_counts()
    if not counts:
        raise ValueError("No public Windows ZIP releases found")

    recorded = datetime.now(KOREA).replace(microsecond=0)
    date = recorded.date().isoformat()
    snapshot = {"date": date, "recorded": recorded.isoformat(), "releases": counts}
    if github(f"git/ref/heads/{BRANCH}") is None:
        github("git/refs", "POST", {"ref": f"refs/heads/{BRANCH}", "sha": os.environ["GITHUB_SHA"]})

    previous = github(f"contents/{HISTORY}?ref={BRANCH}")
    by_date = {}
    if previous is not None:
        data = json.loads(base64.b64decode(previous["content"]))
        by_date = {item["date"]: item for item in data["snapshots"]}
    by_date[date] = snapshot
    # Keep enough daily records for the 90-day comparison.
    history = [by_date[day] for day in sorted(by_date)[-100:]]
    content = json.dumps({"snapshots": history}, ensure_ascii=False, sort_keys=True, separators=(",", ":"))
    payload = {
        "branch": BRANCH,
        "message": f"chore: record Route in Motion downloads ({date})",
        "content": base64.b64encode((content + "\n").encode("utf-8")).decode("ascii"),
    }
    if previous is not None:
        payload["sha"] = previous["sha"]
    github(f"contents/{HISTORY}", "PUT", payload)
    print(f"Recorded {len(counts)} release counters for {date} (Korea).")


if __name__ == "__main__":
    main()
