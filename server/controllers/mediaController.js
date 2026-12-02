const AppError = require("../utils/AppError");
const { saveFile, findFile, openStream } = require("../utils/media");

// POST /api/media  (multipart, field "file")  -> { url, type, fileId }
async function upload(req, res) {
  if (!req.file) throw new AppError("Choose a photo or video to upload");
  const type = req.file.mimetype.startsWith("video/") ? "video" : "image";
  const fileId = await saveFile({ buffer: req.file.buffer, filename: req.file.originalname, contentType: req.file.mimetype, ownerId: req.user._id });
  res.status(201).json({ success: true, media: { url: `/api/media/${fileId}`, type, fileId } });
}

// GET /api/media/:id   (supports Range requests so videos can be scrubbed)
async function stream(req, res) {
  const file = await findFile(req.params.id).catch(() => null);
  if (!file) throw new AppError("File not found", 404);

  const size = file.length;
  res.set({ "Content-Type": file.metadata?.contentType || "application/octet-stream", "Accept-Ranges": "bytes", "Cache-Control": "public, max-age=604800, immutable" });

  const range = /bytes=(\d*)-(\d*)/.exec(req.headers.range || "");
  if (range) {
    const start = range[1] ? parseInt(range[1], 10) : 0;
    const end = range[2] ? Math.min(parseInt(range[2], 10), size - 1) : size - 1;
    if (start >= size || start > end) {
      res.status(416).set("Content-Range", `bytes */${size}`).end();
      return;
    }
    res.status(206).set({ "Content-Range": `bytes ${start}-${end}/${size}`, "Content-Length": end - start + 1 });
    openStream(file._id, { start, end: end + 1 }).pipe(res);
    return;
  }
  res.set("Content-Length", size);
  openStream(file._id).pipe(res);
}

module.exports = { upload, stream };
