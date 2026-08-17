const { DataTypes } = require("sequelize");
const { sequelize } = require("../config/dataBase");

const Device = sequelize.define(
  "Device",
  {
    id: {
      type: DataTypes.STRING, // Use the appropriate data type for your "id" column
      primaryKey: true,
    },
    // Model attributes are defined here
    name: {
      type: DataTypes.STRING,
      allowNull: false,
      validate: {
        len: [3, 50],
      },
    },

    location_id: {
      type: DataTypes.INTEGER,
      references: {
        model: "Location",
        key: "id",
      },
    },

    total_used_hours: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
    },

    litres_per_hour: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
    },
    schedule: {
      type: DataTypes.STRING,
      defaultValue: "5,5,5,5,5,5,5",
    },
  },
  {
    timestamps: true,
    tableName: "Device",
  }
);

module.exports = Device;
