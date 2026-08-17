const express = require("express");
var cors = require("cors");
const app = express();
const routes = require("./routers/routes");
const { handleMulterError } = require("./utilities/upload");
// create all tables in sequelize
const { sequelize } = require("./config/dataBase");
const relation = require("./utilities/relation");
/*******MongoDB Connectivity */
const { connectDB } = require("./config/dataBase");

// Increase the body size limit to handle larger payloads (set to 50MB)
app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ extended: true, limit: "50mb" }));

let corsOptions = {};

const allowedOrigin = "https://wiz.halcyon-eco.com";

app.options("/health", cors());
app.get("/health", cors(), (req, res) => {
  res.status(200).send("OK");
});

app.options("/", cors());
app.get("/", cors(), (req, res) => {
  res.status(200).send("OK");
});

app.options("/stats", cors());
app.get("/stats", cors(), (req, res, next) => {
  next(); // Pass to the next matching route
});

if (process.env.NODE_ENV !== "dev") {
  corsOptions = {
    origin: allowedOrigin, // Changed to a single allowed origin
    optionsSuccessStatus: 200, // For legacy browser support
  };
}

app.use(cors(corsOptions));

const PORT = process.env.PORT || 3900;

// Custom middleware to restrict all requests
if (process.env.NODE_ENV !== "dev") {
  app.use((req, res, next) => {
    // Allow health checks
    if (
      req.path === "/health" ||
      req.path === "/" ||
      (req.method === "GET" && req.path === "/stats")
    ) {
      return next();
    }

    if (req.hostname !== "api.halcyon-eco.com") {
      return res.status(403).send("Access to this API is not allowed");
    }

    if (req.get("origin") !== allowedOrigin) {
      return res
        .status(403)
        .json({ error: "Requests are not allowed from this origin." });
    }

    next();
  });
}

/***Route binding*/
app.use("/", routes);

// Add error handling middleware for multer errors
app.use(handleMulterError);

// Add general error handling middleware
app.use((err, req, res, next) => {
  console.error("Server error:", err);
  res.status(500).json({
    success: false,
    message: "An unexpected error occurred on the server",
    error: process.env.NODE_ENV === "dev" ? err.message : undefined,
  });
});

connectDB();

sequelize.sync({ force: false }).then(() => {
  console.log("Drop and re-sync db.");
});

app.listen(PORT, () => {
  console.log(PORT);
  console.log(
    "The project is running on PORT 3900 AdminJS is under http://localhost:3900/admin"
  );
});

relation();
