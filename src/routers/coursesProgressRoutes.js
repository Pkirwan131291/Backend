var express = require("express");
const coursesProgress = require("../controllers/coursesProgressController");
const { checkToken } = require("../utilities/authToken");
var router = express.Router();

// router.post("/create", coursesProgress.CreateCoursesProgress);
// router.get(
//   "/getById/:coursesProgressId",
//   coursesProgress.GetCoursesProgressById
// );

router.post("/getAll", checkToken, coursesProgress.GetAllCoursesProgress);
router.patch(
  "/update/:coursesProgressId",
  checkToken,
  coursesProgress.UpdateCoursesProgress
);

module.exports = router;
