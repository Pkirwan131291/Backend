const DeviceServices = require("../services/deviceService");
const locationService = require("../services/locationService");
const OrganizationServices = require("../services/organizationService");
const StatsServices = require("../services/statsService");

const messageUtil = require("../utilities/message");
const { FREQUENCY } = require("../utilities/constants");
const {
  successResponse,
  notFoundResponse,
  serverErrorResponse,
  badRequestErrorResponse,
  authorizationErrorResponse,
} = require("../utilities/response");

const {
  summarizeObject,
  calculateTotalSum,
  calculateDeviceSum,
  calculateDeviceUsesSum,
  mergeArraysDeviceAnalytics,
  mergeArraysDevicesForOneLocation,
  summarizeObjectForAnalytics,
  summarizeObjectCost,
  calculateDeviceSumCost,
  calculateTotalSumCost,
} = require("../utilities/helpers");

const dayjs = require("dayjs");

class Device {
  CreateDevice = async (req, res) => {
    try {
      let errors = [];

      const { location_id, name, organization_id, id } = req.body;

      if (!id) {
        errors.push("Device code");
      }

      if (!organization_id) {
        errors.push("Organization Id");
      }

      if (!name) {
        errors.push("Name");
      }

      if (!location_id) {
        errors.push("location Id");
      }

      if (errors.length > 0) {
        errors = errors.join(", ");
        return badRequestErrorResponse(res, messageUtil.Empty_Field + errors);
      }

      const findDevice = await DeviceServices.getDevice({ id });
      if (findDevice) {
        await DeviceServices.pdateDeviceByIdu(
          { id },
          {
            ...req.body,
          }
        );
        return successResponse(res, messageUtil.OK, findDevice);
      } else {
        let coursesProgress = await DeviceServices.createDevice({
          ...req.body,
        });
        if (!coursesProgress) {
          return badRequestErrorResponse(res, messageUtil.RecordNotCreated);
        }
        return successResponse(res, messageUtil.OK, coursesProgress);
      }
    } catch (err) {
      return serverErrorResponse(res, err);
    }
  };

  GetAllDevice = async (req, res) => {
    try {
      const { userId, role_id, organization_id } = req;
      if (role_id === 2) {
        return authorizationErrorResponse(res, messageUtil.AuthorizationError);
      }
      let devices;

      if (role_id === 3 && organization_id === 1) {
        devices = await DeviceServices.getAllDevice();
      } else {
        devices = await DeviceServices.getAllDevice(organization_id);
      }

      if (!devices) {
        return notFoundResponse(res, messageUtil.Not_Found);
      } else {
        return successResponse(res, messageUtil.OK, devices);
      }
    } catch (err) {
      return serverErrorResponse(res, err);
    }
  };

  GetLocationDevices = async (req, res) => {
    try {
      let devices;

      devices = await DeviceServices.getDevices({
        organizationIds: [2],
        locationIds: [1],
      });

      if (!devices) {
        return notFoundResponse(res, messageUtil.Not_Found);
      } else {
        return successResponse(res, messageUtil.OK, devices);
      }
    } catch (err) {
      return serverErrorResponse(res, err);
    }
  };

  GetOrganizationDevices = async (req, res) => {
    try {
      let devices;

      let deviceParams = {};

      // if (req.role_id === 2) {
      //   return authorizationErrorResponse(res, messageUtil.AuthorizationError);
      // }

      // if (req.role_id === 1) {
      //   deviceParams.organization = [req.organization_id];
      // }

      // if (req.role_id == 2 && req.body?.organization !== undefined) {
      //   deviceParams.organization = req.body?.organization;
      // }

      devices = await DeviceServices.getDevices(deviceParams);

      if (!devices) {
        return notFoundResponse(res, messageUtil.Not_Found);
      } else {
        return successResponse(res, messageUtil.OK, devices);
      }
    } catch (err) {
      return serverErrorResponse(res, err);
    }
  };

  GetDeviceById = async (req, res) => {
    try {
      const { coursesProgressId } = req.params;

      let coursesProgress;

      coursesProgress = await DeviceServices.getDevice({
        id: coursesProgressId,
      });

      if (!coursesProgress) {
        return notFoundResponse(res, messageUtil.Not_Found);
      } else {
        return successResponse(res, messageUtil.OK, coursesProgress);
      }
    } catch (err) {
      return serverErrorResponse(res, err);
    }
  };

