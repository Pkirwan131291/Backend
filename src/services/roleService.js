const roleSchema = require("../models/role");

// create a Quiz from object
exports.createRole = async (query) => {
  return await roleSchema.create(query);
};

// get a Quiz from object
exports.getRole = async (query) => {
  return await roleSchema.findOne({ where: query });
};

// get all Quiz from object
exports.getAllRole = async (query) => {
  return await roleSchema.findAll({ where: query });
};

// update a Quiz from object
exports.updateRoleById = async (query, data) => {
  return await roleSchema.update(data, {
    where: query,
  });
};
