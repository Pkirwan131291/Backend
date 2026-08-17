const UserSchema = require("../models/user");
const CertificateSchema = require("../models/certificate");
const QuizService = require("./quizService");
const CourseProgressService = require("./coursesProgressService");
const CoursesProgress = require("../models/coursesProgress");
const { sequelize } = require("../config/dataBase");
const { QueryTypes } = require("sequelize");
const UserLocationSchema = require("../models/userLocation");
const Quiz = require("../models/quiz");
const { config, cognitoIdp } = require("../utilities/aws");

exports.getAllCourseProgressAndQuizResults = async (query) => {
  const organizationId = parseInt(query.organization_id);

  return UserSchema.findAll({
    where: {
      organization_id: organizationId,
      active: true,
      isDeleted: false,
    },
    attributes: ["id", "first_name", "last_name", "picture"],
    include: [
      {
        model: CertificateSchema,
        as: "certificates",
        required: false,
        attributes: ["score", "passed", "createdAt"],
      },
      {
        model: CoursesProgress,
        as: "progresses",
        required: false,
        attributes: ["progress"],
      },
    ],
  });
};
// exports.getAllCourseProgressAndQuizResults = async (query) => {
//   const organizationId = new mongoose.Types.ObjectId(query.organization_id);
//   console.log(organizationId);
//   return UserSchema.aggregate([
//     { $match: { ...query, organization_id: organizationId } }, // Use $match instead of match
//     {
//       $lookup: {
//         from: "coursesprogresses",
//         localField: "_id",
//         foreignField: "user_id",
//         as: "progresses",
//       },
//     },
//     {
//       $unwind: "$progresses",
//     },
//     {
//       $lookup: {
//         from: "quizzes",
//         localField: "_id",
//         foreignField: "user_id",
//         as: "quizzes",
//       },
//     },
//     {
//       $project: {
//         user_id: "$_id",
//         first_name: 1,
//         last_name: 1,
//         email: 1,
//         picture: 1,
//         progress: {
//           $min: [
//             { $multiply: [{ $divide: ["$progresses.progress", 5] }, 100] },
//             100,
//           ],
//         },
//         course_id: "$progresses.course_id",
//         score: {
//           $ifNull: [{ $arrayElemAt: ["$quizzes.score", 0] }, 0],
//         },
//         passed: {
//           $ifNull: [{ $arrayElemAt: ["$quizzes.passed", 0] }, false],
//         },
//         _id: 0,
//       },
//     },
//   ]);
// };

// create a user from object
exports.createUser = async (query) => {
  const createdUser = await UserSchema.create(query);

  const user_id = createdUser.dataValues.id; // Assuming the user_id is available in the createdUser object

  if (query?.location_ids[0] !== null) {
    const userLocations = query.location_ids.map((location_id) => ({
      location_id: location_id,
      user_id: user_id,
    }));

    await UserLocationSchema.bulkCreate(userLocations);
  }

  await QuizService.createQuiz({
    user_id,
    course_id: 1,
    organization_id: createdUser.organization_id,
    score: 0,
    passed: false,
  });
  await CourseProgressService.createCoursesProgress({
    user_id,
    course_id: 1,
    organization_id: createdUser.organization_id,
    progress: 0,
    is_completed: false,
  });

  return createdUser;
};

// exports.getUserById = async (query) => {
//   return await UserSchema.findOne({
//     where: query,
//     include: [
//       {
//         model: Organization,
//         as: "user_organization",
//       },
//       {
//         model: Roles,
//         as: "role",
//       },
//     ],
//   });
// };

