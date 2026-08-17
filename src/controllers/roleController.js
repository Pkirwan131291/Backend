const messageUtil = require("../utilities/message");
const roleServices = require("../services/roleService");
const {
  successResponse,
  notFoundResponse,
  serverErrorResponse,
  badRequestErrorResponse,
} = require("../utilities/response");

class Role {
  CreateRole = async (req, res) => {
    let errors = [];

    const { name } = req.body;

    if (!name) {
      errors.push("Name");
    }

    if (errors.length > 0) {
      errors = errors.join(", ");
      return badRequestErrorResponse(res, messageUtil.Empty_Field + errors);
    }
    try {
      let role = await roleServices.createRole({
        ...req.body,
      });

      if (!role) {
        return badRequestErrorResponse(res, messageUtil.RecordNotCreated);
      }

      return successResponse(res, messageUtil.OK, role);
    } catch (err) {
      return serverErrorResponse(res, err);
    }
  };

  GetAllRole = async (req, res) => {
    let role;
    try {
      //   role = await UserServices.getUser({ id: req.userId });
      //   if (role.role === "employee") {
      //     return authorizationErrorResponse(res, messageUtil.AuthorizationError);
      //   }
      role = await roleServices.getAllRole({ ...req.query });

      if (!role) {
        return notFoundResponse(res, messageUtil.Not_Found);
      } else {
        return successResponse(res, messageUtil.OK, role);
      }
    } catch (err) {
      return serverErrorResponse(res, err);
    }
  };

  GetLocationById = async (req, res) => {
    const { roleId } = req.params;

    let role;

    try {
      role = await roleServices.getRole({ id: roleId });

      if (!role) {
        return notFoundResponse(res, messageUtil.Not_Found);
      } else {
        return successResponse(res, messageUtil.OK, role);
      }
    } catch (err) {
      return serverErrorResponse(res, err);
    }
  };

  updateRoleById = async (req, res) => {
    const { roleId } = req.params;

    let role;

    try {
      role = await roleServices.updateRoleById({ id: roleId }, { ...req.body });

      if (!role) {
        return notFoundResponse(res, messageUtil.Not_Found);
      } else {
        role = await roleServices.getRole({ id: roleId });
        return successResponse(res, messageUtil.Update_Success, role);
      }
    } catch (err) {
      return serverErrorResponse(res, err);
    }
  };
}

module.exports = new Role();
