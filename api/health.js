const { handleOptions, sendCors } = require("./_shared");

module.exports = async function handler(req, res) {
  if (handleOptions(req, res)) return;
  sendCors(req, res);
  res.status(200).json({ ok: true });
};
