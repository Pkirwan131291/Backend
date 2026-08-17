var express = require("express");
const certificate = require("../controllers/certificateController");
const { checkToken } = require("../utilities/authToken");
var router = express.Router();

// router.post("/create", certificate.CreateCertificate);
// router.get(
//   "/getById/:certificateId",
//   checkToken,
//   certificate.GetCertificateById
// );

router.post(
  "/getByUserIdCourse/:courseId",
  checkToken,
  certificate.GetCertificateByCourseId
);
// router.get("/getAll", certificate.GetAllCertificate);
// router.patch("/update/:certificateId", certificate.UpdateCertificate);

module.exports = router;
