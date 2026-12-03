#!/usr/bin/env python3
"""Fail closed before exposing signing credentials or publishing an incompatible update."""
import json
import re
import sys
from urllib.parse import urlencode

REQUIRED = ("Verify prototype", "Bubbli Backup Lab", "Bubbli Android companion", "Bubbli native emulator checks")
MARKER = re.compile(r"^BUBBLI_ANDROID_UPDATE_V1 versionCode=([1-9][0-9]*) versionName=([0-9]+\.[0-9]+\.[0-9]+) signerSha256=([a-f0-9]{64}) apkSha256=([a-f0-9]{64})$", re.M)

def verify_checks(runs, sha):
    for name in REQUIRED:
        matches = [r for r in runs if r.get("name") == name and r.get("head_sha") == sha and r.get("event") == "push"]
        if not matches or max(matches, key=lambda r: r.get("id", 0)).get("conclusion") != "success":
            raise ValueError(f"Required push workflow not successful: {name}")

def metadata(body):
    if body.count("BUBBLI_ANDROID_UPDATE_V1") != 1:
        raise ValueError("Missing or duplicate metadata")
    m = MARKER.search(body)
    if not m:
        raise ValueError("Invalid metadata")
    code, name, signer, digest = m.groups()
    if int(code)>2100000000 or len(name)>32:
        raise ValueError("Invalid version")
    return int(code), name, signer, digest

def verify_upgrade(releases, candidate):
    code, _, signer, _ = metadata(candidate)
    prior = []
    for r in releases:
        if r.get("draft") or not r.get("prerelease") or not re.fullmatch(r"android-preview-[0-9]+-[0-9]+", r.get("tag_name","")):
            continue
        try:
            info = metadata(r.get("body") or "")
        except ValueError:
            continue
        assets = [a for a in r.get("assets",[]) if a.get("name") in ("Bubbli-Android-preview.apk","contextbridge-android-preview.apk") and a.get("state")=="uploaded" and a.get("digest")=="sha256:"+info[3]]
        if assets:
            prior.append(info)
    if not prior:
        raise ValueError("No verified published baseline; stop and review manually")
    highest = max(x[0] for x in prior)
    if code <= highest:
        raise ValueError("Candidate version must exceed the published version")
    if any(x[2] != signer for x in prior if x[0] == highest):
        raise ValueError("Candidate signer differs from published APK; do not force an upgrade")
    return True

if __name__ == "__main__":
    mode = sys.argv[1]
    if mode == "checks":
        with open(sys.argv[2], encoding="utf8") as f:
            verify_checks(json.load(f)["workflow_runs"], sys.argv[3])
    elif mode == "upgrade":
        with open(sys.argv[2], encoding="utf8") as f, open(sys.argv[3], encoding="utf8") as c:
            verify_upgrade(json.load(f), c.read())
    else:
        raise SystemExit("Unknown release check")
    print("Release gate passed:", mode)
