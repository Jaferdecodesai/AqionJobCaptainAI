---
name: Dependency security upgrades
description: Constraints to preserve when choosing patched dependency releases.
---

Keep the workspace's minimum release age protection enabled during security fixes. If the newest patch is too recent, choose an older patched release that meets the advisory's fixed range.

**Why:** A newly published patch can fail installation even when a mature, safe patch in the same major is available. Disabling the protection is unnecessary.

**How to apply:** Check both advisory ranges and publication dates before choosing versions; retain compatible majors for transitive dependencies where possible.
