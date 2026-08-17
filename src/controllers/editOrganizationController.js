const messageUtil = require("../utilities/message");
const {
  successResponse,
  notFoundResponse,
  serverErrorResponse,
} = require("../utilities/response");
const OrganizationServices = require("../services/organizationService");

class EditOrganization {
  editOrganization = async (req, res) => {
    try {
      const { id } = req.params;
      const data = req.body;

      const organization = await OrganizationServices.updateOrganizationById(
        { id },
        data
      );
      if (organization[0] === 0) {
        return notFoundResponse(res, messageUtil.Not_Found);
      }
      return successResponse(res, messageUtil.Update_Success, organization);
    } catch (err) {
      return serverErrorResponse(res, err);
    }
  };
}

module.exports = new EditOrganization();
