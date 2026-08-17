var express = require("express");
const location = require("../controllers/locationController");
const { checkToken } = require("../utilities/authToken");
const editLocation = require("../controllers/editLocationsController");
var router = express.Router();

router.put("/update/:id", checkToken, editLocation.updateLocation);
router.post("/create", checkToken, location.CreateLocation);
// router.get("/getById/:locationId", checkToken, location.GetLocationById);

router.get("/getAll", checkToken, location.GetAllLocation);
router.post(
  "/employeesForLocations",
  checkToken,
  location.GetEmployeesForLocations
);
//router.get("/restaurantStats", checkToken, location.GetRestaurantStats);
router.get("/restaurantStats/:id?", checkToken, location.GetRestaurantStats);

//router.patch("/updateMany", checkToken, location.UpdateManyLocation);
router.post("/location", checkToken, location.GetLocationData);

router.get(
  "/get-analytics/:locationId",
  checkToken,
  location.GetAnalyticsByLocation
);

module.exports = router;
