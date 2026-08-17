const { Sequelize, DataTypes } = require("sequelize");
const { sequelize } = require("../config/dataBase");
const Courses = require("./courses");
const User = require("./user");
const Organization = require("./organization");

const CoursesProgress = sequelize.define(
  "CoursesProgress",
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
    progress: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
    },
    is_complete: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
    },
  },
  {
    timestamps: true,
    tableName: "CoursesProgress",
  }
);

// CoursesProgress.belongsTo(Courses, {
//   foreignKey: "course_id",
//   as: "course",
// });

// CoursesProgress.belongsTo(Organization, {
//   foreignKey: "organization_id",
//   as: "organization",
// });

// CoursesProgress.belongsTo(User, {
//   foreignKey: "user_id",
//   as: "user",
// });
module.exports = CoursesProgress;
