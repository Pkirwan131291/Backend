const { Sequelize, DataTypes } = require("sequelize");
const { sequelize } = require("../config/dataBase");

const DeviceMonthlyUsage = sequelize.define(
  "DeviceMonthlyUsage",
  {
    device_id: {
      type: DataTypes.STRING,
      allowNull: false,
      references: {
        model: "Device",
        key: "id",
      },
    },
    usage_date: {
      type: DataTypes.DATEONLY,
      allowNull: false,
    },
    total_usage_seconds: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    created_at: {
      type: DataTypes.DATE,
      allowNull: false,
    },
  },
  {
    tableName: "DeviceMonthlyUsage",
    timestamps: false,
  }
);

module.exports = DeviceMonthlyUsage;
