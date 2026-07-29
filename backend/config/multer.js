const multer = require("multer");
const path = require("path");

// Configuration de stockage
const storage = multer.diskStorage({
  destination(req, file, cb) {
    cb(null, "uploads/");
  },
  filename(req, file, cb) {
    // Garder l'extension originale et un nom unique
    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
    cb(
      null,
      file.fieldname + "-" + uniqueSuffix + path.extname(file.originalname)
    );
  },
});

// Filtre (Ghir PDF li masmou7)
const checkFileType = (file, cb) => {
  // Autoriser : Images, PDF, Docs, Audio
  const filetypes =
    /jpeg|jpg|png|gif|pdf|doc|docx|xls|xlsx|ppt|pptx|txt|csv|webm|mp3|mp4|wav|ogg/;
  const extname = filetypes.test(path.extname(file.originalname).toLowerCase());
  const mimetype = filetypes.test(file.mimetype);

  if (extname) {
    // On est un peu plus souple sur le mimetype car parfois ça bug avec les docs
    return cb(null, true);
  } else {
    cb(new Error("Format de fichier non supporté !"));
  }
};

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // Max 10MB
  fileFilter: function (req, file, cb) {
    checkFileType(file, cb);
  },
});

module.exports = upload;
