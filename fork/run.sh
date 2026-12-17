#!/usr/bin/env bash
# The fork's step in the deploy (pages.yml) and in tools/check.sh: its own tests, then its build step on the built site.
# Only in the fork diniscruz-agent/Site__Health__MyKneeScore; see FORK.md.
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"
node --test fork/tests/*.test.mjs
node fork/build.mjs "${1:-_site}"
