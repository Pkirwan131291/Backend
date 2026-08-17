var express = require("express");
const courses = require("../controllers/coursesController");
const { checkToken } = require("../utilities/authToken");
var router = express.Router();

router.post("/sendReminder", checkToken, courses.SendReminder);
// router.post("/create", checkToken, courses.CreateCourses);
// router.get("/getById/:CoursesId", checkToken, courses.GetCoursesById);
// router.get("/getAll", checkToken, courses.GetAllCourses);
// router.patch("/update/:CoursesId", checkToken, courses.UpdateCourses);

module.exports = router;
