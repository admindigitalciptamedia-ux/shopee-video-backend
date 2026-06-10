const crypto = require("crypto");

const allowedOrigins = String(process.env.ALLOWED_ORIGINS || "")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

function sendCors(req, res) {
  const origin = req.headers.origin;
  if (!origin || allowedOrigins.length === 0 || allowedOrigins.includes(origin)) {
    res.setHeader("Access-Control-Allow-Origin", origin || "*");
  }

  res.setHeader("Access-Control-Allow-Methods", "GET,POST,OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
}

function handleOptions(req, res) {
  sendCors(req, res);
  if (req.method === "OPTIONS") {
    res.status(204).end();
    return true;
  }
  return false;
}

function json(res, status, payload) {
  res.status(status).json(payload);
}

function isAllowedShopeeUrl(value) {
  try {
    const parsed = new URL(value);
    const hostname = parsed.hostname.replace(/^www\./, "");
    const allowedHosts = ["shopee.co.id", "shopee.com"];
    return parsed.protocol === "https:" && allowedHosts.some((host) => hostname === host || hostname.endsWith(`.${host}`));
  } catch {
    return false;
  }
}

function isAllowedMediaUrl(value) {
  try {
    const parsed = new URL(value);
    return parsed.protocol === "https:" && /\.(mp4|m3u8)(\?|$)/i.test(parsed.href);
  } catch {
    return false;
  }
}

function base64url(input) {
  return Buffer.from(input).toString("base64url");
}

function unbase64url(input) {
  return Buffer.from(input, "base64url").toString("utf8");
}

function getSecret() {
  return process.env.DOWNLOAD_SECRET || process.env.VERCEL_URL || "ganti-download-secret";
}

function sign(payload) {
  return crypto.createHmac("sha256", getSecret()).update(payload).digest("base64url");
}

function createDownloadToken(videoUrl, fileName) {
  const ttlMs = Number(process.env.DOWNLOAD_TTL_MS || 600000);
  const payload = base64url(
    JSON.stringify({
      exp: Date.now() + ttlMs,
      fileName,
      videoUrl
    })
  );

  return `${payload}.${sign(payload)}`;
}

function resolveDownloadToken(token) {
  const [payload, signature] = String(token || "").split(".");
  if (!payload || !signature || sign(payload) !== signature) return null;

  try {
    const data = JSON.parse(unbase64url(payload));
    if (!data.exp || data.exp < Date.now()) return null;
    if (!isAllowedMediaUrl(data.videoUrl)) return null;
    return data;
  } catch {
    return null;
  }
}

function unique(values) {
  return [...new Set(values.filter(Boolean))];
}

function normalizeUrl(value, baseUrl) {
  try {
    return new URL(value, baseUrl).href;
  } catch {
    return null;
  }
}

module.exports = {
  createDownloadToken,
  handleOptions,
  isAllowedMediaUrl,
  isAllowedShopeeUrl,
  json,
  normalizeUrl,
  resolveDownloadToken,
  sendCors,
  unique
};
