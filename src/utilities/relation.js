const User = require("../models/user");
const Organization = require("../models/organization");
const Roles = require("../models/role");
const Courses = require("../models/courses");
const CoursesProgress = require("../models/coursesProgress");
const Quiz = require("../models/quiz");
const Certificate = require("../models/certificate");
const Location = require("../models/location");
const Invite = require("../models/invites");
const Device = require("../models/devices");
const DeviceMonthlyUsage = require("../models/deviceMonthlyUsage");
const UsageRecord = require("../models/usageRecord");
const UserLocation = require("../models/userLocation");

const relation = async () => {
  await User.belongsTo(Organization, {
    foreignKey: "organization_id",
    as: "user_organization",
  });

  await User.belongsTo(Roles, {
    foreignKey: "role_id",
    as: "role",
  });

  await Quiz.belongsTo(Courses, {
    foreignKey: "course_id",
    as: "course_id_in_quiz",
  });

  await Quiz.belongsTo(User, {
    foreignKey: "user_id",
    as: "user_id_in_quiz",
  });

  await Quiz.belongsTo(Organization, {
    foreignKey: "organization_id",
    as: "organization_id_in_quiz",
  });

  await Organization.belongsTo(Organization, {
    foreignKey: "parent_organization_id",
    as: "parent_organization_id_in_organization",
  });

  await Location.belongsTo(Organization, {
    foreignKey: "organization_id",
    as: "organization_location",
  });

  await Invite.belongsTo(Roles, {
    foreignKey: "role_id",
    as: "role_in_invite",
  });
  await Invite.belongsTo(Organization, {
    foreignKey: "organization_id",
    as: "organization_invite",
  });

  await Device.belongsTo(Location, {
    foreignKey: "location_id",
    as: "location",
  });

  await CoursesProgress.belongsTo(Courses, {
    foreignKey: "course_id",
    as: "course_id_in_progress",
  });

  await CoursesProgress.belongsTo(Organization, {
    foreignKey: "organization_id",
    as: "organization_id_progress",
  });

  await CoursesProgress.belongsTo(User, {
    foreignKey: "user_id",
    as: "user_id_in_progress",
  });

  await Certificate.belongsTo(Courses, {
    foreignKey: "course_id",
    as: "course_id_in_certificate",
  });

  await Certificate.belongsTo(Organization, {
    foreignKey: "organization_id",
    as: "organization_id_certificate",
  });

  await Certificate.belongsTo(User, {
    foreignKey: "user_id",
    as: "user_id_in_certificate",
  });

  await UserLocation.belongsTo(User, {
    foreignKey: "user_id",
    as: "user",
  });

  await UserLocation.belongsTo(Location, {
    foreignKey: "location_id",
    as: "location",
  });

  await Organization.hasMany(User, {
    foreignKey: "organization_id",
    as: "users",
  });

  await User.hasMany(CoursesProgress, {
    foreignKey: "user_id",
    as: "progresses",
  });

  await User.hasMany(Certificate, {
    foreignKey: "user_id",
    as: "certificates",
  });

  await User.hasMany(Quiz, {
    foreignKey: "user_id",
    as: "quizzes",
  });

  await Device.hasMany(UsageRecord, {
    foreignKey: "device_id",
    as: "usageRecords",
  });

  await UsageRecord.belongsTo(Device, {
    foreignKey: "device_id",
    as: "device",
  });

  await Device.hasMany(DeviceMonthlyUsage, {
    foreignKey: "device_id",
    as: "monthlyUsages",
  });

  await DeviceMonthlyUsage.belongsTo(Device, {
    foreignKey: "device_id",
    as: "device",
  });
};

module.exports = relation;
