const LocationServices = require("../services/locationService");
const UserService = require("../services/userService");
const DeviceServices = require("../services/deviceService");
const StatsServices = require("../services/statsService");

const messageUtil = require("../utilities/message");
const {
  successResponse,
  notFoundResponse,
  serverErrorResponse,
  badRequestErrorResponse,
  authorizationErrorResponse,
} = require("../utilities/response");
const { allAccessOrganizations } = require("../config/config");
const { FREQUENCY, PERIOD } = require("../utilities/constants");

const dayjs = require("dayjs");

const { summarizeObjectForAnalytics } = require("../utilities/helpers");

class Location {
  CreateLocation = async (req, res) => {
    const { role_id, organization_id } = req;

    let _org = organization_id;

    if (role_id !== 1 && role_id !== 3) {
      return notFoundResponse(res, messageUtil.AuthorizationError);
    }
    let errors = [];

    const { name, organization_id: location_org } = req.body;

    if (role_id === 3) _org = location_org;

    if (!name) {
      errors.push("Name");
    }

    if (errors.length > 0) {
      errors = errors.join(", ");
      return badRequestErrorResponse(res, messageUtil.Empty_Field + errors);
    }
    try {
      let Location = await LocationServices.createLocation({
        ...req.body,
        organization_id: _org,
      });

      if (!Location) {
        return badRequestErrorResponse(res, messageUtil.RecordNotCreated);
      }

      return successResponse(res, messageUtil.OK, Location);
    } catch (err) {
      return serverErrorResponse(res, err);
    }
  };

  GetAllLocation = async (req, res) => {
    const { userId, role_id, organization_id, location_ids } = req;

    if (role_id === 2 || !userId) {
      return authorizationErrorResponse(res, messageUtil.AuthorizationError);
    }
    let Location;
    try {
      if (role_id === 3 && organization_id === 1) {
        Location = await LocationServices.getAllLocation();
      } else if (role_id === 3) {
        Location = await LocationServices.getAllLocation({ organization_id });
      } else if (role_id === 1) {
        Location = await LocationServices.getAllLocation({
          organization_id,
          id: location_ids,
        });
      }
      if (!Location) {
        return notFoundResponse(res, messageUtil.Not_Found);
      } else {
        return successResponse(res, messageUtil.OK, Location);
      }
    } catch (err) {
      return serverErrorResponse(res, err);
    }
  };

  GetLocationById = async (req, res) => {
    const { locationId } = req.params;

    let Location;

    if (req.role_id !== 1 && req.role_id !== 3) {
      notFoundResponse(res, messageUtil.AuthorizationError);
    }

    try {
      Location = await LocationServices.getLocation({ id: locationId });

      if (!Location) {
        return notFoundResponse(res, messageUtil.Not_Found);
      } else {
        return successResponse(res, messageUtil.OK, Location);
      }
    } catch (err) {
      return serverErrorResponse(res, err);
    }
  };

  UpdateLocation = async (req, res) => {
    let Location;
    const { locationId } = req.params;
    const { userId, role_id, organization_id } = req;

    if (!(role_id === 1 || role_id === 3)) {
      return notFoundResponse(res, messageUtil.AuthorizationError);
    }

    try {
      Location = await LocationServices.updateLocationById(
        { id: locationId },
        { ...req.body }
      );
      if (!Location) {
        return notFoundResponse(res, messageUtil.Not_Found);
      } else {
        Location = await LocationServices.getAllLocation({ ...req.query });
        return successResponse(res, messageUtil.Update_Success, Location);
      }
    } catch (err) {
      return serverErrorResponse(res, err);
    }
  };

  UpdateManyLocation = async (req, res) => {
    let Location;
    const { userId, role_id, organization_id } = req;

    if (!(role_id === 1 || role_id === 3)) {
      return notFoundResponse(res, messageUtil.AuthorizationError);
    }

    try {
      Location = await LocationServices.updateLocationById(
        { ...req.query },
        { ...req.body }
      );

      if (!Location) {
        return notFoundResponse(res, messageUtil.Not_Found);
      } else {
        return successResponse(res, messageUtil.Update_Success, Location);
      }
    } catch (err) {
      return serverErrorResponse(res, err);
    }
  };

  GetLocationData = async (req, res) => {
    try {
      let data = [
        {
          location: "Hilton, Dublin 7, Back Kitchen",
          serialNo: 478651,
          savings: 434.45,
          noOFUsesInLast7Days: 5,
        },
        {
          location: "Hilton, Dublin 7, Back Kitchen",
          serialNo: 478651,
          savings: 400.45,
          noOFUsesInLast7Days: 8,
        },
        {
          location: "Hilton, Dublin 7, Back Kitchen",
          serialNo: 478651,
          savings: 334.45,
          noOFUsesInLast7Days: 10,
        },
      ];

      return successResponse(res, messageUtil.OK, data);
    } catch (error) {
      return serverErrorResponse(res, error);
    }
  };

