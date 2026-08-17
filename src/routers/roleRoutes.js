var express = require("express");
const role = require("../controllers/roleController");
const { checkToken } = require("../utilities/authToken");
var router = express.Router();

// router.post("/create", checkToken, role.CreateRole);
// router.get("/getById/:roleId", checkToken, role.GetLocationById);
router.get("/getAll", checkToken, role.GetAllRole);
// router.patch("/update/:roleId", checkToken, role.updateRoleById);

module.exports = router;
