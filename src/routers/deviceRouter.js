var express = require("express");
const device = require("../controllers/deviceController");
const { checkToken } = require("../utilities/authToken");
var router = express.Router();

//Hard code
//router.post("/locationDevices", checkToken, device.GetLocationDevices);
router.get("/organizationDevices", checkToken, device.GetOrganizationDevices);
//????
//router.post("/organizationDevices", checkToken, device.GetOrganizationDevices);
//???
// router.get("/getOrganization/:coursesProgressId", device.GetDeviceById);
router.put("/update/:id", checkToken, device.UpdateDevice);
router.post("/create", checkToken, device.CreateDevice);
router.get("/getById/:coursesProgressId", checkToken, device.GetDeviceById);
router.get("/getAll", checkToken, device.GetAllDevice);
router.get(
  "/dashboard/location/:id",
  checkToken,
  device.GetDashboardLocationDevices
);

router.get(
  "/dashboard/organization/:organizationId",
  checkToken,
  device.GetDashboardData
);

router.get(
  "/dashboard/organization/",
  checkToken,
  device.GetAllOrganizationData
);

router.get(
  "/get-analytics/:deviceId/:organizationId",
  checkToken,
  device.GetAnalyticsByDevice
);

router.get("/usage-time", checkToken, device.GetDeviceUsageTime);

module.exports = router;
