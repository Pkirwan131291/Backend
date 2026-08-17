const { Sequelize, DataTypes } = require("sequelize");
const { sequelize } = require("../config/dataBase");
const Roles = require("./role");
const Organization = require("./organization");
const Invite = sequelize.define(
  "Invites",
  {
    // Model attributes are defined here
    invite_code: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },

    role_id: {
      type: DataTypes.INTEGER,
      references: {
        model: "Roles",
        key: "id",
      },
    },

    organization_id: {
      type: DataTypes.INTEGER,
      references: {
        model: "Organization",
        key: "id",
      },
    },

    email: {
      type: DataTypes.STRING,
      allowNull: false,
      validate: {
        isEmail: true,
      },
    },
  },
  {
    timestamps: true,
    tableName: "Invites",
  }
);

// Invite.belongsTo(Roles, { foreignKey: "role_id", as: "role" });
// Invite.belongsTo(Organization, {
//   foreignKey: "organization_id",
//   as: "organization",
// });
module.exports = Invite;
