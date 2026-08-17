const coursesProgressServices = require("../services/coursesProgressService");
const UserServices = require("../services/userService");
const messageUtil = require("../utilities/message");
const {
  successResponse,
  notFoundResponse,
  serverErrorResponse,
  badRequestErrorResponse,
} = require("../utilities/response");

class CoursesProgress {
  CreateCoursesProgress = async (req, res) => {
    try {
      let errors = [];

      const { course_id, user_id, progress } = req.body;

      if (!course_id) {
        errors.push("Course Id");
      }

      if (!user_id) {
        errors.push("Employee Id");
      }

      if (!progress) {
        errors.push("Progress");
      }

      if (errors.length > 0) {
        errors = errors.join(", ");
        return badRequestErrorResponse(res, messageUtil.Empty_Field + errors);
      }

      let coursesProgress = await coursesProgressServices.createCoursesProgress(
        {
          ...req.body,
        }
      );

      if (!coursesProgress) {
        return badRequestErrorResponse(res, messageUtil.RecordNotCreated);
      }

      return successResponse(res, messageUtil.OK, coursesProgress);
    } catch (err) {
      return serverErrorResponse(res, err);
    }
  };

  GetAllCoursesProgress = async (req, res) => {
    try {
      const { userId: user_id, organization_id } = req;

      if (!user_id) {
        return notFoundResponse(res, messageUtil.AuthorizationError);
      }

      let coursesProgress;

      coursesProgress = await coursesProgressServices.getAllCoursesProgress({
        user_id: req?.userId,
        organization_id,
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

  GetCoursesProgressById = async (req, res) => {
    try {
      const { coursesProgressId } = req.params;

      let coursesProgress;

      coursesProgress = await coursesProgressServices.getCoursesProgress({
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

  UpdateCoursesProgress = async (req, res) => {
    try {
      const { userId: user_id, organization_id } = req;

      if (!user_id) {
        return notFoundResponse(res, messageUtil.AuthorizationError);
      }

      let coursesProgress;

      const { coursesProgressId } = req?.params;

      coursesProgress = await coursesProgressServices.updateCoursesProgressById(
        { id: coursesProgressId },
        { ...req.body, organization_id, user_id } // only allow update own course progress
      );

      if (!coursesProgress) {
        return notFoundResponse(res, messageUtil.Not_Found);
      } else {
        coursesProgress = await coursesProgressServices.getCoursesProgress({
          ...req.query,
        });
        return successResponse(
          res,
          messageUtil.Update_Success,
          coursesProgress
        );
      }
    } catch (err) {
      return serverErrorResponse(res, err);
    }
  };
}

module.exports = new CoursesProgress();
