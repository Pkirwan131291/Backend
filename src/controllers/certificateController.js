const certificateServices = require("../services/certificateServices");
const UserServices = require("../services/userService");
const messageUtil = require("../utilities/message");
const {
  successResponse,
  notFoundResponse,
  serverErrorResponse,
  badRequestErrorResponse,
} = require("../utilities/response");

class Certificate {
  CreateCertificate = async (req, res) => {
    let errors = [];

    const { course_id, user_id, quiz_id } = req.body;

    if (!course_id) {
      errors.push("Course Id");
    }

    if (!user_id) {
      errors.push("Employee Id");
    }

    if (!quiz_id) {
      errors.push("Quiz Id");
    }

    if (errors.length > 0) {
      errors = errors.join(", ");
      return badRequestErrorResponse(res, messageUtil.Empty_Field + errors);
    }
    try {
      let certificate = await certificateServices.createCertificate({
        ...req.body,
      });

      if (!certificate) {
        return badRequestErrorResponse(res, messageUtil.RecordNotCreated);
      }

      return successResponse(res, messageUtil.OK, certificate);
    } catch (err) {
      return serverErrorResponse(res, err);
    }
  };

  GetAllCertificate = async (req, res) => {
    try {
      let certificate;

      certificate = await certificateServices.getAllCertificate({
        ...req.query,
      });

      if (!certificate) {
        return notFoundResponse(res, messageUtil.Not_Found);
      } else {
        return successResponse(res, messageUtil.OK, certificate);
      }
    } catch (err) {
      return serverErrorResponse(res, err);
    }
  };

  GetCertificateById = async (req, res) => {
    try {
      const { certificateId } = req.params;

      let certificate;

      certificate = await certificateServices.getCertificate({
        id: certificateId,
      });

      if (!certificate) {
        return notFoundResponse(res, messageUtil.Not_Found);
      } else {
        return successResponse(res, messageUtil.OK, certificate);
      }
    } catch (err) {
      return serverErrorResponse(res, err);
    }
  };

  GetCertificateByCourseId = async (req, res) => {
    try {
      const { courseId } = req.params;
      const { userId, organization_id, role_id } = req;

      let user_id = userId;

      if (req.body.user_id) {
        // only superadmin or admin can view cert's which are not their own
        if (role_id === 1 || role_id === 3) {
          user_id = req.body.user_id;
        } else {
          return notFoundResponse(res, messageUtil.AuthorizationError);
        }
      }

      let certificate;

      certificate = await certificateServices.getCertificate({
        course_id: parseInt(courseId),
        user_id,
        organization_id,
      });

      //console.log({ certificate });

      if (!certificate) {
        return notFoundResponse(res, messageUtil.Not_Found);
      } else {
        return successResponse(res, messageUtil.OK, certificate);
      }
    } catch (err) {
      return serverErrorResponse(res, err);
    }
  };

  UpdateCertificate = async (req, res) => {
    try {
      const { certificateId } = req.params;

      let certificate;

      certificate = await certificateServices.updateCertificateById(
        { id: certificateId },
        { ...req.body }
      );

      if (!certificate) {
        return notFoundResponse(res, messageUtil.Not_Found);
      } else {
        certificate = await certificateServices.getCertificate({
          id: certificateId,
        });
        //console.log(certificate);
        return successResponse(res, messageUtil.Update_Success, certificate);
      }
    } catch (err) {
      return serverErrorResponse(res, err);
    }
  };
}

module.exports = new Certificate();
