#!/bin/bash
# Claude Code PermissionRequest hook
# Reads JSON from stdin, POSTs to monitor backend, waits for dashboard decision

MONITOR_URL="http://localhost:3456/api/permission"
TIMEOUT=120

# Read full stdin into a temp file (safer than variable for large JSON)
TMPFILE=$(mktemp)
cat > "$TMPFILE"

# Debug: log what we received
echo "$(date) Hook received: $(cat "$TMPFILE")" >> /tmp/claude-hook-debug.log 2>/dev/null

# POST to monitor backend (long-poll — server holds until dashboard resolves)
RESPONSE=$(curl -s -m "$TIMEOUT" \
  -X POST \
  -H "Content-Type: application/json" \
  --data-binary "@$TMPFILE" \
  "$MONITOR_URL" 2>/dev/null)

CURL_EXIT=$?
rm -f "$TMPFILE"

# Debug: log response
echo "$(date) Hook response (exit=$CURL_EXIT): $RESPONSE" >> /tmp/claude-hook-debug.log 2>/dev/null

# If curl failed (server not running, timeout), let Claude show normal prompt
if [ $CURL_EXIT -ne 0 ]; then
  exit 1
fi

# Parse decision from response
DECISION=$(echo "$RESPONSE" | grep -o '"decision":"[^"]*"' | head -1 | cut -d'"' -f4)

if [ "$DECISION" = "approved" ]; then
  cat <<'EOF'
{"hookSpecificOutput":{"hookEventName":"PermissionRequest","decision":{"behavior":"allow"}}}
EOF
  exit 0
elif [ "$DECISION" = "denied" ]; then
  cat <<'EOF'
{"hookSpecificOutput":{"hookEventName":"PermissionRequest","decision":{"behavior":"deny","message":"Refusé depuis le dashboard Claude Monitor"}}}
EOF
  exit 0
else
  exit 1
fi
