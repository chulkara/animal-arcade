#!/bin/sh
# static server for this worktree on 4176 (the render harness's game)
cd "$(dirname "$0")/../.." && exec python3 -m http.server 4176 --bind 127.0.0.1
