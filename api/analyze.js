const chromium = require("@sparticuz/chromium");
const { chromium: playwrightChromium } = require("playwright-core");
const {
  createDownloadToken,
  handleOptions,
  isAllowedMediaUrl,
  isAllowedShopeeUrl,
  json,
  normalizeUrl,
  sendCors,
  unique
} = require("./_shared");

const requestTimeoutMs = Number(process.env.REQUEST_TIMEOUT_MS || 25000);

async function collectVideoCandidates(page, sourceUrl) {
  const pageData = await page.evaluate(() => {
    const attrs = ["src", "content", "href"];
    const candidates = [];

    document.querySelectorAll("video, source, meta, link, script").forEach((node) => {
      attrs.forEach((attr) => {
        const value = node.getAttribute(attr);
        if (value) candidates.push(value);
      });

      if (node.tagName.toLowerCase() === "script") {
        const text = node.textContent || "";
        const matches = text.match(/https?:\\?\/\\?\/[^"'\\\s]+?(?:\.mp4|\.m3u8)(?:\?[^"'\\\s]*)?/gi);
        if (matches) candidates.push(...matches.map((item) => item.replace(/\\\//g, "/")));
      }
    });

    return candidates;
  });

  return unique(pageData.map((item) => normalizeUrl(item, sourceUrl))).filter(isAllowedMediaUrl);
}

async function findVideoUrl(sourceUrl) {
  let browser;

  try {
    browser = await playwrightChromium.launch({
      args: chromium.args,
      executablePath: await chromium.executablePath(),
      headless: chromium.headless
    });

    const context = await browser.newContext({
      userAgent:
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0 Safari/537.36",
      viewport: { width: 1366, height: 900 }
    });
    const page = await context.newPage();
    const networkCandidates = [];

    page.on("response", (response) => {
      const url = response.url();
      if (isAllowedMediaUrl(url)) networkCandidates.push(url);
    });

    await page.goto(sourceUrl, { timeout: requestTimeoutMs, waitUntil: "domcontentloaded" });
    await page.waitForTimeout(3500);

    const domCandidates = await collectVideoCandidates(page, sourceUrl);
    const candidates = unique([...networkCandidates, ...domCandidates]);
    return candidates.find((candidate) => /\.mp4(\?|$)/i.test(candidate)) || candidates[0] || null;
  } finally {
    if (browser) await browser.close();
  }
}

module.exports = async function handler(req, res) {
  if (handleOptions(req, res)) return;
  sendCors(req, res);

  if (req.method !== "POST") {
    json(res, 405, { message: "Gunakan metode POST." });
    return;
  }

  const sourceUrl = String(req.body?.url || "").trim();

  if (!isAllowedShopeeUrl(sourceUrl)) {
    json(res, 400, { message: "URL harus berupa link HTTPS Shopee yang valid." });
    return;
  }

  try {
    const videoUrl = await findVideoUrl(sourceUrl);
    if (!videoUrl) {
      json(res, 404, {
        message: "Video tidak ditemukan. Pastikan link dapat diakses publik dan halaman memang memiliki video."
      });
      return;
    }

    const fileName = `video-shopee-${Date.now()}.mp4`;
    json(res, 200, {
      downloadId: createDownloadToken(videoUrl, fileName),
      fileName,
      videoUrl
    });
  } catch (error) {
    json(res, 502, {
      message: "Gagal membaca halaman Shopee. Coba lagi atau periksa akses server Vercel.",
      detail: process.env.NODE_ENV === "production" ? undefined : error.message
    });
  }
};
