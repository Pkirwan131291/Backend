const { Sequelize, QueryTypes } = require("sequelize");
const OrganizationSchema = require("../models/organization");
const UserSchema = require("../models/user");
const { sequelize } = require("../config/dataBase");
const DeviceSchema = require("../models/devices");

// create a Organization from object
exports.createOrganization = async (query) => {
  return await OrganizationSchema.create(query);
};

// get a Organization from object
// if parent_organization_id is not null then include parent_organization in the result
exports.getOrganization = async (query) => {
  return await OrganizationSchema.findOne({
    where: query,
    include: [
      {
        model: OrganizationSchema,
        as: "parent_organization_id_in_organization",
      },
    ],
  });
};

// get all Organization from object
exports.getAllOrganization = async (query) => {
  return await OrganizationSchema.findAll({
    where: query,
    order: [["name", "ASC"]],
  });
};

// update a Organization from object
exports.updateOrganizationById = async (query, data) => {
  return await OrganizationSchema.update(data, {
    where: query,
    // returning: true,
  });
};

exports.listOrganizations = async (organizationId) => {
  try {
    let query = `
      SELECT
        o.id,
        o.name,
        o.address1,
        o.address2,
        o.parent_organization_id,
        o.billing_contact_name,
        o.post_code,
        o.billing_city,
        o.billing_post_code,
        o.billing_city,
        o.billing_country,
        o.currency,
        COALESCE(u.active_user_count, 0) AS num_employees,
        COALESCE(u.certificate_count, 0) AS courses_complete,
        COALESCE(l.location_count, 0) AS num_locations
      FROM
          "Organization" AS o
      LEFT JOIN (
          SELECT
              u.organization_id,
              COUNT(u.id) AS active_user_count,
              COUNT(c.organization_id) AS certificate_count
          FROM
              "User" AS u
          LEFT JOIN "Certificate" AS c ON u.id = c.user_id
          WHERE u.active != false AND u."isDeleted" = false
          GROUP BY u.organization_id
      ) AS u ON u.organization_id = o.id
      LEFT JOIN (
          SELECT
              organization_id,
              COUNT(DISTINCT id) AS location_count
          FROM
              public."Location"
          GROUP BY organization_id
      ) AS l ON l.organization_id = o.id
    `;

    if (organizationId) {
      query += ` WHERE o.id = :organizationId`;
    }

    query += ` ORDER BY num_employees DESC;`;

    let results = await sequelize.query(query, {
      type: QueryTypes.SELECT,
      replacements: { organizationId },
    });

    return results;
  } catch (error) {
    console.log({ error });
    throw error;
  }
};
