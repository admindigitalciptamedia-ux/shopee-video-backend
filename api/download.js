const {
  handleOptions,
  json,
  resolveDownloadToken,
  sendCors
} = require("./_shared");

const maxDownloadBytes = Number(process.env.MAX_DOWNLOAD_BYTES || 250000000);

module.exports = async function handler(req, res) {
  if (handleOptions(req, res)) return;
  sendCors(req, res);

  if (req.method !== "GET") {
    json(res, 405, { message: "Gunakan metode GET." });
    return;
  }

  const record = resolveDownloadToken(req.query.id);
  if (!record) {
    json(res, 400, { message: "Link unduhan sudah kedaluwarsa atau tidak valid." });
    return;
  }

  try {
    const upstream = await fetch(record.videoUrl, {
      headers: {
        Referer: "https://shopee.co.id/",
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0 Safari/537.36"
      }
    });

    if (!upstream.ok || !upstream.body) {
      json(res, 502, { message: "File video tidak dapat diambil." });
      return;
    }

    const contentLength = Number(upstream.headers.get("content-length") || 0);
    if (contentLength > maxDownloadBytes) {
      json(res, 413, { message: "Ukuran video melebihi batas server." });
      return;
    }

    res.setHeader("Content-Type", upstream.headers.get("content-type") || "video/mp4");
    res.setHeader("Content-Disposition", `attachment; filename="${record.fileName || "video-shopee.mp4"}"`);

    const reader = upstream.body.getReader();
    let downloaded = 0;

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      downloaded += value.byteLength;
      if (downloaded > maxDownloadBytes) {
        res.destroy(new Error("Ukuran video melebihi batas server."));
        return;
      }

      res.write(Buffer.from(value));
    }

    res.end();
  } catch (error) {
    json(res, 502, {
      message: "Gagal mengunduh video.",
      detail: process.env.NODE_ENV === "production" ? undefined : error.message
    });
  }
};
