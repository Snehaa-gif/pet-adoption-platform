// Photos and videos are stored in MongoDB (GridFS), so they survive restarts of the server
const mongoose = require("mongoose");

const BUCKET = "pet_media";

function bucket() {
  return new mongoose.mongo.GridFSBucket(mongoose.connection.db, { bucketName: BUCKET });
}

function saveFile({ buffer, filename, contentType, ownerId }) {
  return new Promise((resolve, reject) => {
    const upload = bucket().openUploadStream(filename, { metadata: { contentType, owner: ownerId } });
    upload.on("error", reject);
    upload.on("finish", () => resolve(upload.id));
    upload.end(buffer);
  });
}

async function findFile(id) {
  const [file] = await bucket().find({ _id: new mongoose.Types.ObjectId(id) }).toArray();
  return file || null;
}

function openStream(id, options) {
  return bucket().openDownloadStream(new mongoose.Types.ObjectId(id), options);
}

async function deleteFiles(ids) {
  for (const id of ids.filter(Boolean)) {
    try {
      await bucket().delete(new mongoose.Types.ObjectId(id));
    } catch {
      // already gone
    }
  }
}

module.exports = { saveFile, findFile, openStream, deleteFiles };
