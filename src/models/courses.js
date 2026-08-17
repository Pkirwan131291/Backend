const { Sequelize, DataTypes } = require("sequelize");
const { sequelize } = require("../config/dataBase");

const Courses = sequelize.define(
  "Courses",
  {
    // Model attributes are defined here
    name: {
      type: DataTypes.STRING,
      allowNull: false,
      validate: {
        is: /^[a-zA-Z0-9]+$/i,
        len: [3, 50],
      },
    },
    description: {
      type: DataTypes.STRING,
      defaultValue: null,
    },
    cover_photo: {
      type: DataTypes.STRING,
      defaultValue: null,
    },
  },
  {
    timestamps: true,
    tableName: "Courses",
  }
);

module.exports = Courses;