exports.getUser = async (params) => {
  let input = params?.id || params?._id ? "u.id = :id" : "u.email = :email";

  try {
    const query = `
       SELECT 
          u.id, 
          first_name, 
          last_name, 
          r.name as role, 
          u.role_id,
          ARRAY_AGG(ul.location_id) as location_ids, -- Combine location_ids into an array
          ARRAY_AGG(l.name) as location_names, -- Combine location names into an array
          email, 
          u.organization_id, 
		  o.name as organization_name,
          last_login_at, 
          current_login_at, 
          "loginCount", 
          active, 
          code, 
          picture, 
          u."createdAt", 
          u."updatedAt",
          u.fcmtoken as fcmtoken
      FROM 
          public."User" as u
	  JOIN 
          public."Organization" as o ON o.id = u.organization_id
      JOIN 
          public."Roles" as r ON u.role_id = r.id
      LEFT JOIN 
          public."UserLocation" as ul ON ul.user_id = u.id
      LEFT JOIN 
          public."Location" as l ON l.id = ul.location_id
      where ${input} AND u."isDeleted" = false
      GROUP BY 
          u.id, 
          first_name, 
          last_name, 
          r.name, 
		  o.name,
          email, 
          u.organization_id, 
          last_login_at, 
          current_login_at, 
          "loginCount", 
          active, 
          code, 
          picture, 
          u."createdAt", 
          u."updatedAt",
          u.fcmtoken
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

// get all users from object
exports.getAllUsers = async (query) => {
  return await UserSchema.findAll({
    where: {
      ...query,
      isDeleted: false,
    },
  });
};

// update a user from object
exports.updateUserById = async (query, data) => {
  const [updatedRowsCount, _] = await Promise.all([
    UserSchema.update(data, {
      where: query,
    }),
  ]);
  return updatedRowsCount;
};

exports.deleteUserForLocationById = async (params) => {
  const { userId, locationId } = params;

  // First check if the user is not deleted
  const user = await UserSchema.findOne({
    where: {
      id: userId,
      isDeleted: false,
    },
  });

  if (!user) {
    return 0; // User not found or is deleted
  }

  // If locationId is provided, delete only that specific location
  // Otherwise, delete all locations for the user
  if (locationId) {
    return await UserLocationSchema.destroy({
      where: {
        user_id: userId,
        location_id: locationId,
      },
    });
  } else {
    return await UserLocationSchema.destroy({
      where: {
        user_id: userId,
      },
    });
  }
};

exports.getUsersWithCert = async (params) => {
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
        l.id IN (:locations) and u.active != false and u."isDeleted" = false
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

exports.getTotalActiveUsersInOrganization = async (organizationId) => {
  try {
    const count = await UserSchema.count({
      where: {
        organization_id: organizationId,
        active: true,
        isDeleted: false,
      },
    });

    return count;
  } catch (error) {
    // Handle any errors that occur during the database query
    console.error("Error counting active users:", error);
    throw error;
  }
};

exports.deleteUserById = async (userId, email) => {
  const transaction = await UserSchema.sequelize.transaction(); // Start transaction
  try {
    // Perform deletions sequentially or ensure they await within the same transaction
    const deletePromises = [
      CoursesProgress.findOne({ where: { user_id: userId } }).then((exists) => {
        if (exists) {
          return CoursesProgress.destroy({
            where: { user_id: userId },
            transaction,
          });
        }
      }),
      Quiz.findOne({ where: { user_id: userId } }).then((exists) => {
        if (exists) {
          return Quiz.destroy({
            where: { user_id: userId },
            transaction,
          });
        }
      }),
      CertificateSchema.findOne({ where: { user_id: userId } }).then(
        (exists) => {
          if (exists) {
            return CertificateSchema.destroy({
              where: { user_id: userId },
              transaction,
            });
          }
        }
      ),
      UserLocationSchema.findOne({ where: { user_id: userId } }).then(
        (exists) => {
          if (exists) {
            return UserLocationSchema.destroy({
              where: { user_id: userId },
              transaction,
            });
          }
        }
      ),
    ];

    await Promise.all(deletePromises); // Await all deletions within the transaction

    const userExists = await UserSchema.findOne({
      where: { id: userId },
      transaction,
    });

    if (userExists) {
      await UserSchema.destroy({ where: { id: userId }, transaction });
    }

    // Commit the transaction after all operations are done
    await transaction.commit();

    // Remove the user from Cognito
    await cognitoIdp
      .adminDeleteUser({
        UserPoolId: config.UserPoolId, // Replace with your Cognito User Pool ID
        Username: email,
      })
      .promise();

    return {
      status: "success",
      message: "User and associated data successfully deleted.",
    };
  } catch (error) {
    // Rollback the transaction in case of an error
    // await transaction.rollback();
    throw new Error(`Failed to delete user: ${error.message}`);
  }
};

exports.getUserByEmail = async (params) => {
  try {
    const { email, organization_id, role_id, location_ids } = params;

    // Build the WHERE clause based on user role and organization
    let whereClause =
      "WHERE LOWER(u.email) LIKE LOWER(CONCAT('%', :email, '%')) AND u.\"isDeleted\" = false";

    // Super Admin from organization 1 can access any user
    if (role_id === 3 && organization_id === 1) {
      // No additional restrictions
    }
    // Super Admin from other organizations can only access users in their organization
    else if (role_id === 3) {
      whereClause += " AND u.organization_id = :organization_id";
    }
    // Admin can only access users in their organization and locations
    else if (role_id === 1 && location_ids && location_ids.length > 0) {
      whereClause +=
        " AND u.organization_id = :organization_id AND ul.location_id IN (:location_ids)";
    }
    // Other roles have no access
    else {
      return null;
    }

    const query = `
      SELECT 
      u.id AS user_id,
      u.first_name,
      u.last_name,
      u.role_id,
      u.email,
      o.name AS organization,
      o.id AS organization_id,
      u.active AS isActive,
      ARRAY_AGG(l.id) AS location_ids,
      ARRAY_AGG(l.name) AS location_names,
      u."isDeleted",
      CASE 
        WHEN u.fcmtoken IS NOT NULL AND u.fcmtoken <> '' THEN TRUE 
        ELSE FALSE 
      END AS isAppInstalled,
      ARRAY_AGG(l.id) AS locations  -- Added to bring back locations as an array
      FROM public."User" u
      LEFT JOIN public."UserLocation" ul ON u.id = ul.user_id
      LEFT JOIN public."Location" l ON ul.location_id = l.id
      LEFT JOIN public."Organization" o ON u.organization_id = o.id
      ${whereClause}
      GROUP BY u.id, o.id, u.first_name, u.last_name, u.role_id, o.name, u.active, u."isDeleted", u.fcmtoken
    `;

    console.log({ query, replacements: params });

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

exports.createUserLocation = async (data) => {
  try {
    return await UserLocationSchema.create(data);
  } catch (error) {
    console.log({ error });
    throw error;
  }
};
