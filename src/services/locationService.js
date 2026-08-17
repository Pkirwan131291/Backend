const LocationSchema = require("../models/location");
const { QueryTypes } = require("sequelize");
const { sequelize } = require("../config/dataBase");
const UserLocationSchema = require("../models/userLocation");
const User = require("../models/user");

// create a Location from object
exports.createLocation = async (query) => {
  return await LocationSchema.create(query);
};

exports.getLocation = async (query) => {
  const location = await LocationSchema.findOne({
    where: query,
  });
  if (location) {
    return location.dataValues;
  } else {
    return null; // Handle the case where no location was found
  }
};

exports.getLocationWithOrganization = async (props) => {
  const { locationIdFromParams } = props;
  try {
    const query = `
      SELECT  
        l.id as location_id, 
        l.name as location_name,
        l.organization_id, 
        o.name,
        o.currency
      FROM 
        "Location" AS l
      JOIN 
        "Organization" AS o ON l.organization_id = o.id
        WHERE l.id = ${locationIdFromParams}
    `;
    const result = await sequelize.query(query, {
      type: QueryTypes.SELECT,
      replacements: props,
    });
    return result[0] || null;
  } catch (error) {
    console.log({ error });
    throw error;
  }
};

exports.getUsersWithCertificates = async (params) => {
  let andQuery = "";
  if (params?.organization_id) {
    (" and l.organization_id = :organization_id");
  }
  try {
    const query = `
      SELECT 
        DISTINCT u.id as id, 
        u.first_name, 
        u.last_name,
        u.active,
        c.id as certificate_id, 
        c."createdAt" AS date_passed, 
        c.score, 
        c.passed,
        cp.progress,
        u."createdAt" as registered_date,
        u.email
      FROM 
        "User" AS u
      JOIN 
        "UserLocation" AS ul ON u.id = ul.user_id
      JOIN 
        "Location" AS l ON l.id = ul.location_id
      LEFT JOIN 
        "Certificate" AS c ON c.user_id = u.id 
      LEFT JOIN
        "CoursesProgress" AS cp ON cp.user_id = u.id
      WHERE 
        l.id IN (:locations) and u.active != false
        ${andQuery}
    `;

    let results = await sequelize.query(query, {
      type: QueryTypes.SELECT,
      replacements: params,
    });

    return results;
  } catch (error) {
    console.log({ error });
    throw error;
  }
};

exports.getUsersForLocationById = async (params) => {
  const { locationId } = params;
  return await UserLocationSchema.findAll({
    where: {
      location_id: locationId,
    },
    include: [
      {
        model: User,
        as: "user",
        where: {
          isDeleted: false,
        },
        attributes: [], // Don't include user attributes in the result
      },
    ],
  });
};

exports.getRestaurantStats = async (props) => {
  const { organization, locationIds } = props;

  let isWhere = false;
  const whereConditions = [];
  const replacements = {};

  if (organization) {
    isWhere = true;
    whereConditions.push("l.organization_id = :organizationId");
    replacements.organizationId = organization;
  }

  if (locationIds && locationIds.length > 0) {
    isWhere = true;
    whereConditions.push("l.id IN (:locationIds)");
    replacements.locationIds = locationIds;
  }

  let whereText = "";
  if (isWhere) {
    whereText = "WHERE " + whereConditions.join(" AND ");
  }
  try {
    const query = `
      SELECT
        l.id,
          l.name AS "name",
          CONCAT(l.address1, ' ', l.address2) AS "address",
          COUNT(DISTINCT CASE WHEN cp.progress > 9 THEN cp.user_id END) AS "courses_complete",
          COUNT(DISTINCT c.id) AS "trainings_complete",
          COUNT(DISTINCT u.id) AS "total_employees"
      FROM
          public."Location" AS l
      LEFT JOIN
          public."UserLocation" AS ul ON l.id = ul.location_id
      LEFT JOIN
          public."User" AS u ON u.id = ul.user_id AND u.active = true AND u."isDeleted" = false
      LEFT JOIN
          public."Certificate" AS c ON c.user_id = u.id
      LEFT JOIN
          public."CoursesProgress" AS cp ON cp.user_id = u.id
      ${whereText}
      GROUP BY
          l.id, l.name, l.address1, l.address2
      ORDER BY "total_employees" DESC, "trainings_complete", "courses_complete" DESC;
    `;
    let results = await sequelize.query(query, {
      type: QueryTypes.SELECT,
      replacements,
    });

    return results;
  } catch (error) {
    console.log({ error });
    throw error;
  }
};

// get all Location from object
exports.getAllLocation = async (query) => {
  return await LocationSchema.findAll({ where: query, raw: true });
};

// update a Location from object
exports.updateLocationById = async (query, data) => {
  return await LocationSchema.update(data, {
    where: query,
  });
};
