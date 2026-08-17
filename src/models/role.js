// import sequelize
const { Sequelize, DataTypes } = require("sequelize");
const { sequelize } = require("../config/dataBase");

// create schema for role
const Roles = sequelize.define("Roles", {
  // Model attributes are defined here
  name: {
    type: DataTypes.STRING,
    allowNull: false,
    validate: {
      len: [3, 50],
    },
  },
  description: {
    type: DataTypes.STRING,
    allowNull: false,
    validate: {
      len: [3, 50],
    },
  },
});

//  export role schema
module.exports = Roles;
