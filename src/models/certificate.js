const { Sequelize, DataTypes } = require("sequelize");
const { sequelize } = require("../config/dataBase");
const Courses = require("./courses");
const User = require("./user");
const Organization = require("./organization");
const Certificate = sequelize.define(
  "Certificate",
  {
    // Model attributes are defined here
    course_id: {
      type: DataTypes.UUID,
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
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: "User",
        key: "id",
      },
    },
    quiz_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: "Quiz",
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
    tableName: "Certificate",
    timestamps: true,
  }
);

// Certificate.belongsTo(Courses, {
//   foreignKey: "course_id",
//   as: "course",
// });

// Certificate.belongsTo(Organization, {
//   foreignKey: "organization_id",
//   as: "organization",
// });

// Certificate.belongsTo(User, {
//   foreignKey: "user_id",
//   as: "user",
// });
module.exports = Certificate;
