#!/usr/bin/env python3
"""Apply the platform label chosen in the bug-report issue form.

GitHub issue forms cannot assign a label from a dropdown. The form records the
choice under a fixed heading, and this script maps that exact choice onto the
repository labels that already exist. Other issue text never creates a label.
"""

import json
import os
import subprocess
import sys
from urllib.parse import quote

PLATFORM_HEADING = "### 平台 / Platform"
PLATFORM_LABELS = {
    "macOS": "platform: macOS",
    "Windows": "platform: Windows",
    "Linux": "platform: Linux",
    "Android": "platform: Android",
}


def chosen_platform_label(body: str | None) -> str | None:
    """Return the platform label for a bug-report body, or None when unset."""
    if not body:
        return None
    lines = body.splitlines()
    for index, line in enumerate(lines):
        if line.strip() != PLATFORM_HEADING:
            continue
        for later in lines[index + 1:]:
            value = later.strip()
            if value:
                return PLATFORM_LABELS.get(value)
        return None
    return None


def platform_label_changes(current: set[str], desired: str | None) -> tuple[set[str], set[str]]:
    """Labels to add and remove. A body without the form field changes nothing."""
    if desired is None:
        return set(), set()
    known = set(PLATFORM_LABELS.values())
    add = set() if desired in current else {desired}
    remove = (current & known) - {desired}
    return add, remove


def _api(method: str, path: str, payload: dict | None = None) -> str:
    command = ["gh", "api", "--method", method, path]
    if payload is not None:
        command.extend(["--input", "-"])
    result = subprocess.run(
        command,
        input=None if payload is None else json.dumps(payload),
        text=True,
        capture_output=True,
        check=False,
    )
    if result.returncode != 0:
        message = (result.stderr or result.stdout).strip()
        raise RuntimeError(message or f"gh api {method} {path} failed")
    return result.stdout


def apply_platform_label(repository: str, number: str) -> tuple[set[str], set[str]]:
    issue = json.loads(_api("GET", f"repos/{repository}/issues/{number}"))
    if issue.get("pull_request"):
        return set(), set()
    current = {item["name"] for item in issue.get("labels", [])}
    add, remove = platform_label_changes(current, chosen_platform_label(issue.get("body")))
    for label in sorted(remove):
        _api("DELETE", f"repos/{repository}/issues/{number}/labels/{quote(label, safe='')}")
    if add:
        _api("POST", f"repos/{repository}/issues/{number}/labels", {"labels": sorted(add)})
    return add, remove


def main() -> int:
    if "--apply" in sys.argv:
        repository = os.environ["GITHUB_REPOSITORY"]
        number = os.environ["ISSUE_NUMBER"]
        add, remove = apply_platform_label(repository, number)
        print(f"added={','.join(sorted(add)) or '-'} removed={','.join(sorted(remove)) or '-'}")
        return 0
    label = chosen_platform_label(sys.stdin.read())
    if label:
        print(label)
    return 0


if __name__ == "__main__":
    try:
        raise SystemExit(main())
    except (KeyError, RuntimeError) as error:
        print(f"issue platform label: {error}", file=sys.stderr)
        raise SystemExit(1) from error
