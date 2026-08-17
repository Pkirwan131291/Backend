var express = require("express");
const userRouter = require("./userRoutes");
const quizRouter = require("./quizRoutes");
const organizationRouter = require("./organizationRoutes");
const locationRouter = require("./locationRoutes");
const invitesRouter = require("./invitesRoutes");
const coursesProgressRouter = require("./coursesProgressRoutes");
const coursesRouter = require("./coursesRoutes");
const certificateRouter = require("./certificateRoutes");
const deviceRouter = require("./deviceRouter");
const roleRouter = require("./roleRoutes");
const statsRouter = require("./statsRouter");
var router = express.Router();


router.use("/user", userRouter);
router.use("/quiz", quizRouter);
router.use("/location", locationRouter);
router.use("/invites", invitesRouter);
router.use("/coursesProgress", coursesProgressRouter);
router.use("/courses", coursesRouter);
router.use("/certificate", certificateRouter);
router.use("/device", deviceRouter);
router.use("/organization", organizationRouter);
router.use("/role", roleRouter);
router.use("/stats", statsRouter);

module.exports = router;
