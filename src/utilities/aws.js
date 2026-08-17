require("dotenv").config();
const AWS = require("aws-sdk");
AWS.config.update({ region: process.env.COGNITO_REGION });

const config = {
  UserPoolId: process.env.COGNITO_USER_POOL_ID,
  ClientId: process.env.COGNITO_CLIENT_ID,
};

const cognitoIdp = new AWS.CognitoIdentityServiceProvider({
  region: process.env.COGNITO_REGION,
  accessKeyId: process.env.accessKeyID,
  secretAccessKey: process.env.secretAccessKey,
});

module.exports = { config, cognitoIdp };
