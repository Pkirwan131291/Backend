require("dotenv").config();
const AWS = require("aws-sdk");
AWS.config.update({ region: process.env.COGNITO_REGION });

// const bodyParser = require("body-parser");

const awsConfig = {
  accessKeyId: process.env.accessKeyID,
  secretAccessKey: process.env.secretAccessKey,
  region: process.env.COGNITO_REGION, // Change the region as needed
};

// Set up AWS credentials
AWS.config.update(awsConfig); // Change the region as needed

// Create an instance of the SES service
const ses = new AWS.SES();

function emailSenderSES(to, from, subject, html) {
  const params = {
    Source: `"Halcyon Eco" <noreply@halcyon-eco.com>`,
    Destination: {
      ToAddresses: [to],
    },
    Message: {
      Subject: {
        Data: subject,
      },
      Body: {
        Html: {
          Data: html,
        },
      },
    },
  };

  // Send the email
  return new Promise((resolve, reject) => {
    ses.sendEmail(params, (err, data) => {
      if (err) {
        console.log("Error sending email:", err);
        reject(err);
      } else {
        console.log("Email sent successfully:", data);
        resolve(data);
      }
    });
  });
}

module.exports = { emailSenderSES };