  UpdateDevice = async (req, res) => {
    try {
      const { id } = req.params;
      const data = req.body;

      const device = await DeviceServices.pdateDeviceByIdu({ id }, data);
      if (device[0] === 0) {
        return notFoundResponse(res, messageUtil.Not_Found);
      }
      return successResponse(res, messageUtil.Update_Success, device);
    } catch (err) {
      return serverErrorResponse(res, err);
    }
  };

  GetDashboardData = async (req, res) => {
    try {
      const organizationIdFromParams = req.params.organizationId;
      const { userId: user_id, role_id, organization_id, location_ids } = req;

      let deviceIds = [];
      let locationIds = [];
      let devices = [];

      if (!user_id || !role_id || !organization_id) {
        return authorizationErrorResponse(res, messageUtil.AuthorizationError);
      }
      // is employee or admin
      if (role_id === 2) {
        return authorizationErrorResponse(res, messageUtil.AuthorizationError);
      }

      if (role_id === 1) {
        devices = await DeviceServices.getDevices({
          organizationIds: [organization_id],
          locationIds: location_ids,
        });
      } else if (role_id === 3 && organization_id === 1) {
        devices = await DeviceServices.getDevices({
          organizationIdFromParams: organizationIdFromParams
            ? [organizationIdFromParams]
            : [],
        });
      } else if (role_id === 3 && organization_id !== 1) {
        devices = await DeviceServices.getDevices({
          organizationIds: [organization_id],
        });
      }

      let allLocationsInOrg = [];
      let org;

      if (role_id === 3 && organizationIdFromParams !== undefined) {
        allLocationsInOrg = await locationService.getAllLocation({
          organization_id: organizationIdFromParams,
        });
      }

      if (role_id === 3 && organizationIdFromParams !== undefined) {
        org = await OrganizationServices.getOrganization({
          id: organizationIdFromParams,
        });
      }

      let costDetails = {
        currency: org ? org?.currency : devices[0]?.local_currency,
      };

      let devicesDict = {};

      devices.forEach((item) => {
        deviceIds.push(item?.id);
        locationIds.push(item?.location_id);
        if (item?.oil_Cost_liter && item?.local_currency) {
          devicesDict = {
            ...devicesDict,
            [item.id]: {
              oilCostPerLitre: item.oil_Cost_liter,
              currency: item.local_currency,
            },
          };
        }
      });

      const TIME_TO_LITRES = 0.08;
      const currentDate = new Date();
      currentDate.setHours(23);
      currentDate.setMinutes(59);
      currentDate.setSeconds(59);
      const sevenDaysAgo = new Date(currentDate - 7 * 24 * 60 * 60 * 1000);
      const thirtyDaysAgo = new Date(currentDate - 30 * 24 * 60 * 60 * 1000);
      const epoch30DaysAgo = parseInt(thirtyDaysAgo.getTime() / 1000);
      const epochToday = parseInt(currentDate.getTime() / 1000);
      const epoch7DaysAgo = parseInt(sevenDaysAgo.getTime() / 1000);

      let totalTime = 0,
        totalSavings = 0,
        totalSavingsLast30Days = 0,
        last7daysData = {},
        totalDeviceSum = {},
        usesLast7Days = 0;

      // 7 days ago
      let last7DaysResponse = await StatsServices.usageTime(
        deviceIds,
        "2147483647",
        epoch7DaysAgo.toString(),
        "DAILY",
        "Etc/UTC"
      );

      if (last7DaysResponse) {
        last7daysData = summarizeObjectCost(
          last7DaysResponse,
          devicesDict,
          TIME_TO_LITRES
        );
      }

      let totalTimeResponse = await StatsServices.usageTime(
        deviceIds,
        "2147483647",
        0,
        "MONTHLY",
        "Etc/UTC"
      );

      if (totalTimeResponse) {
        ({ totalTime, totalSavings: totalSavings } = calculateTotalSumCost(
          totalTimeResponse,
          devicesDict,
          TIME_TO_LITRES
        ));
        totalDeviceSum = calculateDeviceSumCost(
          totalTimeResponse,
          devicesDict,
          TIME_TO_LITRES
        );
      }

      let numUsesResponse = await StatsServices.triggerPulls(
        deviceIds,
        "2147483647",
        epoch7DaysAgo.toString(),
        "MONTHLY",
        "Etc/UTC",
        10
      );

      if (numUsesResponse) {
        usesLast7Days = calculateDeviceUsesSum(numUsesResponse, TIME_TO_LITRES);
      }

      let responseTotalTimeLast30 = await StatsServices.usageTimeOld(
        deviceIds,
        "2147483647",
        epoch30DaysAgo,
        "MONTHLY",
        "Etc/UTC"
      );

      if (responseTotalTimeLast30) {
        ({ totalSavings: totalSavingsLast30Days } = calculateTotalSumCost(
          responseTotalTimeLast30,
          devicesDict,
          TIME_TO_LITRES
        ));
      }

      const totalLitres = calculateLitres(totalTime);

      let locationsWithAnalyticsByDays = mergeArraysDeviceAnalytics(
        [...allLocationsInOrg, ...devices],
        last7DaysResponse,
        totalDeviceSum,
        usesLast7Days,
        TIME_TO_LITRES
      );

      return successResponse(res, messageUtil.OK, {
        totalLitres,
        totalSavings,
        totalSavingsLast30Days,
        last7daysData,
        locationsWithAnalyticsByDays,
        ...costDetails,
      });
    } catch (error) {
      return serverErrorResponse(res, error);
    }
  };

