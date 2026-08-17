const CoursesSchema = require("../models/courses");

// create a Courses from object
exports.createCourses = async (query) => {
  return await CoursesSchema.create(query);
};

// get a Courses from object
exports.getCourses = async (query) => {
  return await CoursesSchema.findOne({ where: query });
};

// get all Courses from object
exports.getAllCourses = async (query) => {
  return await CoursesSchema.findAll({ where: query });
};

// update a Courses from object
exports.updateCoursesById = async (query, data) => {
  return await CoursesSchema.update(data, {
    where: query,
  });
};
