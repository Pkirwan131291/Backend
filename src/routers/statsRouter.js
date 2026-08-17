var express = require("express");
const stats = require("../controllers/statsController");
const { checkToken } = require("../utilities/authToken");
var router = express.Router();

router.get("/", stats.CreateStats);

// New routes with email validation
router.post("/raw-data", checkToken, stats.addRawData);
router.delete("/raw-data", checkToken, stats.deleteRawData);

module.exports = router;
