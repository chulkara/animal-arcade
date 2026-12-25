#!/bin/bash
# static server for this worktree on :4174 (the Bear rebuild harness)
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
curl -s -o /dev/null http://127.0.0.1:4174/ || (cd "$ROOT" && setsid nohup python3 -m http.server 4174 --bind 127.0.0.1 >/dev/null 2>&1 &)
sleep 1
