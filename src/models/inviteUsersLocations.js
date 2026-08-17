const { Sequelize, DataTypes } = require("sequelize");
const { sequelize } = require("../config/dataBase");
const InviteSchema = require("./invites"); // Assuming you have a Invite model defined
const LocationSchema = require("./location"); // Assuming you have a Location model defined

const InviteUsersLocations = sequelize.define(
  "InviteUsersLocations",
  {
    invite_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: InviteSchema,
        key: "id",
      },
    },
    location_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: LocationSchema,
        key: "id",
      },
    },
  },
  {
    timestamps: false,
    tableName: "InviteUsersLocations",
  }
);

module.exports = InviteUsersLocations;
