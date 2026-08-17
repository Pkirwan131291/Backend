const { Sequelize, DataTypes } = require("sequelize");
const { sequelize } = require("../config/dataBase");

const UsageRecord = sequelize.define(
  "UsageRecord",
  {
    device_id: {
      type: DataTypes.STRING, // Change the type to match your device_id field
      allowNull: false,
      references: {
        model: "Device",
        key: "id",
      },
      primaryKey: true,
    },
    recorded_at: {
      type: DataTypes.DATE, // Change the type to match your recorded_at field
      allowNull: false,
      primaryKey: true,
    },
    start_sess: {
      type: DataTypes.DATE, // Change the type to match your start_sess field
      allowNull: false,
    },
    tot_relay: {
      type: DataTypes.INTEGER, // Change the type to match your tot_relay field
      allowNull: false,
    },
    relay_on: {
      type: DataTypes.BOOLEAN, // Change the type to match your relay_on field
      allowNull: false,
    },
  },
  {
    timestamps: false,
    tableName: "UsageRecord", // Change the table name to match your schema
    primaryKey: {
      name: "UsageRecord_pkey", // Specify the name of the primary key constraint
      fields: ["device_id", "recorded_at"], // Define the composite primary key
    },
  }
);

module.exports = UsageRecord;
