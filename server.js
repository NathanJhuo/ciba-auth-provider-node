// server.js (ESM 版本)
import express from "express";

const app = express();

const PORT = process.env.PORT || 3000;
const KC_BASE_URL = process.env.KC_BASE_URL || "http://127.0.0.1:8080";
const REALM = process.env.REALM || "master";

app.use(express.json());

function maskJwt(jwt) {
  if (!jwt || typeof jwt !== "string") return jwt;
  const parts = jwt.split(".");
  if (parts.length < 3) return jwt.slice(0, 12) + "...";
  return parts[0] + ".***." + parts[2].slice(0, 8) + "...";
}

function decodeJwtPayload(jwt) {
  try {
    const parts = jwt.split(".");
    if (parts.length !== 3) return null;
    const json = Buffer.from(parts[1], "base64").toString("utf8");
    return JSON.parse(json);
  } catch {
    return null;
  }
}

function handleNotification(req, res) {
  console.log("=== Received CIBA notification ===");

  const authHeader = req.headers["authorization"] || "";
  const bearer = authHeader.replace(/^Bearer\s+/i, "").trim();

  console.log("Headers:", {
    authorization: maskJwt(authHeader),
    "content-type": req.headers["content-type"],
    "user-agent": req.headers["user-agent"],
  });

  console.log("Body:", req.body);

  if (bearer) {
    const payload = decodeJwtPayload(bearer);
    if (payload) {
      console.log("Decoded JWT payload:", {
        iss: payload.iss,
        aud: payload.aud,
        exp: payload.exp,
        iat: payload.iat,
      });
    } else {
      console.log("⚠️  Failed to decode JWT payload.");
    }
  } else {
    console.log("⚠️  No Authorization Bearer received.");
  }

  // auth_req_id 會用來 callback
  const authReqId = req.body?.auth_req_id || "${AUTH_REQ_ID}";
  const callbackUrl = `${KC_BASE_URL}/realms/${REALM}/protocol/openid-connect/ext/ciba/auth/callback`;

  res.status(201).json({ received: true });

  console.log("\n=== Use this curl to callback Keycloak (approve) ===");
  console.log(`curl -X POST \\
  '${callbackUrl}' \\
  -H 'Authorization: Bearer ${bearer || "<PASTE_BEARER_TOKEN_HERE>"}' \\
  -H 'Content-Type: application/json' \\
  -d '{"auth_req_id":"${authReqId}","status":"SUCCEED"}'\n`);

  console.log("=== Or deny ===");
  console.log(`curl -X POST \\
  '${callbackUrl}' \\
  -H 'Authorization: Bearer ${bearer || "<PASTE_BEARER_TOKEN_HERE>"}' \\
  -H 'Content-Type: application/json' \\
  -d '{"auth_req_id":"${authReqId}","status":"UNAUTHORIZED"}'\n`);
}

app.post("/", handleNotification);
app.post("/ciba/notify", handleNotification);

app.listen(PORT, () => {
  console.log(`CIBA Auth Provider listening on http://localhost:${PORT}`);
  console.log(`KC_BASE_URL=${KC_BASE_URL}`);
  console.log(`REALM=${REALM}`);
  console.log("Waiting for Keycloak backchannel notification…");
});

