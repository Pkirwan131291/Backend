const { Sequelize, DataTypes } = require("sequelize");
const { sequelize } = require("../config/dataBase");
const Organization = require("./organization");
const Location = sequelize.define(
  "Location",
  {
    id: {
      type: DataTypes.INTEGER, // Use the appropriate data type for your "id" column
      primaryKey: true,
      autoIncrement: true,
    },
    // Model attributes are defined here
    name: {
      type: DataTypes.STRING,
      allowNull: false,
      validate: {
          len: [3, 50],
      },
    },
    address1: {
        type: DataTypes.STRING,
      defaultValue: null,
    },
    address2: {
        type: DataTypes.STRING,
      defaultValue: null,
    },
    address_3: {
        type: DataTypes.STRING,
      defaultValue: null,
    },
    country: {
      type: DataTypes.STRING,
      defaultValue: null,
    },
    city: {
      type: DataTypes.STRING,
      defaultValue: null,
    },
    post_Code: {
      type: DataTypes.STRING,
      defaultValue: null,
    },
    organization_id: {
      type: DataTypes.INTEGER,
      references: {
        model: "Organization",
        key: "id",
      },
    },
    lat: {
      type: DataTypes.DOUBLE,
      defaultValue: null,
    },
    long: {
      type: DataTypes.DOUBLE,
      defaultValue: null,
    },
    local_currency: {
      type: DataTypes.STRING,
      defaultValue: null,
    },
    oil_Cost_liter: {
      type: DataTypes.DOUBLE,
    },
    oil_Cost_hour: {
      type: DataTypes.DOUBLE,
    },
    liters_cost_hour: {
      type: DataTypes.DOUBLE,
    },
    contact_name: {
      type: DataTypes.STRING,
    },
    contact_email: {
      type: DataTypes.STRING,
    },
    contact_phone: {
      type: DataTypes.STRING,
    },
  },
  {
    timestamps: true,
    tableName: "Location",
  }
);

// Location.belongsTo(Organization, {
//   foreignKey: "organization_id",
//   as: "organization",
// });
// export model location
module.exports = Location;
