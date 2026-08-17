const { Sequelize, DataTypes } = require("sequelize");
const { sequelize } = require("../config/dataBase");
const Organization = require("./organization");
const UserLocationSchema = sequelize.define(
  "UserLocation",
  {
    // Model attributes are defined here
    location_id: {
      type: DataTypes.INTEGER,
      references: {
        model: "Location",
        key: "id",
      },
    },
    user_id: {
      type: DataTypes.UUID,
      references: {
        model: "User",
        key: "id",
      },
    },
  },
  {
    timestamps: false,
    tableName: "UserLocation",
  }
);

module.exports = UserLocationSchema;
