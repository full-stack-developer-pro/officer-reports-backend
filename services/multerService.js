const multer = require("multer");
const { CloudinaryStorage } = require("multer-storage-cloudinary");
const cloudinary = require("cloudinary").v2;

cloudinary.config({
  cloud_name: process.env.CLOUD_NAME,
  api_key: process.env.CLOUD_API_KEY,
  api_secret: process.env.CLOUD_SECRET_KEY,
});

const allowedImageFormats = [
  "jpg",
  "png",
  "jpeg",
  "JPG",
  "PNG",
  "JPEG",
  "gif",
  "GIF",
  "bmp",
  "BMP",
  "tiff",
  "TIFF",
  "webp",
  "WEBP",
  "jfif",
  "JFIF",
  "pjpeg",
  "PJPEG",
  "pjp",
  "PJP",
  "apng",
  "APNG",
  "avif",
  "AVIF",
  "svg",
  "SVG",
  "ico",
  "ICO",
  "cur",
  "CUR",
  "psd",
  "PSD",
  "ai",
  "AI",
  "eps",
  "EPS",
  "tga",
  "TGA",
  "dds",
  "DDS",
  "dpx",
  "DPX",
  "cin",
  "CIN",
  "hdr",
  "HDR",
  "exr",
  "EXR",
  "pcx",
  "PCX",
  "wmf",
  "WMF",
  "emf",
  "EMF",
  "3fr",
  "3FR",
  "arw",
  "ARW",
  "bay",
  "BAY",
  "cap",
  "CAP",
  "cr2",
  "CR2",
  "cr3",
  "CR3",
  "crw",
  "CRW",
  "dcs",
  "DCS",
  "dng",
  "DNG",
  "drf",
  "DRF",
  "erf",
  "ERF",
  "fff",
  "FFF",
  "gpr",
  "GPR",
  "iiq",
  "IIQ",
  "k25",
  "K25",
  "kdc",
  "KDC",
  "mdc",
  "MDC",
  "mef",
  "MEF",
  "mos",
  "MOS",
  "mrw",
  "MRW",
  "nef",
  "NEF",
  "nrw",
  "NRW",
  "orf",
  "ORF",
  "pef",
  "PEF",
  "ptx",
  "PTX",
  "pxn",
  "PXN",
  "raf",
  "RAF",
  "raw",
  "RAW",
  "rdc",
  "RDC",
  "rw2",
  "RW2",
  "rwz",
  "RWZ",
  "sr2",
  "SR2",
  "srf",
  "SRF",
  "srw",
  "SRW",
  "x3f",
  "X3F",
  "heic",
  "HEIC",
  "heif",
  "HEIF",
  "jp2",
  "JP2",
  "j2k",
  "J2K",
  "jpf",
  "JPF",
  "jpx",
  "JPX",
  "jpm",
  "JPM",
  "mj2",
  "MJ2",
  "wbmp",
  "WBMP",
  "xbm",
  "XBM",
  "xpm",
  "XPM",
  "sgi",
  "SGI",
  "ras",
  "RAS",
];
const allowedVideoFormats = [
  "mp4",
  "mov",
  "avi",
  "MP4",
  "MOV",
  "AVI",
  "wmv",
  "WMV",
  "flv",
  "FLV",
  "mkv",
  "MKV",
];
const allowedFileFormats = [
  "pdf",
  "doc",
  "docx",
  "xls",
  "xlsx",
  "ppt",
  "pptx",
  "txt",
  "csv",
  "PDF",
  "DOC",
  "DOCX",
  "XLS",
  "XLSX",
  "PPT",
  "PPTX",
  "TXT",
  "CSV",
];

const storage = new CloudinaryStorage({
  cloudinary: cloudinary,
  params: async (req, file) => {
    const fileExtension = file.originalname.split(".").pop().toLowerCase();
    let resourceType = "auto";
    let format = fileExtension;

    // Normalize JPEG variants for Cloudinary
    if (["jfif", "pjpeg", "pjp"].includes(fileExtension)) {
      format = "jpg";
    }

    if (allowedImageFormats.includes(fileExtension)) {
      resourceType = "image";
    } else if (allowedVideoFormats.includes(fileExtension)) {
      resourceType = "video";
    } else if (allowedFileFormats.includes(fileExtension)) {
      resourceType = "raw";
      format = fileExtension;
    }

    return {
      folder: "uploads",
      resource_type: resourceType,
      public_id: `${Date.now()}_${file.originalname.split(".")[0]}`,
      format: format,
    };
  },
});

const fileFilter = (req, file, cb) => {
  const fileExtension = file.originalname.split(".").pop().toLowerCase();

  const allowedFormats = [
    ...allowedImageFormats,
    ...allowedVideoFormats,
    ...allowedFileFormats,
  ].map((f) => f.toLowerCase());

  if (allowedFormats.includes(fileExtension)) {
    cb(null, true);
  } else {
    const error = new Error(
      `Invalid file format. Only ${allowedFormats.join(", ")} files are allowed.`,
    );
    error.status = 400;
    cb(error, false);
  }
};

const upload = multer({
  storage: storage,
  limits: { fileSize: 50 * 1024 * 1024 },
  fileFilter: fileFilter,
});

module.exports = upload;

module.exports.deleteCloudinaryFiles = async (attachments = []) => {
  try {
    if (!attachments.length) return;

    const imageIds = [];
    const videoIds = [];
    const rawIds = [];

    attachments.forEach((file) => {
      if (typeof file === "string") {
        const publicId = getPublicIdFromUrl(file);
        if (publicId) imageIds.push(publicId);
        return;
      }

      const { public_id, resource_type } = file;

      if (!public_id) return;

      switch (resource_type) {
        case "video":
          videoIds.push(public_id);
          break;
        case "raw":
          rawIds.push(public_id);
          break;
        default:
          imageIds.push(public_id);
      }
    });

    await Promise.all([
      imageIds.length &&
        cloudinary.api.delete_resources(imageIds, { resource_type: "image" }),

      videoIds.length &&
        cloudinary.api.delete_resources(videoIds, { resource_type: "video" }),

      rawIds.length &&
        cloudinary.api.delete_resources(rawIds, { resource_type: "raw" }),
    ]);

  } catch (error) {
    console.error("Cloudinary delete failed:", error.message);
  }
}

// const multer = require('multer');

// const storage = multer.diskStorage({
//     destination: function (req, file, cb) {
//         cb(null, 'uploads');
//     },
//     filename: function (req, file, cb) {
//         cb(null, file.originalname);
//     },
// });

// const upload = multer({ storage: storage });

// module.exports = upload
