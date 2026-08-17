const QuizSchema = require("../models/quiz");
const Courses = require("../models/courses");
const User = require("../models/user");
const Organization = require("../models/organization");
// create a Quiz from object
exports.createQuiz = async (query) => {
  return await QuizSchema.create(query);
};

// get a Quiz from object
exports.getQuiz = async (query) => {
  return await QuizSchema.findAll({
    where: query,
    include: [
      {
        model: User,
        as: "user_id_in_quiz",
        where: {
          isDeleted: false,
        },
        attributes: [], // Don't include user attributes in the result
      },
    ],
  });
};

// get all Quiz from object
exports.getAllQuiz = async (query) => {
  return await QuizSchema.findAll({
    where: query,
    include: [
      {
        model: User,
        as: "user_id_in_quiz",
        where: {
          isDeleted: false,
        },
        attributes: [], // Don't include user attributes in the result
      },
    ],
  });
};

// update a Quiz from object
exports.updateById = async (query, data) => {
  return await QuizSchema.update(data, {
    where: query,
  });
};
