const { Sequelize, DataTypes } = require("sequelize");
const { sequelize } = require("../config/dataBase");
const Courses = require("./courses");
const User = require("./user");
const Organization = require("./organization");
const CoursesProgress = require("./coursesProgress");
const Quiz = sequelize.define(
  "Quiz",
  {
    // Model attributes are defined here
    course_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: "Courses",
        key: "id",
      },
    },
    completed_at: {
      type: DataTypes.DATE,
      defaultValue: null,
    },
    organization_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: "Organization",
        key: "id",
      },
    },
    user_id: {
      type: DataTypes.STRING,
      allowNull: false,
      references: {
        model: "User",
        key: "id",
      },
    },
    score: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
    },
    passed: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
    },
  },
  {
    tableName: "Quiz",
    timestamps: true,
  }
);

// Create table if not exist
// Quiz.sync({ alter: true })
//   .then(() => {
//     console.log("Quiz table created");
//   })
//   .catch((err) => {
//     console.log(err);
//   });

// Quiz.belongsTo(Courses, {
//   foreignKey: "course_id",
//   as: "course",
// });

// Quiz.belongsTo(User, {
//   foreignKey: "user_id",
//   as: "user",
// });

// Quiz.belongsTo(Organization, {
//   foreignKey: "organization_id",
//   as: "organization",
// });

// export model quiz
module.exports = Quiz;
