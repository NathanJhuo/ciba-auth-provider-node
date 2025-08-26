# CIBA Authentication Provider (Node.js)

A minimal HTTP server to act as the "Authentication Provider" in Keycloak CIBA flows.

## Quick start

```bash
# Requires Node.js 18+
npm install
cp .env.example .env
# (optional) edit .env

node server.js
```

You should see:
```
CIBA Auth Provider listening on http://localhost:3000
```

## Configure Keycloak

Start Keycloak with the CIBA HTTP channel pointing to this server:
```bash
./kc.sh start-dev \
  --spi-ciba-auth-channel-ciba-http-auth-channel-http-authentication-channel-uri=http://localhost:3000
```

Ensure your client has CIBA enabled (poll or ping).

## Flow

1. Client sends CIBA auth request to Keycloak.
2. Keycloak POSTs a backchannel notification to this server (`POST /`).
3. This server logs it and (by default) automatically calls Keycloak callback with `{"status": "SUCCEED"}`.
4. Client polls the token endpoint and receives tokens.

## Endpoints

- `POST /` — receive Keycloak notification (Step 3). Returns `{received:true}`.
- `GET /last` — show last notification and masked bearer.
- `POST /approve` — manually send `status=SUCCEED` to Keycloak callback.
- `POST /deny` — manually send `status=UNAUTHORIZED` to Keycloak callback.

## Troubleshooting

- If Keycloak returns `Unexpected response from authentication device`, make sure:
  - This server is running and reachable.
  - It returns HTTP 200/JSON for `POST /`.
  - The callback succeeds (check logs after auto-approve).