const { DataTypes } = require("sequelize");
const { sequelize } = require("../config/dataBase");

const User = sequelize.define(
  "User",
  {
    // Model attributes are defined here

    id: {
      type: DataTypes.STRING,
      primaryKey: true,
      allowNull: false,
    },

    first_name: {
      type: DataTypes.STRING,
      allowNull: false,
      validate: {
        len: [1, 50],
      },
    },
    last_name: {
      type: DataTypes.STRING,
      allowNull: false,
      validate: {
        len: [1, 50],
      },
    },
    email: {
      type: DataTypes.STRING,
      allowNull: false,
      unique: true,
      validate: {
        isEmail: true,
      },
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

    last_login_at: {
      type: DataTypes.DATE,
      defaultValue: null,
    },

    current_login_at: {
      type: DataTypes.DATE,
      defaultValue: null,
    },

    loginCount: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
    },

    active: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
    },

    isDeleted: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
    },

    fcmtoken: {
      type: DataTypes.STRING,
      defaultValue: "",
    },

    code: {
      type: DataTypes.INTEGER,
      allowNull: false,
      validate: {
        len: [5, 50],
      },
    },

    picture: {
      type: DataTypes.STRING,
      allowNull: true,
    },
  },
  {
    timestamps: true,
    tableName: "User",
  }
);

// User.belongsTo(Organization, {
//   foreignKey: "organization_id",
//   as: "parent_organization",
// });

// User.belongsTo(Roles, {
//   foreignKey: "role_id",
//   as: "role",
// });

// User.hasMany(CoursesProgress, {
//   foreignKey: "user_id",
//   as: "progresses",
// });
module.exports = User;
