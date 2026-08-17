const { Sequelize, DataTypes } = require("sequelize");

const { sequelize } = require("../config/dataBase");

const Organization = sequelize.define(
  "Organization",
  {
    // Model attributes are defined here
    id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      primaryKey: true,
      autoIncrement: true,
    },
    name: {
      type: DataTypes.STRING,
      allowNull: false,
      validate: {
        len: [3, 50],
      },
    },
    account_number: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    post_code: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    billing_contact_name: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    address1: {
        type: DataTypes.STRING,
      allowNull: true,
    },
    address2: {
        type: DataTypes.STRING,
      allowNull: true,
    },
    billing_city: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    billing_country: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    billing_country_code: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    billing_post_code: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    currency: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    is_Root: {
      type: DataTypes.BOOLEAN,
      defaultValue: true,
    },
    parent_organization_id: {
      type: DataTypes.INTEGER,
      references: {
        model: "Organization",
        key: "id",
      },
    },
  },
  {
    timestamps: true,
    tableName: "Organization",
  }
);

// an organization may have a parent organization
// Organization.belongsTo(Organization, {
//   foreignKey: "parent_organization_id",
//   as: "parent_organization",
// });

// export model quiz
module.exports = Organization;