  GetAllOrganizationData = async (req, res) => {
    try {
      const { userId: user_id, role_id, organization_id } = req;
      let deviceIds = [];
      let devices = {};
      let locations = [];
      let locationsWithAnalyticsByDays;

      if (!user_id || !role_id || !organization_id) {
        return authorizationErrorResponse(res, messageUtil.AuthorizationError);
      }
      if (role_id !== 3 || organization_id !== 1) {
        return authorizationErrorResponse(res, messageUtil.AuthorizationError);
      }

      locations = await DeviceServices.getLocationsWithDevices();
      locationsWithAnalyticsByDays = locations.map((location) => {
        devices = {
          ...devices,
          ...location.devices
            .filter((device) => device)
            .reduce((acc, device) => {
              acc[device] = { oilCostPerLitre: location.oil_Cost_liter };
              return acc;
            }, {}),
        };

        deviceIds = [...deviceIds, ...location.devices];
        return {
          location_id: location.location_id,
          location_name: location.location_name,
          lat: location.lat,
          long: location.long,
          oilCostPerLitre: location.oil_Cost_liter,
        };
      });

      const TIME_TO_LITRES = 0.08;
      const currentDate = new Date();
      currentDate.setHours(23);
      currentDate.setMinutes(59);
      currentDate.setSeconds(59);
      const sevenDaysAgo = new Date(currentDate - 7 * 24 * 60 * 60 * 1000);
      const thirtyDaysAgo = new Date(currentDate - 30 * 24 * 60 * 60 * 1000);
      const epoch30DaysAgo = parseInt(thirtyDaysAgo.getTime() / 1000);
      const epoch7DaysAgo = parseInt(sevenDaysAgo.getTime() / 1000);

      let timeLast30Days = 0,
        totalTime = 0,
        totalSavings = 0,
        last7daysData = {},
        savingsLast30Days = 0,
        totalDeviceSum = {};

      let last7DaysResponse = await StatsServices.usageTime(
        deviceIds,
        "2147483647",
        epoch7DaysAgo.toString(),
        "DAILY",
        "Etc/UTC"
      );

      if (!last7DaysResponse) {
        last7daysData = {};
      } else {
        last7daysData = summarizeObjectCost(
          last7DaysResponse,
          devices,
          TIME_TO_LITRES
        );
      }

      let totalTimeResponse = await StatsServices.usageTime(
        deviceIds,
        "2147483647",
        0,
        "MONTHLY",
        "Etc/UTC"
      );

      if (!totalTimeResponse) {
        totalTime = 0;
      } else {
        ({ totalTime, totalSavings } = calculateTotalSumCost(
          totalTimeResponse,
          devices,
          TIME_TO_LITRES
        ));
      }

      let responseTotalTimeLast30 = await StatsServices.usageTimeOld(
        deviceIds,
        "2147483647",
        epoch30DaysAgo,
        "MONTHLY",
        "Etc/UTC"
      );

      if (responseTotalTimeLast30) {
        ({ totalTime: timeLast30Days, totalSavings: savingsLast30Days } =
          calculateTotalSumCost(
            responseTotalTimeLast30,
            devices,
            TIME_TO_LITRES
          ));
      }

      const totalLitres = calculateLitres(totalTime);
      const totalLitresLast30Days = calculateLitres(timeLast30Days);

      return successResponse(res, messageUtil.OK, {
        totalLitres,
        totalSavings,
        last7daysData,
        savingsLast30Days,
        totalLitresLast30Days,
        locationsWithAnalyticsByDays,
      });
    } catch (err) {}
  };

