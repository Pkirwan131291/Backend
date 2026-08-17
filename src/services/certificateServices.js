const CertificateSchema = require("../models/certificate");
const Courses = require("../models/courses");
const User = require("../models/user");
const Organization = require("../models/organization");
// create a Certificate from object
exports.createCertificate = async (query) => {
  return await CertificateSchema.create(query);
};

// get a Certificate from object
exports.getCertificate = async (query) => {
  return await CertificateSchema.findOne({
    where: query,
    include: [
      {
        model: User,
        as: "user_id_in_certificate",
        where: {
          isDeleted: false,
        },
        attributes: [], // Don't include user attributes in the result
      },
    ],
  });
};

// get all Certificate from object
exports.getAllCertificate = async (query) => {
  return await CertificateSchema.findAll({
    where: query,
    include: [
      {
        model: User,
        as: "user_id_in_certificate",
        where: {
          isDeleted: false,
        },
        attributes: [], // Don't include user attributes in the result
      },
    ],
  });
};

// update a Certificate from object
exports.updateCertificateById = async (query, data) => {
  return await CertificateSchema.update(data, {
    where: query,
  });
};
