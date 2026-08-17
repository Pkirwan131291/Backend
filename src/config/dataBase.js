// const mongoose = require("mongoose");
// require("dotenv").config();

// const connectDB = async () => {
//   try {
//     await mongoose.connect(process.env.mongouri, {
//       useNewUrlParser: true,
//       useUnifiedTopology: true,
//     });
//     console.log("MongoDB is Connnected");
//   } catch (error) {
//     console.error(error.message);
//     process.exit(1);
//   }
// };
// module.exports = connectDB;

const { Sequelize } = require("sequelize");
require("dotenv").config();
// let endpoint = "quiz-db.cvmuovam6pjl.eu-north-1.rds.amazonaws.com";
// let port = 5432;
// let username = "postgres";
// let password = "hamza5570";
// let database = "quizDB";

// const sequelize = new Sequelize("", "", "", {
//   dialect: "sqlite",
//   storage: `./${database}.sqlite`,
// });
// const sequelize = new Sequelize(
//   process.env.database,
//   process.env.userID,
//   process.env.password,
//   {
//     host: process.env.endpoint,
//     port: process.env.db_port,
//     dialect: "postgres",
//     dialectOptions: {
//       ssl: {
//         require: true,
//         rejectUnauthorized: false,
//       },
//     },
//   }
// );

const sequelize = new Sequelize(
  process.env.RDS_DB_NAME,
  process.env.RDS_USERNAME,
  process.env.RDS_PASSWORD,
  {
    host: process.env.RDS_HOSTNAME,
    port: process.env.RDS_PORT,
    dialect: "postgres",
    logging: false, // Disable logging
    dialectOptions: {
      ssl:
        process.env.NODE_ENV === "dev"
          ? false
          : {
              require: true,
              rejectUnauthorized: false,
            },
    },
  }
);

const connectDB = async () => {
  try {
    await sequelize.authenticate();
    console.log("Connection has been established successfully.");
    return sequelize; // this is so that we can use it in other files
  } catch (error) {
    console.error("Unable to connect to the database:", error.message);
  }
};

module.exports = { connectDB, sequelize };