  GetEmployeesForLocations = async (req, res) => {
    const { userId: user_id, role_id, organization_id } = req;
    const { locations } = req.body;

    if (!user_id) {
      return notFoundResponse(res, messageUtil.AuthorizationError);
    }

    if (role_id === 2) {
      return notFoundResponse(res, messageUtil.AuthorizationError);
    }
    try {
      let users = await LocationServices.getUsersWithCertificates({
        locations: locations,
        organization_id:
          organization_id === 1 && role_id === 3 ? null : organization_id,
      });
      if (!users) {
        return notFoundResponse(res, messageUtil.Not_Found);
      } else {
        return successResponse(res, messageUtil.OK, users);
      }
    } catch (err) {
      return serverErrorResponse(res, err);
    }
  };

  GetRestaurantStats = async (req, res) => {
    let { userId, role_id, organization_id, location_ids } = req;
    const { id } = req.params;
    let locationIds = [];

    if (!userId) {
      return notFoundResponse(res, messageUtil.AuthorizationError);
    }
    // employee
    if (role_id === 2) {
      return notFoundResponse(res, messageUtil.AuthorizationError);
    }

    if (!allAccessOrganizations.includes(organization_id) && !id) {
      return notFoundResponse(res, messageUtil.AuthorizationError);
    } else if (
      !allAccessOrganizations.includes(organization_id) &&
      id &&
      organization_id !== id
    ) {
      //return notFoundResponse(res, messageUtil.AuthorizationError);
      //orLocation
      organization_id;
    } else if (allAccessOrganizations.includes(organization_id) && id) {
      organization_id = id;
    }

    if (role_id === 1) {
      locationIds = location_ids;
    }

    // get restaurants for own organisation
    try {
      let restaurants = await LocationServices.getRestaurantStats({
        organization: organization_id,
        locationIds,
      });
      if (!restaurants) {
        return notFoundResponse(res, messageUtil.Not_Found);
      } else {
        return successResponse(res, messageUtil.OK, restaurants);
      }
    } catch (err) {
      return serverErrorResponse(res, err);
    }
  };

  GetByOrganization = async (req, res) => {
    const { userId, role_id, organization_id } = req;

    if (!userId) {
      return notFoundResponse(res, messageUtil.AuthorizationError);
    }

    if (role_id !== 3) {
      return notFoundResponse(res, messageUtil.AuthorizationError);
    }

    try {
      let restaurants = await LocationServices.getByOrganization({
        organization: organization_id,
      });

      if (!restaurants) {
        return notFoundResponse(res, messageUtil.Not_Found);
      } else {
        return successResponse(res, messageUtil.OK, restaurants);
      }
    } catch (err) {
      return serverErrorResponse(res, err);
    }
  };

  GetAnalyticsByLocation = async (req, res) => {
    const { userId, role_id, organization_id, location_ids } = req;
    const locationIdFromParams = req.params.locationId;
    const frequencyParam = req.query?.frequency || FREQUENCY.daily;
    const periodParam = req.query?.period || PERIOD.last12MonthsData;
    let devices = [];
    let lastPeriodDataObject = {};
    let errors = [];

    if (!userId || !role_id || !organization_id) {
      return authorizationErrorResponse(res, messageUtil.AuthorizationError);
    } else if (!locationIdFromParams) {
      errors.push("location id");
    }

    if (errors.length > 0) {
      errors = errors.join(", ");
      return badRequestErrorResponse(res, messageUtil.Empty_Field + errors);
    }

    if (role_id === 2) {
      return authorizationErrorResponse(res, messageUtil.AuthorizationError);
    }

    const TIME_TO_LITRES = 0.08;

    const currentDate = dayjs().endOf("day");
    const oneYearAgo = currentDate.subtract(1, "year");
    const epochOneYearAgo = oneYearAgo.unix();

    try {
      if (role_id === 3) {
        devices = await DeviceServices.getDevices({
          locationIds: [locationIdFromParams],
        });
      } else {
        devices = await DeviceServices.getDevices({
          locationIds: location_ids,
        });
      }

      let deviceIds = [];
      let devicesDict = {}; // device dictionary

      // get device ids and
      // create dictionary map for deviceId with
      // currency + cost of oil per litre to
      devices?.map((item) => {
        deviceIds.push(item.id);
        if (item.oil_Cost_liter && item.local_currency)
          devicesDict = {
            ...devicesDict,
            [item.id]: {
              oilCostPerLitre: item.oil_Cost_liter,
              currency: item.local_currency,
            },
          };
        return item.id;
      });

      let lastResponseResult = await StatsServices.usageTime(
        deviceIds,
        "2147483647",
        epochOneYearAgo.toString(),
        frequencyParam,
        "Etc/UTC"
      );

      if (!lastResponseResult) {
        lastPeriodDataObject = {};
      } else {
        lastPeriodDataObject = summarizeObjectForAnalytics(
          lastResponseResult,
          devicesDict,
          TIME_TO_LITRES
        );
      }

      return successResponse(res, messageUtil.OK, {
        currency: devices?.[0]?.local_currency,
        data: lastPeriodDataObject,
      });
    } catch (err) {
      return serverErrorResponse(res, err);
    }
  };
}

module.exports = new Location();
