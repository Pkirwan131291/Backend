const messageUtil = require("../utilities/message");
const {
  successResponse,
  notFoundResponse,
  serverErrorResponse,
  badRequestErrorResponse,
} = require("../utilities/response");
const LocationServices = require("../services/locationService");
const deviceServices = require("../services/deviceService");

class EditLocaton {
  updateLocation = async (req, res) => {
    try {
      const { userId, role_id, organization_id, location_ids } = req;
      const { id } = req.params;
      const data = req.body;

      const findOrganizationForOneLocation =
        await LocationServices.getLocationWithOrganization({
          locationIdFromParams: id,
        });
      const findDevice = await deviceServices.getDevices({
        locationIds: [id],
      });
      const findUsersForLocation =
        await LocationServices.getUsersForLocationById({
          locationId: id,
        });

      if (
        findDevice.length > 0 &&
        findOrganizationForOneLocation?.organization_id !== data.organization_id
      ) {
        return badRequestErrorResponse(
          res,
          `To change the organization for that location, you must change the location of the devices and remove all users in that location`
        );
      } else if (
        findUsersForLocation.length > 0 &&
        findOrganizationForOneLocation?.organization_id !== data.organization_id
      ) {
        return badRequestErrorResponse(
          res,
          `To change the organization for that location, you must remove all users in that location`
        );
      }

      const location = await LocationServices.updateLocationById({ id }, data);
      if (location[0] === 0) {
        return notFoundResponse(res, messageUtil.Not_Found);
      }
      return successResponse(res, messageUtil.Update_Success, location);
    } catch (err) {
      return serverErrorResponse(res, err);
    }
  };
}

module.exports = new EditLocaton();
