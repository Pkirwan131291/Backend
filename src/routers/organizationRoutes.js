var express = require("express");
const organization = require("../controllers/organizationController");
const { checkToken } = require("../utilities/authToken");
const edit = require("../controllers/editOrganizationController");
var router = express.Router();

router.post("/create", checkToken, organization.CreateOrganization);

router.get(
  "/byId/:organizationId",
  checkToken,
  organization.GetOrganizationById
);

router.get(
  "/:organizationId/employees/",
  checkToken,
  organization.GetEmployees
);

router.put("/update/:id", checkToken, edit.editOrganization);

//router.post("/create", checkToken, organization.CreateOrganization);

// router.get(
//   "/getById/:organizationId",
//   // checkToken,
//   organization.GetOrganizationById
// );
// router.get(
//   "/:organizationId/employees/",
//   // checkToken,
//   organization.GetEmployees
// );

router.get("/all", checkToken, organization.GetAllOrganization);

router.get(
  "/get-analytics/:organizationId",
  checkToken,
  organization.GetAnalyticsByOrganization
);

module.exports = router;
