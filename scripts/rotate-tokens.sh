#!/usr/bin/env bash
# Regenerate BOOKING_ADMIN_TOKEN and ICS_FEED_TOKEN as 64-character hex values,
# store them as Cloudflare Worker secrets, and mirror them into .dev.vars for
# local development.
#
# Hex is URL-safe and shell-safe: the ICS token is used inside a URL path, and a
# token containing characters like $ or ` breaks both the feed URL and any shell
# that sources .dev.vars.
#
# Run from the project root:
#   bash scripts/rotate-tokens.sh
#
# Nothing is printed except the resulting calendar feed URL, which is shown so it
# can be pasted into Google Calendar. Keep that URL private.

set -euo pipefail

cd "$(dirname "$0")/.."

if [ ! -f wrangler.toml ]; then
  echo "error: run this from the project root (wrangler.toml not found)." >&2
  exit 1
fi

echo "Generating two 64-character hex tokens..."
ADMIN_TOKEN=$(node -e "console.log(require('crypto').randomBytes(32).toString('hex'))")
ICS_TOKEN=$(node -e "console.log(require('crypto').randomBytes(32).toString('hex'))")

if [ "$ADMIN_TOKEN" = "$ICS_TOKEN" ]; then
  echo "error: generated identical tokens, which should be impossible. Aborting." >&2
  exit 1
fi

# Preserve any other keys already in .dev.vars; replace only these two.
TMP=$(mktemp)
if [ -f .dev.vars ]; then
  grep -v -E '^(BOOKING_ADMIN_TOKEN|ICS_FEED_TOKEN)=' .dev.vars > "$TMP" || true
fi
{
  printf 'BOOKING_ADMIN_TOKEN=%s\n' "$ADMIN_TOKEN"
  printf 'ICS_FEED_TOKEN=%s\n' "$ICS_TOKEN"
} >> "$TMP"
mv "$TMP" .dev.vars
chmod 600 .dev.vars 2>/dev/null || true
echo "Updated .dev.vars (gitignored)."

echo "Setting BOOKING_ADMIN_TOKEN on the Worker..."
printf '%s' "$ADMIN_TOKEN" | npx wrangler secret put BOOKING_ADMIN_TOKEN

echo "Setting ICS_FEED_TOKEN on the Worker..."
printf '%s' "$ICS_TOKEN" | npx wrangler secret put ICS_FEED_TOKEN

SITE_URL=$(grep -E '^SITE_URL' wrangler.toml | head -1 | sed 's/.*"\(.*\)".*/\1/')
SITE_URL=${SITE_URL:-https://eolasintegrations.com}

cat <<DONE

Done. Both tokens rotated.

The old tokens no longer work, so any existing Google Calendar subscription
must be replaced with this URL:

  ${SITE_URL}/api/calendar/${ICS_TOKEN}

In Google Calendar: Other calendars -> From URL -> paste -> Add calendar.

Treat that URL as a password. Anyone holding it can read every approved
consultation, including client names, email addresses and meeting notes.
DONE