  GetDashboardLocationDevices = async (req, res) => {
    try {
      const { userId: user_id, role_id } = req;
      const id = req.params.id;

      let deviceIds = [];
      let devices = [];

      if (!user_id || !role_id) {
        return authorizationErrorResponse(res, messageUtil.AuthorizationError);
      }
      // is employee or admin
      if (role_id === 2) {
        return authorizationErrorResponse(res, messageUtil.AuthorizationError);
      } else if (role_id === 3 || role_id === 1) {
        devices = await DeviceServices.getDevicesOneLocation({
          locationId: id,
        });
      }

      let currentLocation = await locationService.getLocation({
        id: id,
      });

      let costDetails = {
        oilCostPerLitre: currentLocation?.oil_Cost_liter,
        currency: currentLocation?.local_currency,
      };

      let devicesDict = {};

      devices.forEach((item) => {
        deviceIds.push(item?.id);
        devicesDict = {
          ...devicesDict,
          [item.id]: {
            oilCostPerLitre: costDetails.oilCostPerLitre,
            currency: costDetails.currency,
          },
        };
      });

      const TIME_TO_LITRES = 0.08;

      const currentDate = new Date();
      currentDate.setHours(23);
      currentDate.setMinutes(59);
      currentDate.setSeconds(59);

      const sevenDaysAgo = new Date(currentDate - 7 * 24 * 60 * 60 * 1000);
      const thirtyDaysAgo = new Date(currentDate - 30 * 24 * 60 * 60 * 1000);
      const epoch30DaysAgo = parseInt(thirtyDaysAgo.getTime() / 1000);
      const epochToday = parseInt(currentDate.getTime() / 1000);
      const epoch7DaysAgo = parseInt(sevenDaysAgo.getTime() / 1000);

      let timeLast30Days = 0,
        totalTime = 0,
        last7daysData = {},
        last3MonthsData = {},
        totalDeviceSum = {},
        usesLast7Days = 0;

      let last7DaysResponse = await StatsServices.usageTime(
        deviceIds,
        "2147483647",
        epoch7DaysAgo.toString(),
        "DAILY",
        "Etc/UTC"
      );

      if (!last7DaysResponse) {
        last7daysData = {};
      } else {
        last7daysData = summarizeObjectCost(
          last7DaysResponse,
          devicesDict,
          TIME_TO_LITRES
        ); // Set totalTime to the response
      }

      let totalTimeResponse = await StatsServices.usageTime(
        deviceIds,
        "2147483647",
        0,
        "MONTHLY",
        "Etc/UTC"
      );

      if (!totalTimeResponse) {
        totalTime = 0;
      } else {
        totalDeviceSum = calculateDeviceSum(totalTimeResponse, TIME_TO_LITRES);
        totalTime = calculateTotalSum(totalTimeResponse); // Set totalTime to the response
      }

      let numUsesResponse = await StatsServices.triggerPulls(
        deviceIds,
        "2147483647",
        epoch7DaysAgo.toString(),
        "MONTHLY",
        "Etc/UTC",
        10
      );

      if (numUsesResponse) {
        usesLast7Days = calculateDeviceUsesSum(numUsesResponse, TIME_TO_LITRES);
      }

      devices = devices?.map((item) => {
        return {
          ...item,
          savings: totalDeviceSum?.[item?.id],
          usesLast7Days: usesLast7Days[item?.id],
        };
      });

      let responseTotalTimeLast30 = await StatsServices.usageTime(
        deviceIds,
        "2147483647",
        epoch30DaysAgo,
        "MONTHLY",
        "Etc/UTC"
      );

      if (!responseTotalTimeLast30) {
        timeLast30Days = 0;
      } else {
        timeLast30Days = calculateTotalSum(responseTotalTimeLast30); // Set totalTime to the response
      }

      const startOfMonth = new Date(
        currentDate.getFullYear(),
        currentDate.getMonth(),
        1
      );

      // Calculate 3 months ago from the start of the current month
      startOfMonth.setMonth(startOfMonth.getMonth() - 2);
      const epoch3MonthsAgo = parseInt(startOfMonth.getTime() / 1000);

      // last 3 months by date
      let last3MonthsResponse = await StatsServices.usageTime(
        deviceIds,
        "2147483647",
        epoch3MonthsAgo,
        "MONTHLY",
        "Etc/UTC"
      );

      if (!last3MonthsResponse) {
        last3MonthsData = 0;
      } else {
        last3MonthsData = summarizeObject(last3MonthsResponse, TIME_TO_LITRES); // Set totalTime to the response
      }

      const totalLitres = calculateLitres(totalTime);

      // const totalSavings = getSavings(totalHours);
      const totalLitresLast30Days = calculateLitres(timeLast30Days);

      // const data = await response.json();

      const devicesWithAnalyticsByDays = mergeArraysDevicesForOneLocation(
        devices,
        last7DaysResponse,
        TIME_TO_LITRES
      );

      return successResponse(res, messageUtil.OK, {
        totalLitres,
        totalLitresLast30Days,
        last7daysData,
        last3MonthsData,
        devicesWithAnalyticsByDays,
        ...costDetails,
      });
    } catch (error) {
      return serverErrorResponse(res, error);
    }
  };

