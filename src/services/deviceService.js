const { sequelize } = require("../config/dataBase");
const DeviceSchema = require("../models/devices");
const { Op, QueryTypes } = require("sequelize");

// create a Device from object
exports.createDevice = async (query) => {
  return await DeviceSchema.create(query);
};

exports.getDevices = async (props) => {
  const { organizationIds, locationIds, organizationIdFromParams } = props; // Assuming organizationIds and locationIds are arrays of IDs

  let isWhere = false;
  const whereConditions = [];
  const replacements = {};

  if (organizationIds && organizationIds.length > 0) {
    isWhere = true;
    whereConditions.push("l.organization_id IN (:organizationIds)");
    replacements.organizationIds = organizationIds;
  }

  if (locationIds && locationIds.length > 0) {
    isWhere = true;
    whereConditions.push("l.id IN (:locationIds)");
    replacements.locationIds = locationIds;
  }
  if (organizationIdFromParams && organizationIdFromParams.length > 0) {
    isWhere = true;
    whereConditions.push("l.organization_id IN (:organizationIdFromParams)");
    replacements.organizationIdFromParams = organizationIdFromParams;
  }

  let whereText = "";
  if (isWhere) {
    whereText = "WHERE " + whereConditions.join(" AND ");
  }

  try {
    const query = `
      SELECT
        d.id,
        l.id as location_id,
        d.name,
        d.total_used_hours,
        l.name AS location_name,
        l.address1,
        l.lat,
        l.long,
        l.city,
        l.country,
        l.organization_id,
        l."local_currency",
        l."oil_Cost_liter",
        O.name as organization_name,
        d."createdAt"
      FROM public."Device" AS d
      LEFT JOIN public."Location" AS l ON d.location_id = l.id
      LEFT JOIN public."Organization" AS O ON l.organization_id = O.id
        ${whereText}
      ORDER BY location_name
    `;

    const results = await sequelize.query(query, {
      type: QueryTypes.SELECT,
      replacements,
    });

    return results;
  } catch (error) {
    console.error({ error });
    throw error;
  }
};

exports.getDevicesOneLocation = async (props) => {
  const { locationId } = props;
  const replacements = {};
  replacements.locationId = locationId;

  try {
    const query = `
      SELECT
        d.id,
        d.name,
        d.total_used_hours,
        d."createdAt",
        d.location_id,
        l.name as location_name
      FROM public."Device" AS d
      LEFT JOIN public."Location" AS l ON d.location_id = l.id
      WHERE d.location_id = ${locationId}
      ORDER BY "createdAt";
    `;

    const results = await sequelize.query(query, {
      type: QueryTypes.SELECT,
      replacements,
    });

    return results;
  } catch (error) {
    console.error({ error });
    throw error;
  }
};

// get a Device from object
exports.getDevice = async (query) => {
  return await DeviceSchema.findOne({
    where: query,
  });
};

// get all Device from object
exports.getAllDevice = async (organization_id) => {
  try {
    let query = `
      SELECT
        d.id,
        l.organization_id,
        d.name,
        d.total_used_hours,
        d.litres_per_hour,
        d.total_used_hours,
        d.location_id
      FROM public."Device" AS d
      LEFT JOIN public."Location" AS l ON d.location_id = l.id
    `;

    if (organization_id) {
      query += ` WHERE l.organization_id = :organization_id`;
    }

    const results = await sequelize.query(query, {
      type: QueryTypes.SELECT,
      replacements: { organization_id },
    });

    return results;
  } catch (error) {
    console.error({ error });
    throw error;
  }
};

exports.getLocationsWithDevices = async () => {
  try {
    let query = `
      SELECT 
      l.id AS location_id,
      l.name AS location_name,
      l.lat,
      l.long,
      l."oil_Cost_liter",
      COALESCE(ARRAY_AGG(d.id) FILTER (WHERE d.id IS NOT NULL), '{}') AS devices,
      COALESCE(ARRAY_AGG(d.name) FILTER (WHERE d.id IS NOT NULL), '{}') AS device_names
      FROM 
          public."Location" AS l
      LEFT JOIN 
          public."Device" AS d ON d.location_id = l.id
      GROUP BY 
          l.id, l.name, l.lat, l.long, l."oil_Cost_liter"
      ORDER BY 
          location_name;
    `;

    const results = await sequelize.query(query, {
      type: QueryTypes.SELECT,
    });

    return results;
  } catch (error) {
    console.error({ error });
    throw error;
  }
};

// update a Device from object
exports.pdateDeviceByIdu = async (query, data) => {
  return await DeviceSchema.update(data, {
    where: query,
  });
};
