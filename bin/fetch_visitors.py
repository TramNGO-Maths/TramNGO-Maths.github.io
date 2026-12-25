#!/usr/bin/env python3
"""Fetch the visit counts per country from GoatCounter, for the map on the home page.

.github/workflows/deploy.yml runs this before building the site. It needs
`goatcounter_code` in _config.yml and an API token with the "Read statistics"
permission in the GOATCOUNTER_TOKEN environment variable. Without them it does
nothing, and the map is not shown.

It writes two files, neither of which is committed to the repository:
  _data/visitors.json        read by Jekyll to build the home page
  assets/json/visitors.json  published with the site, and reused at the next
                             build if GoatCounter cannot be reached then

A problem here never stops the site from being published.
"""

import json
import os
import re
import urllib.parse
import urllib.request
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PUBLISHED = "assets/json/visitors.json"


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


def main():
    code = setting("goatcounter_code")
    token = os.environ.get("GOATCOUNTER_TOKEN", "")
    if not code or not token:
        print("Visitor map: goatcounter_code or GOATCOUNTER_TOKEN is not set, skipping.")
        return
    api = os.environ.get("GOATCOUNTER_API") or f"https://{code}.goatcounter.com"
    try:
        data = from_goatcounter(api, token)
    except Exception as error:
        print(f"::warning::Visitor map: GoatCounter could not be read ({error}).")
        try:
            data = get_json(f"{setting('url')}{setting('baseurl')}/{PUBLISHED}")
        except Exception as fallback_error:
            print(f"Visitor map: no earlier figures either ({fallback_error}).")
            return
    for path in (ROOT / "_data" / "visitors.json", ROOT / PUBLISHED):
        path.write_text(json.dumps(data) + "\n", encoding="utf-8")
    print(f"Visitor map: {data['total']} visits from {len(data['countries'])} countries.")


if __name__ == "__main__":
    main()
