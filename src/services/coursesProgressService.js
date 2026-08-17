const CoursesProgressSchema = require("../models/coursesProgress");

const Courses = require("../models/courses");
const User = require("../models/user");
const Organization = require("../models/organization");
const CoursesProgress = require("../models/coursesProgress");

// create a CoursesProgress from object
exports.createCoursesProgress = async (query) => {
  return await CoursesProgressSchema.create(query);
};

// get a CoursesProgress from object
exports.getCoursesProgress = async (query) => {
  return await CoursesProgressSchema.findOne({
    where: query,
    include: [
      {
        model: Courses,
        as: "course_id_in_progress",
      },
      {
        model: User,
        as: "user_id_in_progress",
        where: {
          isDeleted: false,
        },
        required: false,
      },
      {
        model: Organization,
        as: "organization_id_progress",
      },
    ],
  });
};

// get all CoursesProgress from object
exports.getAllCoursesProgress = async (query) => {
  // Join with User table to filter out deleted users
  return await CoursesProgressSchema.findAll({
    attributes: ["id", "progress", "is_complete", "createdAt", "updatedAt"],
    where: query,
    include: [
      {
        model: User,
        as: "user_id_in_progress",
        where: {
          isDeleted: false,
        },
        attributes: [], // Don't include user attributes in the result
      },
    ],
  });
};

// update a CoursesProgress from object
exports.updateCoursesProgressById = async (query, data) => {
  return await CoursesProgressSchema.update(data, {
    where: query,
  });
};
