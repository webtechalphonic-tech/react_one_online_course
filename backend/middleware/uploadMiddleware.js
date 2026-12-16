const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { ApiError } = require('../utils/apiResponse');
const { getCloudinaryClient } = require('../config/cloudinary');

const uploadDir = path.join(__dirname, '..', 'uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const ALLOWED_EXTENSIONS = new Set([
  '.jpg',
  '.jpeg',
  '.png',
  '.webp',
  '.gif',
  '.svg',
  '.mp4',
  '.webm',
  '.mov',
  '.mp3',
  '.wav',
  '.ogg',
  '.m4a',
  '.pdf',
  '.doc',
  '.docx',
  '.zip',
  '.ppt',
  '.pptx',
  '.woff',
  '.woff2',
  '.ttf',
  '.otf',
]);

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, uploadDir);
  },
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const safeBase = path
      .basename(file.originalname, ext)
      .replace(/[^a-zA-Z0-9_-]/g, '_')
      .slice(0, 45);
    cb(null, `${Date.now()}-${Math.random().toString(36).slice(2, 6)}-${safeBase}${ext}`);
  },
});

const fileFilter = (_req, file, cb) => {
  const ext = path.extname(file.originalname).toLowerCase();
  if (!ALLOWED_EXTENSIONS.has(ext)) {
    return cb(new ApiError(400, `Unsupported file format: ${ext}`), false);
  }
  cb(null, true);
};

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 150 * 1024 * 1024,
  },
});

function detectFileCategory(mimeType = '', ext = '') {
  if (
    mimeType.startsWith('image/') ||
    ['.jpg', '.jpeg', '.png', '.webp', '.gif', '.svg'].includes(ext)
  ) {
    return 'image';
  }
  if (mimeType.startsWith('video/') || ['.mp4', '.webm', '.mov'].includes(ext)) {
    return 'video';
  }
  if (mimeType.startsWith('audio/') || ['.mp3', '.wav', '.ogg', '.m4a'].includes(ext)) {
    return 'audio';
  }
  if (mimeType === 'application/pdf' || ext === '.pdf') {
    return 'pdf';
  }
  return 'document';
}

function readLocalImageDimensions(filePath, ext) {
  try {
    const buf = fs.readFileSync(filePath);
    // PNG IHDR header dimensions at offset 16..24
    if (ext === '.png' && buf.length >= 24 && buf.toString('ascii', 1, 4) === 'PNG') {
      return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
    }
    // GIF header dimensions at offset 6..10
    if (ext === '.gif' && buf.length >= 10) {
      return { width: buf.readUInt16LE(6), height: buf.readUInt16LE(8) };
    }
    // JPEG SOF0/SOF2 marker scan
    if ((ext === '.jpg' || ext === '.jpeg') && buf.length > 4 && buf[0] === 0xff && buf[1] === 0xd8) {
      let offset = 2;
      while (offset < buf.length - 9) {
        if (buf[offset] !== 0xff) {
          offset++;
          continue;
        }
        const marker = buf[offset + 1];
        if (marker === 0xc0 || marker === 0xc2) {
          return {
            height: buf.readUInt16BE(offset + 5),
            width: buf.readUInt16BE(offset + 7),
          };
        }
        const segLen = buf.readUInt16BE(offset + 2);
        offset += 2 + segLen;
      }
    }
  } catch {
    // non-fatal
  }
  return { width: 0, height: 0 };
}

async function processUploadedFile(file, folder = 'edupro') {
  const ext = path.extname(file.originalname).toLowerCase();
  const fileType = detectFileCategory(file.mimetype, ext);
  const dims = fileType === 'image' ? readLocalImageDimensions(file.path, ext) : { width: 0, height: 0 };
  const cloudinary = await getCloudinaryClient();

  if (cloudinary) {
    try {
      const resourceType =
        fileType === 'video' || fileType === 'audio'
          ? 'video'
          : fileType === 'image'
          ? 'image'
          : 'raw';
      const uploaded = await cloudinary.uploader.upload(file.path, {
        folder,
        resource_type: resourceType,
      });
      fs.unlink(file.path, () => {});
      return {
        url: uploaded.secure_url,
        publicId: uploaded.public_id,
        fileType,
        fileName: file.originalname,
        mimeType: file.mimetype,
        size: file.size,
        width: uploaded.width || dims.width || 0,
        height: uploaded.height || dims.height || 0,
      };
    } catch (err) {
      console.warn('[Cloudinary] Upload fallback to persistent /uploads storage:', err.message);
    }
  }

  return {
    url: `/uploads/${file.filename}`,
    publicId: file.filename,
    fileType,
    fileName: file.originalname,
    mimeType: file.mimetype,
    size: file.size,
    width: dims.width,
    height: dims.height,
  };
}

module.exports = { upload, processUploadedFile, detectFileCategory };
