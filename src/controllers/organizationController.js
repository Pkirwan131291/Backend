const OrganizationServices = require("../services/organizationService");
const UserServices = require("../services/userService");
const DeviceServices = require("../services/deviceService");
const StatsServices = require("../services/statsService");

const messageUtil = require("../utilities/message");
const { FREQUENCY, PERIOD } = require("../utilities/constants");
const { summarizeObjectForAnalytics } = require("../utilities/helpers");
const {
  successResponse,
  notFoundResponse,
  serverErrorResponse,
  badRequestErrorResponse,
  authorizationErrorResponse,
} = require("../utilities/response");

const dayjs = require("dayjs");

class Organization {
  CreateOrganization = async (req, res) => {
    let errors = [];
    const { userId, role_id, organization_id } = req;
    const { name, parent_organization_id, billing_country, currency } =
      req.body;

    if (!userId || !role_id || !organization_id) {
      return authorizationErrorResponse(res, messageUtil.AuthorizationError);
    }

    if (!name) {
      errors.push("Name");
    }

    if (!parent_organization_id) {
      errors.push("parent_organization_id");
    }
    if (!billing_country) {
      errors.push("billing_country");
    }
    if (!currency) {
      errors.push("currency");
    }

    if (errors.length > 0) {
      errors = errors.join(", ");
      return badRequestErrorResponse(res, messageUtil.Empty_Field + errors);
    }
    try {
      if (role_id === 2 || role_id === 1) {
        return authorizationErrorResponse(res, messageUtil.AuthorizationError);
      }

      let organization = await OrganizationServices.createOrganization({
        ...req.body,
      });

      if (!organization) {
        return badRequestErrorResponse(res, messageUtil.RecordNotCreated);
      }

      return successResponse(res, messageUtil.OK, organization);
    } catch (err) {
      return serverErrorResponse(res, err);
    }
  };

  GetAllOrganization = async (req, res) => {
    const { userId, role_id, organization_id } = req;

    if (!userId || !role_id || !organization_id) {
      return authorizationErrorResponse(res, messageUtil.AuthorizationError);
    }

    if (role_id === 2) {
      return authorizationErrorResponse(res, messageUtil.AuthorizationError);
    }
    let organization;
    try {
      if (role_id === 3 && organization_id === 1) {
        organization = await OrganizationServices.listOrganizations();
      } else {
        organization = await OrganizationServices.listOrganizations(
          organization_id
        );
      }
      if (!organization) {
        return notFoundResponse(res, messageUtil.Not_Found);
      } else {
        return successResponse(res, messageUtil.OK, organization);
      }
    } catch (err) {
      return serverErrorResponse(res, err);
    }
  };

  GetEmployees = async (req, res) => {
    const { userId, role_id, organization_id } = req;

    if (!userId || !role_id || !organization_id) {
      return authorizationErrorResponse(res, messageUtil.AuthorizationError);
    }

    if (!(role_id === 1 || role_id === 3)) {
      return notFoundResponse(res, messageUtil.AuthorizationError);
    }

    try {
      const organizationId = req.params.organizationId;

      const employees = await UserServices.getAllCourseProgressAndQuizResults({
        organization_id: organizationId || organizationId,
        active: true,
      });

      if (!employees) {
        return notFoundResponse(res, messageUtil.Not_Found);
      } else {
        return successResponse(res, messageUtil.OK, employees);
      }
    } catch (err) {
      return serverErrorResponse(res, err);
    }
  };

  GetOrganizationById = async (req, res) => {
    const { organizationId } = req.params;
    let organization;

    if (!userId || !role_id || !organization_id) {
      return authorizationErrorResponse(res, messageUtil.AuthorizationError);
    }

    if (req.role_id !== 3) {
      return authorizationErrorResponse(res, messageUtil.AuthorizationError);
    }

    try {
      organization = await OrganizationServices.getOrganization({
        id: organizationId,
      });

      if (!organization) {
        return notFoundResponse(res, messageUtil.Not_Found);
      } else {
        return successResponse(res, messageUtil.OK, organization);
      }
    } catch (err) {
      return serverErrorResponse(res, err);
    }
  };

  GetAnalyticsByOrganization = async (req, res) => {
    const { userId, role_id, organization_id } = req;
    const organizationIdFromParams = req.params.organizationId;
    const frequencyParam = req.query?.frequency || FREQUENCY.daily;
    const periodParam = req.query?.period || PERIOD.last12MonthsData;
    let devices = [];
    let lastPeriodDataObject = {};
    let errors = [];

    if (!userId || !role_id || !organization_id) {
      return authorizationErrorResponse(res, messageUtil.AuthorizationError);
    } else if (!organizationIdFromParams) {
      errors.push("organizationId");
    }

    if (errors.length > 0) {
      errors = errors.join(", ");
      return badRequestErrorResponse(res, messageUtil.Empty_Field + errors);
    }

    const TIME_TO_LITRES = 0.08;

    const currentDate = dayjs().endOf("day");
    const oneYearAgo = currentDate.subtract(1, "year");
    const tomorrowUnix = currentDate.add(1, "day").unix();
    const epochOneYearAgo = oneYearAgo.unix();

    if (role_id === 3 && organization_id === 1) {
      devices = await DeviceServices.getDevices({
        organizationIdFromParams,
      });
    } else if (role_id === 3) {
      devices = await DeviceServices.getDevices({
        organization_id,
      });
    } else {
      return authorizationErrorResponse(res, messageUtil.AuthorizationError);
    }

    try {
      let deviceIds = [];
      let devicesDict = {};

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
        tomorrowUnix.toString(),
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

module.exports = new Organization();
