"use strict";
const jwt = require("jsonwebtoken");
const jwksClient = require("jwks-rsa");
// // Your Cognito User Pool details
const region = process.env.COGNITO_REGION;
const userPoolId = process.env.COGNITO_USER_POOL_ID;
const clientId = process.env.COGNITO_CLIENT_ID;

// Generate the JWKS URL
const jwksUrl = `https://cognito-idp.${region}.amazonaws.com/${userPoolId}/.well-known/jwks.json`;

// Set up the JWKS client
const client = jwksClient({
  jwksUri: jwksUrl,
});

// Function to get the signing key from JWKS
const getKey = (header, callback) => {
  client.getSigningKey(header.kid, (err, key) => {
    if (err) {
      return callback(err, null);
    }
    const signingKey = key.getPublicKey();
    callback(null, signingKey);
  });
};

// Function to verify JWT
const verifyToken = async (req, res, next) => {
  let token = req.header("x-auth-token");

  // Check if token exists
  if (!token) {
    return res.status(401).json({
      success: false,
      message: "No token provided, authorization denied",
    });
  }

  try {
    let decoded = await new Promise((resolve, reject) => {
      jwt.verify(
        token,
        getKey,
        {
          algorithms: ["RS256"], // Cognito uses RS256
          audience: clientId, // Optional: Verify the token was issued for your app
          issuer: `https://cognito-idp.${region}.amazonaws.com/${userPoolId}`, // Verify the issuer
        },
        (err, decoded) => {
          if (err) {
            return reject(err);
          }
          resolve(decoded);
        }
      );
    });

    // Attach user info to request
    if (decoded) {
      req.email = decoded.email;
      req.userId = decoded.sub;
      req.organization_id = Number(decoded["custom:organization_id"]);
      req.role_id = Number(decoded["custom:role_id"]);
      req.location_ids = JSON.parse(decoded["custom:locations"]).map(Number);
      return next();
    }

    res.status(401).json({
      success: false,
      message: "Token is not valid",
    });
  } catch (err) {
    console.error("Token verification error:", err);

    if (err.name === "TokenExpiredError") {
      return res.status(401).json({
        name: "TokenExpiredError",
        success: false,
        message: "Token has expired. Please refresh and try again.",
      });
    }

    return res.status(401).json({
      success: false,
      message: "Token verification failed",
      error: err.message || "Unknown error",
    });
  }
};

module.exports = {
  checkToken: verifyToken,
  verifyToken,
};
