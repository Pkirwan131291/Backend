const coursesServices = require("../services/courseService");
const UserServices = require("../services/userService");
const { emailSenderSES } = require("../utilities/emailSenderSES");
const messageUtil = require("../utilities/message");
const {
  successResponse,
  notFoundResponse,
  serverErrorResponse,
  badRequestErrorResponse,
} = require("../utilities/response");

class Courses {
  CreateCourses = async (req, res) => {
    try {
      let errors = [];

      const { name, description } = req.body;

      if (!name) {
        errors.push("name");
      }

      if (!description) {
        errors.push("Description");
      }

      if (errors.length > 0) {
        errors = errors.join(", ");
        return badRequestErrorResponse(res, messageUtil.Empty_Field + errors);
      }

      let courses = await coursesServices.createCourses({
        ...req.body,
      });

      if (!courses) {
        return badRequestErrorResponse(res, messageUtil.RecordNotCreated);
      }

      return successResponse(res, messageUtil.OK, courses);
    } catch (err) {
      return serverErrorResponse(res, err);
    }
  };

  SendReminder = async (req, res) => {
    let errors = [];
    try {
      const { name, email } = req.body;

      if (!req.userId) {
        return notFoundResponse(res, messageUtil.AuthorizationError);
      }

      if (req.role_id === 2) {
        return notFoundResponse(res, messageUtil.AuthorizationError);
      }

      if (!name) {
        errors.push("Name");
      }

      if (!email) {
        errors.push("Email");
      }

      if (errors.length > 0) {
        errors = errors.join(", ");
        return badRequestErrorResponse(
          res,
          messageUtil.Empty_Field + " " + errors
        );
      }

      emailSenderSES(
        email,
        "",
        "Halcyon Eco - Reminder",
        `<p>Hi ${name},<br/><br/>
        Just a quick reminder to finish your Halcyon Eco Training Course.<br/><br/>
        Access it here: https://wiz.halcyon-eco.com/<br/><br/>
        
        Thanks,<br/>
        The Halcyon-Eco Team.</p>
                    `
      );

      return successResponse(res, messageUtil.OK, "Reminder sent!");
    } catch (err) {
      return serverErrorResponse(res, err);
    }
  };

  GetAllCourses = async (req, res) => {
    try {
      let courses;

      courses = await coursesServices.getAllCourses({ ...req.query });

      if (!courses) {
        return notFoundResponse(res, messageUtil.Not_Found);
      } else {
        return successResponse(res, messageUtil.OK, courses);
      }
    } catch (err) {
      return serverErrorResponse(res, err);
    }
  };

  GetCoursesById = async (req, res) => {
    try {
      const { CoursesId } = req.params;

      let courses;

      courses = await coursesServices.getCourses({ id: CoursesId });

      if (!courses) {
        return notFoundResponse(res, messageUtil.Not_Found);
      } else {
        return successResponse(res, messageUtil.OK, courses);
      }
    } catch (err) {
      return serverErrorResponse(res, err);
    }
  };

  UpdateCourses = async (req, res) => {
    try {
      const { CoursesId } = req.params;

      let courses;

      courses = await coursesServices.updateCoursesById(
        { id: CoursesId },
        { ...req.body }
      );

      if (!courses) {
        return notFoundResponse(res, messageUtil.Not_Found);
      } else {
        courses = await coursesServices.getCourses({ id: CoursesId });
        return successResponse(res, messageUtil.Update_Success, courses);
      }
    } catch (err) {
      return serverErrorResponse(res, err);
    }
  };
}

module.exports = new Courses();
