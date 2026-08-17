const InvitesSchema = require("../models/invites");
const Roles = require("../models/role");
const Organization = require("../models/organization");
const { sequelize } = require("../config/dataBase");
const { QueryTypes } = require("sequelize");

// create a Invites from object
exports.createInvites = async (query) => {
  return await InvitesSchema.create(query);
};

// get a Invites from object
// exports.getInvites = async (query) => {
//   return await InvitesSchema.findOne({
//     where: query,
//     include: [
//       {
//         model: Organization,
//         as: "organization_invite",
//       },
//       {
//         model: Roles,
//         as: "role_in_invite",
//       },
//     ],
//   });
// };

exports.deleteByInviteId = async (params) => {
  try {
    const query = `
      WITH deleted_locations AS (
          DELETE FROM public."InviteUsersLocations"
          WHERE invite_id = :invite_id
              )
      DELETE FROM public."Invites"
      WHERE id = :invite_id;
    `;

    await sequelize.query(query, {
      type: QueryTypes.DELETE,
      replacements: params,
    });

    return true;
  } catch (error) {
    console.log({ error });
    throw error;
  }
};

exports.getInvites = async (params) => {
  // let input = params?.id ? "u.id = :id" : "u.email = :email";
  try {
    const query = `
    SELECT i.id, i.invite_code, i.organization_id, i.role_id, i.email, ARRAY_AGG(iul.location_id) as location_ids 
    FROM public."Invites" as i
    LEFT JOIN public."InviteUsersLocations" as iul on iul.invite_id = i.id 
    where i.invite_code = :invite_code
    group by i.id, i.invite_code, i.organization_id
    `;

    let results = await sequelize.query(query, {
      type: QueryTypes.SELECT,
      replacements: params,
    });

    return results?.[0];
  } catch (error) {
    console.log({ error });
    throw error;
  }
};

exports.getInvitesByLocationId = async (params) => {
  // let input = params?.id ? "u.id = :id" : "u.email = :email";
  try {
    const query = `
    Select DISTINCT i.email,i.id, l.location_id, i.invite_code, invite_code, role_id, r.name as role, organization_id, r."createdAt" from public."Invites" as i
    join public."InviteUsersLocations" as l on i.id = l.invite_id
    left join public."Roles" as r on r.id = i.role_id
    where location_id in (:location_ids)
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

// get all Invites from object
exports.getAllInvites = async (query) => {
  return await InvitesSchema.findAll({ where: query });
};

// update a Invites from object
exports.updateInvitesById = async (query, data) => {
  return await InvitesSchema.update(data, {
    where: query,
  });
};

exports.updateOrCreateByEmail = async (query, data) => {
  let transaction;
  try {
    transaction = await sequelize.transaction();

    const [updatedOrCreatedRow, created] = await InvitesSchema.findOrCreate({
      where: query,
      defaults: data,
      transaction,
    });

    if (!created) {
      // If the record already existed, update it
      await InvitesSchema.update(data, {
        where: query,
        transaction,
      });
    }

    await transaction.commit();
    return updatedOrCreatedRow;
  } catch (error) {
    if (transaction) {
      await transaction.rollback();
    }
    throw error;
  }
};

exports.getAllInvitesWithAccessControl = async (params) => {
  try {
    const { userId, role_id, organization_id, location_ids } = params;
    console.log({ userId, role_id, organization_id, location_ids });

    // Build the WHERE clause based on user role and organization
    let whereClause = "";

    // Super Admin from organization 1 can access all invites
    if (role_id === 3 && organization_id === 1) {
      whereClause = "";
    }
    // Super Admin from other organizations can only access their organization's invites
    else if (role_id === 3) {
      whereClause = `WHERE i.organization_id = ${organization_id}`;
    }
    // Admin can access invites from their locations
    else if (role_id === 1 && location_ids && location_ids.length > 0) {
      whereClause = `WHERE iul.location_id IN (${location_ids.join(",")})`;
    }
    // Employees have no access - return empty array
    else {
      return [];
    }

    const query = `
      SELECT 
        i.id, 
        i.invite_code, 
        i.email, 
        i.role_id, 
        r.name as role_name,
        i.organization_id, 
        o.name as organization_name,
        ARRAY_AGG(DISTINCT iul.location_id) as location_ids,
        ARRAY_AGG(DISTINCT l.name) as location_names,
        i."createdAt"
      FROM 
        public."Invites" as i
      LEFT JOIN 
        public."InviteUsersLocations" as iul ON iul.invite_id = i.id
      LEFT JOIN 
        public."Location" as l ON l.id = iul.location_id
      LEFT JOIN 
        public."Organization" as o ON o.id = i.organization_id
      LEFT JOIN 
        public."Roles" as r ON r.id = i.role_id
      ${whereClause}
      GROUP BY 
        i.id, i.invite_code, i.email, i.role_id, r.name, i.organization_id, o.name, i."createdAt"
      ORDER BY 
        i."createdAt" DESC
    `;

    const results = await sequelize.query(query, {
      type: QueryTypes.SELECT,
      replacements: params,
    });

    return results;
  } catch (error) {
    console.log({ error });
    throw error;
  }
};