  GetAnalyticsByDevice = async (req, res) => {
    try {
      const { userId, role_id, organization_id } = req;
      const deviceIdFromParams = req.params.deviceId;
      const frequencyParam = req.query?.frequency || FREQUENCY.daily;
      // const periodParam = req.query?.period || period.last12MonthsData;
      let lastPeriodDataObject = {};
      let errors = [];

      if (!userId || !role_id || !organization_id) {
        return authorizationErrorResponse(res, messageUtil.AuthorizationError);
      } else if (!deviceIdFromParams) {
        errors.push("device id");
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

      const device = await DeviceServices.getDevice({
        id: deviceIdFromParams,
      });
      const locationId = await device?.dataValues?.location_id;
      let location = await locationService.getLocation({
        id: [locationId],
      });

      let lastResponseResult = await StatsServices.usageTime(
        [deviceIdFromParams],
        "2147483647",
        epochOneYearAgo.toString(),
        frequencyParam,
        "Etc/UTC"
      );

      let deviceDict = {
        [device.id]: {
          currency: location.local_currency,
          oilCostPerLitre: location?.oil_Cost_liter,
        },
      };

      if (lastResponseResult) {
        lastPeriodDataObject = summarizeObjectForAnalytics(
          lastResponseResult,
          deviceDict,
          TIME_TO_LITRES
        );
      }

      return successResponse(res, messageUtil.OK, {
        data: lastPeriodDataObject,
        currency: location.local_currency,
      });
    } catch (err) {
      return serverErrorResponse(res, err);
    }
  };

  GetDeviceUsageTime = async (req, res) => {
    try {
      const { device_ids, from_dt, to_dt, freq, tz } = req.query;

      if (!device_ids || !from_dt || !to_dt || !freq || !tz) {
        return badRequestErrorResponse(res, "Missing required parameters");
      }

      const deviceIdList = device_ids.split(",").map((id) => id.trim());

      const usageData = await StatsServices.usageTime(
        deviceIdList,
        "2147483647", // max value for to_dt
        from_dt,
        freq,
        tz
      );

      if (!usageData) {
        return notFoundResponse(res, "No usage data found");
      }

      return successResponse(
        res,
        "Usage data retrieved successfully",
        usageData
      );
    } catch (err) {
      return serverErrorResponse(res, err);
    }
  };
}

const calculateLitres = (time) => {
  let MULTIPLIER = 0.08 / 1000;

  return parseFloat((time * MULTIPLIER).toFixed(2));
};

module.exports = new Device();
