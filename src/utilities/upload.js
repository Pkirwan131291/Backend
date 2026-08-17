const multerS3 = require("multer-s3-v2"); //version 2 is working....
const multer = require("multer");
const path = require("path");
const aws = require("aws-sdk");
aws.config.update({ region: process.env.COGNITO_REGION });

require("dotenv").config();

const s3 = new aws.S3({
  accessKeyId: process.env.accessKeyID,
  secretAccessKey: process.env.secretAccessKey,
  Bucket: process.env.bucketName,
});

// "aws-sdk": "^2.1231.0"
const multipleImageUpload = multer({
  storage: multerS3({
    s3: s3,
    bucket: process.env.bucketName,
    acl: "public-read",
    contentType: multerS3.AUTO_CONTENT_TYPE, // very important

    key: function (req, file, cb) {
      cb(
        null,
        path.basename(file.originalname, path.extname(file.originalname)) +
          "-" +
          Date.now() +
          path.extname(file.originalname)
      );
    },
  }),
  limits: { fileSize: 50 * 1024 * 1024 }, // Increased to 50MB (50 * 1024 * 1024 bytes)
  fileFilter: function (req, file, cb) {
    checkFileType(file, cb);
  },
});

const singleFileUpload = multer({
  storage: multerS3({
    s3: s3,
    bucket: process.env.bucketName,
    acl: "public-read",
    contentType: multerS3.AUTO_CONTENT_TYPE, // very important
    key: function (req, file, cb) {
      cb(
        null,
        path.basename(file.originalname, path.extname(file.originalname)) +
          "-" +
          Date.now() +
          path.extname(file.originalname)
      );
    },
  }),
  limits: { fileSize: 50 * 1024 * 1024 }, // Increased to 50MB (50 * 1024 * 1024 bytes)
  fileFilter: function (req, file, cb) {
    checkFileType(file, cb);
  },
});

// Error handling middleware for multer errors
const handleMulterError = (err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    if (err.code === "LIMIT_FILE_SIZE") {
      return res.status(413).json({
        success: false,
        message: "File size too large. Maximum file size is 50MB.",
      });
    }
    return res.status(400).json({
      success: false,
      message: `Upload error: ${err.message}`,
    });
  }
  next(err);
};

function checkFileType(file, cb) {
  // Allowed ext - expanded to include more file types
  const filetypes =
    /jpeg|jpg|png|gif|webp|pdf|doc|docx|xls|xlsx|ppt|pptx|csv|txt|zip|rar/;
  // Check ext
  const extname = filetypes.test(path.extname(file.originalname).toLowerCase());
  // Check mime
  const mimetype = filetypes.test(file.mimetype);
  if (mimetype && extname) {
    return cb(null, true);
  } else {
    cb("Error: Unsupported file type. Please upload a supported file type.");
  }
}

module.exports = {
  singleFileUpload,
  multipleImageUpload,
  handleMulterError,
};
