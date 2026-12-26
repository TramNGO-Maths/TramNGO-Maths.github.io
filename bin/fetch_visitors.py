#!/usr/bin/env python3
"""Fetch the visit counts per country from GoatCounter, for the map on the home page.

.github/workflows/deploy.yml runs this before building the site. It needs
`goatcounter_code` in _config.yml and an API token with the "Read statistics"
permission in the GOATCOUNTER_TOKEN environment variable. Without a code it does
nothing, and the map is not shown.

It writes two files, neither of which is committed to the repository:
  _data/visitors.json        read by Jekyll to build the home page
  assets/json/visitors.json  published with the site, and reused at the next
                             build if GoatCounter cannot be read then

If GoatCounter cannot be read, the last published figures are used instead, and
the run's summary page on GitHub shows a warning saying why. A problem here never
stops the site from being published.
"""

import json
import os
import re
import time
import urllib.error
import urllib.parse
import urllib.request
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PUBLISHED = "assets/json/visitors.json"
ATTEMPTS = 3


def setting(name):
    """Read a one-line value from _config.yml."""
    text = (ROOT / "_config.yml").read_text(encoding="utf-8")
    match = re.search(rf"^{name}:[ \t]*[\"']?([^\s\"'#]*)", text, re.MULTILINE)
    return match.group(1) if match else ""


def get_json(url, token=None):
    headers = {"User-Agent": "visitor-map"}
    if token:
        headers["Authorization"] = f"Bearer {token}"
    request = urllib.request.Request(url, headers=headers)
    with urllib.request.urlopen(request, timeout=30) as response:
        return json.load(response)


def describe(error):
    """One line saying what went wrong, with the server's own explanation if any."""
    text = str(error)
    if isinstance(error, urllib.error.HTTPError):
        text += " " + error.read().decode(errors="replace")[:200]
    return " ".join(text.split())


def warn(message):
    """Show a message on the run's summary page on GitHub."""
    print(f"::warning::Visitor map: {message}", flush=True)


def from_goatcounter(api, token):
    """Return all visits since counting began, in total and per country."""
    total, countries, offset = 0, {}, 0
    while True:
        query = urllib.parse.urlencode({"start": "2020-01-01", "limit": 100, "offset": offset})
        page = get_json(f"{api}/api/v0/stats/locations?{query}", token)
        stats = page["stats"] or []
        for item in stats:
            total += item["count"]
            # Visits with an unknown location count in the total only.
            if re.fullmatch("[A-Z]{2}", item.get("id", "")) and item["count"] > 0:
                countries[item["id"]] = countries.get(item["id"], 0) + item["count"]
        offset += len(stats)
        if not page.get("more") or not stats:
            break
    ranked = sorted(countries.items(), key=lambda pair: (-pair[1], pair[0]))
    return {
        "updated": datetime.now(timezone.utc).date().isoformat(),
        "total": total,
        "countries": [{"code": code, "count": count} for code, count in ranked],
    }


def read_goatcounter(api, token):
    """Try a few times, since most failures are brief. A refused token is not."""
    for attempt in range(1, ATTEMPTS):
        try:
            return from_goatcounter(api, token)
        except Exception as error:
            if getattr(error, "code", None) in (401, 403):
                raise
            time.sleep(5 * attempt)
    return from_goatcounter(api, token)


def published_copies():
    """Addresses where the figures published by the previous build can be found."""
    site = urllib.parse.urlsplit(setting("url"))
    site = site._replace(netloc=site.netloc.lower()).geturl()
    yield f"{site}{setting('baseurl')}/{PUBLISHED}"
    repository = os.environ.get("GITHUB_REPOSITORY")
    if repository:
        yield f"https://raw.githubusercontent.com/{repository}/gh-pages/{PUBLISHED}"


def last_published():
    for address in published_copies():
        try:
            data = get_json(address)
            if isinstance(data["total"], int) and isinstance(data["countries"], list):
                return data
        except Exception as error:
            print(f"Visitor map: no earlier figures at {address} ({describe(error)}).")
    return None


def main():
    code = setting("goatcounter_code")
    if not code:
        print("Visitor map: goatcounter_code is not set, skipping.")
        return
    token = os.environ.get("GOATCOUNTER_TOKEN", "")
    data = None
    if not token:
        warn("the GOATCOUNTER_TOKEN secret is empty or missing.")
    else:
        api = os.environ.get("GOATCOUNTER_API") or f"https://{code}.goatcounter.com"
        try:
            data = read_goatcounter(api, token)
        except Exception as error:
            warn(f"GoatCounter could not be read ({describe(error)}).")
    if data is None:
        data = last_published()
    if data is None:
        warn("there are no earlier figures either, so the map is left out this time.")
        return
    for path in (ROOT / "_data" / "visitors.json", ROOT / PUBLISHED):
        path.write_text(json.dumps(data) + "\n", encoding="utf-8")
    print(f"Visitor map: {data['total']} visits from {len(data['countries'])} countries.")


if __name__ == "__main__":
    main()
