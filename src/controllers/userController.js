const messageUtil = require("../utilities/message");
const UserServices = require("../services/userService");
const InvitationServices = require("../services/invitesService");
require("dotenv").config();
const {
  successResponse,
  existAlreadyResponse,
  notFoundResponse,
  authorizationErrorResponse,
  serverErrorResponse,
  badRequestErrorResponse,
} = require("../utilities/response");
const {
  AuthenticationDetails,
  CognitoUserPool,
  CognitoUserAttribute,
  CognitoUser,
} = require("amazon-cognito-identity-js");
const { config, cognitoIdp } = require("../utilities/aws");
const AWS = require("aws-sdk");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");

AWS.config.update({ region: "eu-west-1" });

const userPool = new CognitoUserPool({
  UserPoolId: config.UserPoolId,
  ClientId: config.ClientId,
});

class Users {
  // Helper functions
  validateSignupInput = (email, password, code) => {
    const errors = [];
    if (!email) errors.push("Email");
    if (!password) errors.push("Password");
    if (!code) errors.push("Invitation Code");
    return errors;
  };

  checkExistingCognitoUser = async (email) => {
    const params = { UserPoolId: config.UserPoolId, Username: email };

    const cognitoUser = await cognitoIdp
      .adminGetUser(params)
      .promise()
      .catch((err) => {
        if (err.code === "UserNotFoundException") return null;
        throw err;
      });

    if (!cognitoUser) return null;

    const emailVerifiedAttribute = cognitoUser.UserAttributes.find(
      (attr) => attr.Name === "email_verified"
    );

    return emailVerifiedAttribute;
  };

  verifyInvitation = async (code, email) => {
    const invite = await InvitationServices.getInvites({ invite_code: code });

    if (!invite) {
      throw new Error(messageUtil.AuthorizationError);
    }
    if (invite.email !== email) {
      throw new Error(messageUtil.Incorrect_Email);
    }

    return invite;
  };

  createCognitoUser = async (email, password, attributes) => {
    return new Promise((resolve, reject) => {
      userPool.signUp(email, password, attributes, null, (err, result) => {
        if (err) reject(err);
        resolve(result);
      });
    });
  };

  confirmAndVerifyUser = async (email) => {
    await cognitoIdp
      .adminConfirmSignUp({
        UserPoolId: config.UserPoolId,
        Username: email,
      })
      .promise();

    await cognitoIdp
      .adminUpdateUserAttributes({
        UserPoolId: config.UserPoolId,
        Username: email,
        UserAttributes: [{ Name: "email_verified", Value: "true" }],
      })
      .promise();
  };

  generateUserTokens = async (email, password) => {
    const authDetails = new AuthenticationDetails({
      Username: email,
      Password: password,
    });

    const cognitoUser = new CognitoUser({
      Username: email,
      Pool: userPool,
    });

    return new Promise((resolve, reject) => {
      cognitoUser.authenticateUser(authDetails, {
        onSuccess: (result) => {
          const tokens = {
            idToken: result.getIdToken().getJwtToken(),
            accessToken: result.getAccessToken().getJwtToken(),
            refreshToken: result.getRefreshToken().getToken(),
          };
          resolve(tokens);
        },
        onFailure: reject,
      });
    });
  };

  // Main signup function
  UserSignUp = async (req, res) => {
    try {
      const { email: inputEmail, password, code } = req.body;
      const email = inputEmail?.toLowerCase();

      // Validate input
      const errors = this.validateSignupInput(email, password, code);
      if (errors.length > 0) {
        return badRequestErrorResponse(
          res,
          messageUtil.Empty_Field + errors.join(", ")
        );
      }

      // Check if user already exists in Cognito
      const emailVerifiedAttribute = await this.checkExistingCognitoUser(email);
      if (emailVerifiedAttribute) {
        if (emailVerifiedAttribute.Value === "true") {
          return existAlreadyResponse(res, messageUtil.Email_Already_Exist);
        }
        return authorizationErrorResponse(res, messageUtil.AuthorizationError);
      }

      // Verify invitation
      const invite = await this.verifyInvitation(code, email);

      // Check if user exists in database
      const existingUser = await UserServices.getUser({ email });
      if (existingUser) {
        return existAlreadyResponse(res, messageUtil.Email_Already_Exist);
      }

      // Create Cognito attributes
      const attributes = [
        { Name: "email", Value: email },
        { Name: "custom:role_id", Value: String(invite.role_id) },
        {
          Name: "custom:organization_id",
          Value: String(invite.organization_id),
        },
        {
          Name: "custom:locations",
          Value: JSON.stringify(
            Array.isArray(invite.location_ids) ? invite.location_ids : []
          ),
        },
      ].map((attr) => new CognitoUserAttribute(attr));

      // Create user in Cognito
      const signupResult = await this.createCognitoUser(
        email,
        password,
        attributes
      );

      // Create user in database
      await UserServices.createUser({
        id: signupResult.userSub,
        ...req.body,
        email: email,
        organization_id: invite.organization_id,
        role_id: invite.role_id,
        location_ids: invite.location_ids,
        active: true,
      });
      const user = await UserServices.getUser({ email });

      // Confirm and verify user
      await this.confirmAndVerifyUser(email);

      // Generate tokens
      const tokens = await this.generateUserTokens(email, password);

      // Delete invitation
      await InvitationServices.deleteByInviteId({ invite_id: invite.id }).catch(
        (err) => console.error("Error deleting invitation:", err)
      );

      // Add superadmin flag if applicable
      if (user.organization_id === 1 && user.role_id === 3) {
        user.canSeeEverything = true;
      }

      return successResponse(res, messageUtil.Signup, user, tokens);
    } catch (error) {
      if (error.code === "UsernameExistsException") {
        return existAlreadyResponse(res, messageUtil.Email_Already_Exist);
      }
      if (error.code === "InvalidPasswordException") {
        return badRequestErrorResponse(
          res,
          "Password does not meet requirements. " + error.message
        );
      }
      if (
        error.message === messageUtil.AuthorizationError ||
        error.message === messageUtil.Incorrect_Email
      ) {
        return badRequestErrorResponse(res, error.message);
      }

      console.error("User signup error:", error);
      return serverErrorResponse(res, error);
    }
  };

  AWSConfirm = async (req, res) => {
    const { email, verification } = req.body;

    let error = [];
    if (!email) {
      error.push("Email");
    }
    if (!verification) {
      error.push("Verification Code");
    }

    if (error.length > 0) {
      error = error.join(", ");
      return res.status(400).json({
        success: false,
        message: `Please Enter ${error}`,
      });
    }

    try {
      let userdata = await UserServices.getUser({ email: email });
      if (!userdata) {
        return notFoundResponse(res, messageUtil.Not_Found);
      }

      const user = new CognitoUser({
        Username: email,
        Pool: userPool,
      });

      try {
        const result = await new Promise((resolve, reject) => {
          user.confirmRegistration(verification, true, async (err, result) => {
            if (err) {
              console.error("Error confirming registration:", err);
              return reject(err);
            }

            try {
              // Update user status to active
              userdata = await UserServices.updateUserById(
                { id: userdata.id },
                { active: true }
              );

              // Get updated user data
              userdata = await UserServices.getUser({ email: email });
              resolve(userdata);
            } catch (updateError) {
              console.error("Error updating user data:", updateError);
              reject(updateError);
            }
          });
        });

        return successResponse(res, messageUtil.OK, result);
      } catch (confirmError) {
        console.error("Confirmation error:", confirmError);

        if (confirmError.code === "ExpiredCodeException") {
          return res.status(400).json({
            success: false,
            message:
              "Verification code has expired. Please request a new code.",
          });
        }

        if (confirmError.code === "CodeMismatchException") {
          return res.status(400).json({
            success: false,
            message: "Invalid verification code. Please try again.",
          });
        }

        return serverErrorResponse(res, confirmError);
      }
    } catch (error) {
      console.error("AWS Confirm error:", error);
      return serverErrorResponse(res, error);
    }
  };

  UserLogin = async (req, res) => {
    const { email, password } = req.body;
    let errors = [];

    try {
      if (!email) {
        errors.push("Email");
      }

      if (!password) {
        errors.push("Password");
      }

      if (errors.length > 0) {
        errors = errors.join(", ");
        return badRequestErrorResponse(res, messageUtil.Empty_Field + errors);
      }

      let user;
      user = await UserServices.getUser({ email });

      if (!user) {
        return notFoundResponse(
          res,
          messageUtil.Incorrect_Username_or_Password
        );
      }

      if (user.active === false) {
        return authorizationErrorResponse(res, messageUtil.InactiveUser);
      }

      const cognitoUser = new CognitoUser({
        Username: email,
        Pool: userPool,
      });

      const authenticationDetails = new AuthenticationDetails({
        Username: email,
        Password: password,
      });

      console.log("registering user");

      try {
        const result = await new Promise((resolve, reject) => {
          cognitoUser.authenticateUser(authenticationDetails, {
            onSuccess: async (result) => {
              try {
                await UserServices.updateUserById(
                  { id: user?.id },
                  {
                    last_login_at: user?.current_login_at,
                    current_login_at: new Date(),
                    loginCount: user?.loginCount + 1,
                  }
                );
                resolve(result);
              } catch (updateError) {
                console.error("Error updating user login data:", updateError);
                // Continue with login even if update fails
                resolve(result);
              }
            },

            onFailure: (err) => {
              console.error("Error authenticating:", err);
              reject(err);
            },
          });
        });

        const tokens = {
          idToken: result.getIdToken().getJwtToken(),
          accessToken: result.getAccessToken().getJwtToken(),
          refreshToken: result.getRefreshToken().getToken(),
        };

        if (user.organization_id === 1 && user.role_id === 3) {
          user.canSeeEverything = true;
        }

        return successResponse(res, messageUtil.Login, user, tokens);
      } catch (authError) {
        console.error("Authentication error:", authError);

        if (authError.code === "NotAuthorizedException") {
          return notFoundResponse(
            res,
            messageUtil.Incorrect_Username_or_Password
          );
        }

        return serverErrorResponse(res, authError);
      }
    } catch (err) {
      console.error("Login error:", err);
      return serverErrorResponse(res, err);
    }
  };

  GetAllUsers = async (req, res) => {
    let { role_id, organization_id } = req;

    let params = {};
    // super admin
    if (role_id === 3) {
      params = { organization_id };
    } else {
      return notFoundResponse(res, messageUtil.AuthorizationError);
    }

    let user;
    try {
      user = await UserServices.getAllUsers({ ...req.body, ...params });
      if (!user) {
        return notFoundResponse(res, messageUtil.Not_Found);
      } else {
        return successResponse(res, messageUtil.OK, user);
      }
    } catch (err) {
      return serverErrorResponse(res, err);
    }
  };

  GetUserToken = async (req, res) => {
    let { userId } = req;

    if (!userId) {
      return notFoundResponse(res, messageUtil.AuthorizationError);
    }
    let user;

    try {
      user = await UserServices.getUser({ id: userId });
      if (!user) {
        return notFoundResponse(res, messageUtil.Not_Found);
      } else {
        if (user.organization_id === 1 && user.role_id === 3) {
          user.canSeeEverything = true;
        }

        return successResponse(res, messageUtil.OK, user);
      }
    } catch (err) {
      return serverErrorResponse(res, err);
    }
  };

  GetEcwidSSOProfile = async (req, res) => {
    let { userId } = req;

    if (!userId) {
      return notFoundResponse(res, messageUtil.AuthorizationError);
    }

    const user = await UserServices.getUser({ id: userId });

    if (!user) {
      return notFoundResponse(res, messageUtil.Not_Found);
    }
    const userEmail = user.email; // Get user email address

    try {
      const clientId = process.env.ECWID_CLIENT_ID; // your app client_id
      const clientSecret = process.env.ECWID_CLIENT_SECRET; // your app client_secret
      // Assume `user` is the currently authenticated user in your system
      const userProfile = {
        appClientId: clientId,
        userId: String(userId), // your user's unique ID
        profile: {
          email: userEmail,
          billingPerson: { name: user.first_name + " " + user.last_name },
        },
      };

      const messageJson = JSON.stringify(userProfile);
      const messageBase64 = Buffer.from(messageJson).toString("base64");
      const timestamp = Math.floor(Date.now() / 1000); // current Unix time in seconds

      // Create HMAC SHA1 signature of "message timestamp"
      const signature = crypto
        .createHmac("sha1", clientSecret)
        .update(`${messageBase64} ${timestamp}`)
        .digest("hex");

      const ssoPayload = `${messageBase64} ${signature} ${timestamp}`;

      return successResponse(res, messageUtil.OK, { ssoPayload });
    } catch (err) {
      console.log(err);
      // return serverErrorResponse(res, err);
    }
  };

  GetUserById = async (req, res) => {
    let { userId, role_id } = req;

    // super-admin or admin
    if ((role_id === 1 || role_id === 3) && req?.params?.userId) {
      userId = req.params.userId;
    } else if (req?.params?.userId) {
      return notFoundResponse(res, messageUtil.AuthorizationError);
    }

    if (!userId) {
      return notFoundResponse(res, messageUtil.AuthorizationError);
    }
    let user;

    try {
      user = await UserServices.getUser({ _id: userId });
      if (!user) {
        return notFoundResponse(res, messageUtil.Not_Found);
      } else {
        // const token = jwtHelper.issue({ id: user._id });
        return successResponse(res, messageUtil.OK, user);
      }
    } catch (err) {
      return serverErrorResponse(res, err);
    }
  };

  RefreshToken = async (req, res) => {
    const { refreshToken: refreshTokenString } = req.body;

    try {
      // Check if token exists
      if (!refreshTokenString) {
        return res.status(400).json({
          success: false,
          message: "Refresh token is required",
        });
      }

      const params = {
        ClientId: config.ClientId,
        AuthFlow: "REFRESH_TOKEN_AUTH",
        AuthParameters: { REFRESH_TOKEN: refreshTokenString },
      };
      const resp = await cognitoIdp.initiateAuth(params).promise();
      const tokens = {
        idToken: resp.AuthenticationResult.IdToken,
        accessToken: resp.AuthenticationResult.AccessToken,
        refreshToken:
          resp.AuthenticationResult.RefreshToken || refreshTokenString,
      };

      return res.status(200).json({
        success: true,
        message: "Tokens refreshed successfully",
        tokens,
      });
    } catch (error) {
      console.error("Error refreshing tokens:", error);

      // Handle specific error types
      if (error.code === "NotAuthorizedException") {
        return res.status(401).json({
          success: false,
          code: "NotAuthorizedException",
          message: "Refresh token has expired. Please log in again.",
        });
      }

      return res.status(500).json({
        success: false,
        message: "Failed to refresh tokens",
        error: error.message || "Unknown error",
      });
    }
  };

  UpdateUser = async (req, res) => {
    const { userId } = req;

    const { first_name, last_name } = req.body;

    if (!userId) {
      return notFoundResponse(res, messageUtil.AuthorizationError);
    }

    let user;
    try {
      user = await UserServices.updateUserById(
        { id: userId },
        { first_name, last_name }
      );

      if (!user) {
        return notFoundResponse(res, messageUtil.Not_Found);
      } else {
        user = await UserServices.getUser({ id: userId });
        if (user.organization_id === 1 && user.role_id === 3) {
          user.canSeeEverything = true;
        }

        return successResponse(res, messageUtil.Update_Success, user);
      }
    } catch (err) {
      return serverErrorResponse(res, err);
    }
  };

  // create api to resend code from AWS Userpool

  ResendCode = async (req, res) => {
    const { email } = req.body;

    let error = [];
    if (!email) {
      error.push("Email");
    }

    if (error.length > 0) {
      error.join(", ");
      return res.send({
        message: `Please Enter ${error}`,
        status: "400",
      });
    }
    try {
      let user = await UserServices.getUser({ email: email });
      if (!user) {
        return notFoundResponse(res, messageUtil.Not_Found);
      }

      const cognitoUser = new CognitoUser({
        Username: email,
        Pool: userPool,
      });

      cognitoUser.resendConfirmationCode((err, result) => {
        if (err) {
          return serverErrorResponse(res, err);
        }
        return successResponse(res, messageUtil.OK, result);
      });
    } catch (error) {
      return serverErrorResponse(res, error);
    }
  };

  ForgotPassword = async (req, res) => {
    const { email } = req.body;
    let error = [];

    if (!email) {
      error.push("Email");
    }

    if (error.length > 0) {
      error.join(", ");
      return res.send({
        message: `Please Enter ${error}`,
        status: "400",
      });
    }
    try {
      let user = await UserServices.getUser({ email: email });

      if (!user) {
        return notFoundResponse(res, messageUtil.Not_Found);
      }

      const cognitoUser = new CognitoUser({
        Username: email,
        Pool: userPool,
      });

      cognitoUser.forgotPassword({
        onSuccess: (result) => {
          return successResponse(res, messageUtil.OK, result);
        },
        onFailure: (err) => {
          return serverErrorResponse(res, err);
        },
      });
    } catch (error) {
      return serverErrorResponse(res, error);
    }
  };

  ConfirmNewPassword = async (req, res) => {
    const { email: inputEmail, verification, password } = req.body;
    let email = "";
    try {
      let error = [];
      if (!inputEmail) {
        error.push("Email");
      }

      email = inputEmail?.toLowerCase();

      if (!verification) {
        error.push("Verification Code");
      }
      if (!password) {
        error.push("Password");
      }

      if (error.length > 0) {
        error.join(", ");
        return res.send({
          message: `Please Enter ${error}`,
          status: "400",
        });
      }

      let user = await UserServices.getUser({ email: email });
      if (!user) {
        return notFoundResponse(res, messageUtil.Not_Found);
      }

      const cognitoUser = new CognitoUser({
        Username: email,
        Pool: userPool,
      });

      cognitoUser.confirmPassword(verification, password, {
        onSuccess: (result) => {
          return successResponse(res, messageUtil.OK, result);
        },
        onFailure: (err) => {
          return serverErrorResponse(res, err);
        },
      });
    } catch (error) {
      return serverErrorResponse(res, error);
    }
  };

  DeleteUser = async (req, res) => {
    const { id } = req.params;
    const { role_id, userId } = req;
    let user;

    if (role_id === 2 || !userId) {
      return authorizationErrorResponse(res, messageUtil.unAuthorized);
    }

    try {
      user = await UserServices.updateUserById(
        { id: id },
        { active: false, isDeleted: true }
      );

      if (!user) {
        return notFoundResponse(res, messageUtil.Not_Found);
      }
      return successResponse(res, messageUtil.Record_Delete, user);
    } catch (err) {
      return serverErrorResponse(res, err);
    }
  };

  DeleteUserForLocation = async (req, res) => {
    const { userId, locationId } = req.params;
    const { role_id, userId: user_id, organization_id } = req;
    let user;

    if (role_id === 2 || !userId || !locationId) {
      return authorizationErrorResponse(res, messageUtil.unAuthorized);
    }

    try {
      user = await UserServices.deleteUserForLocationById({
        userId,
        locationId,
      });

      if (!user) {
        return notFoundResponse(res, messageUtil.Not_Found);
      }
      return successResponse(res, messageUtil.Record_Delete, user);
    } catch (err) {
      return serverErrorResponse(res, err);
    }
  };

  PermanentlyDeleteAccount = async (req, res) => {
    const { userId, email } = req;

    if (!userId) {
      return authorizationErrorResponse(res, messageUtil.unAuthorized);
    }

    try {
      let output = await UserServices.deleteUserById(userId, email);

      if (output.status !== "success") {
        return notFoundResponse(res, messageUtil.ErrorDeletingUser);
      }

      return successResponse(res, messageUtil.Record_Delete);
    } catch (err) {
      return serverErrorResponse(res, err);
    }
  };

  addFCMToken = async (req, res) => {
    const { userId } = req;
    const { fcmToken } = req.body;

    if (!userId) {
      return authorizationErrorResponse(res, messageUtil.unAuthorized);
    }

    try {
      await UserServices.updateUserById(
        { id: userId },
        {
          fcmtoken: fcmToken,
        }
      );

      return successResponse(res, messageUtil.OK);
    } catch (err) {
      return serverErrorResponse(res, err);
    }
  };

  Test = async (req, res) => {
    try {
      const user = await UserServices.getUser({
        id: "c60ef14f-19e1-491f-b91b-0512d420dd75",
      });

      console.log({ user });

      if (!user) {
        return notFoundResponse(res, messageUtil.Not_Found);
      } else {
        // const token = jwtHelper.issue({ id: user._id });
        return successResponse(res, messageUtil.OK, user);
      }
    } catch (err) {
      return serverErrorResponse(res, err);
    }
  };

  GetUserByEmail = async (req, res) => {
    try {
      const { userId, role_id, organization_id, location_ids } = req;
      const { email } = req.params;

      // Check if user is authenticated
      if (!userId) {
        return notFoundResponse(res, messageUtil.AuthorizationError);
      }

      // Validate email parameter
      if (!email) {
        return badRequestErrorResponse(res, messageUtil.Empty_Field + " Email");
      }

      // Call the service with the necessary parameters for access control
      const user = await UserServices.getUserByEmail({
        email,
        role_id,
        organization_id,
        location_ids,
      });

      if (!user || user.length === 0) {
        return notFoundResponse(res, messageUtil.Not_Found);
      }

      return successResponse(res, messageUtil.OK, user);
    } catch (err) {
      return serverErrorResponse(res, err);
    }
  };

  UpdateUserById = async (req, res) => {
    try {
      const {
        userId: currentUserId,
        role_id: currentUserRole,
        organization_id: currentUserOrgId,
        location_ids: adminLocationIds,
      } = req;
      const { id: targetUserId } = req.body;
      const updateData = req.body;

      // Check if user is authenticated
      if (!currentUserId) {
        return notFoundResponse(res, messageUtil.AuthorizationError);
      }

      // Validate required fields
      if (!targetUserId) {
        return badRequestErrorResponse(
          res,
          messageUtil.Empty_Field + " User ID"
        );
      }

      // Get the target user to check permissions
      const targetUser = await UserServices.getUser({ id: targetUserId });

      if (!targetUser) {
        return notFoundResponse(res, messageUtil.Not_Found);
      }

      // Check permissions based on role
      let hasPermission = false;

      // Super Admin from organization 1 can update any user
      if (currentUserRole === 3 && currentUserOrgId === 1) {
        hasPermission = true;
      }
      // Super Admin from other organizations can only update users in their organization
      else if (
        currentUserRole === 3 &&
        targetUser.organization_id === currentUserOrgId
      ) {
        hasPermission = true;
      }
      // Admin can only update users in their locations
      else if (currentUserRole === 1) {
        // Check if the target user is in any of the admin's locations
        const targetUserLocations = targetUser.location_ids.filter(
          (id) => id !== null
        );
        const hasLocationAccess = targetUserLocations.some((locId) =>
          adminLocationIds.includes(locId)
        );

        // Admin can only update users in their organization and locations
        if (
          targetUser.organization_id === currentUserOrgId &&
          hasLocationAccess
        ) {
          hasPermission = true;
        }
      }

      if (!hasPermission) {
        return notFoundResponse(res, messageUtil.AuthorizationError);
      }

      // Prepare update data
      const dataToUpdate = {
        first_name: updateData.first_name,
        last_name: updateData.last_name,
        email: updateData.email,
        role_id: updateData.role_id,
        organization_id: updateData.organization_id,
        active: updateData.isactive,
      };

      // Update user
      const updated = await UserServices.updateUserById(
        { id: targetUserId },
        dataToUpdate
      );

      if (updateData.location_ids && Array.isArray(updateData.location_ids)) {
        const currentUserLocations = targetUser.location_ids.filter(
          (id) => id !== null
        );

        // Check if the location_ids have changed
        const hasLocationsChanged =
          currentUserLocations.length !== updateData.location_ids.length ||
          !updateData.location_ids.every((id) =>
            currentUserLocations.includes(id)
          );

        if (hasLocationsChanged) {
          // First, remove all existing user locations
          await UserServices.deleteUserForLocationById({
            userId: targetUserId,
          });

          // Then add the new locations
          const locationPromises = updateData.location_ids.map((locationId) =>
            UserServices.createUserLocation({
              user_id: targetUserId,
              location_id: locationId,
            })
          );

          await Promise.all(locationPromises);
        }
      }

      // Update Cognito user attributes if organization or location has changed
      if (
        updateData.organization_id !== targetUser.organization_id ||
        !arraysHaveSameElements(
          updateData.location_ids,
          targetUser.location_ids
        ) ||
        updateData.role_id !== targetUser.role_id
      ) {
        console.log("Updating Cognito user attributes");
        console.log({ updateData });
        const cognitoAttributes = {
          "custom:organization_id": updateData.organization_id,
          "custom:locations": JSON.stringify(
            Array.isArray(updateData.location_ids)
              ? updateData.location_ids.map(Number)
              : []
          ),
          "custom:role_id": updateData.role_id,
        };

        await updateCognitoUserAttributes(targetUserId, cognitoAttributes);
      }

      if (updateData.email && updateData.email !== targetUser.email) {
        // Update the user's email in Cognito
        await updateUserEmail(
          config.UserPoolId,
          targetUser.email,
          updateData.email
        );
      }

      return successResponse(res, messageUtil.OK, {
        message: "User updated successfully",
        updated: updated > 0,
      });
    } catch (err) {
      return serverErrorResponse(res, err);
    }
  };

  UpdateActiveStatus = async (req, res) => {
    try {
      const {
        userId: currentUserId,
        role_id: currentUserRole,
        organization_id: currentUserOrgId,
        location_ids: adminLocationIds,
      } = req;
      const { id: targetUserId } = req.body;

      // Check if user is authenticated
      if (!currentUserId) {
        return notFoundResponse(res, messageUtil.AuthorizationError);
      }

      // Validate required fields
      if (!targetUserId) {
        return badRequestErrorResponse(
          res,
          messageUtil.Empty_Field + " User ID"
        );
      }

      // Get the target user to check permissions
      const targetUser = await UserServices.getUser({ id: targetUserId });

      if (!targetUser) {
        return notFoundResponse(res, messageUtil.Not_Found);
      }

      // Check permissions based on role
      let hasPermission = false;

      // Super Admin from organization 1 can update any user
      if (currentUserRole === 3 && currentUserOrgId === 1) {
        hasPermission = true;
      }
      // Super Admin from other organizations can only update users in their organization
      else if (
        currentUserRole === 3 &&
        targetUser.organization_id === currentUserOrgId
      ) {
        hasPermission = true;
      }
      // Admin can only update users in their locations
      else if (currentUserRole === 1) {
        // Check if the target user is in any of the admin's locations
        const targetUserLocations = targetUser.location_ids.filter(
          (id) => id !== null
        );
        const hasLocationAccess = targetUserLocations.some((locId) =>
          adminLocationIds.includes(locId)
        );

        // Admin can only update users in their organization and locations
        if (
          targetUser.organization_id === currentUserOrgId &&
          hasLocationAccess
        ) {
          hasPermission = true;
        }
      }

      if (!hasPermission) {
        return notFoundResponse(res, messageUtil.AuthorizationError);
      }

      // Update user active status in the database
      const updated = await UserServices.updateUserById(
        { id: targetUserId },
        { active: true }
      );

      // Activate user in AWS Cognito and confirm email
      try {
        // First, try to confirm the user's signup
        await cognitoIdp
          .adminConfirmSignUp({
            UserPoolId: config.UserPoolId,
            Username: targetUser.email,
          })
          .promise();
      } catch (cognitoError) {
        // If the user is already confirmed, this will throw an error, which we can ignore
        console.log(
          "Cognito confirmation error (may be already confirmed):",
          cognitoError.message
        );
      }

      // Update user attributes to ensure email is marked as verified
      try {
        await cognitoIdp
          .adminUpdateUserAttributes({
            UserPoolId: config.UserPoolId,
            Username: targetUser.email,
            UserAttributes: [{ Name: "email_verified", Value: "true" }],
          })
          .promise();
      } catch (attrError) {
        console.log("Error updating user attributes:", attrError.message);
        // Continue execution even if this fails
      }

      return successResponse(res, messageUtil.OK, {
        message: "User activated successfully",
        updated: updated > 0,
      });
    } catch (err) {
      return serverErrorResponse(res, err);
    }
  };
}

async function updateUserEmail(userPoolId, username, newEmail) {
  try {
    // Update the email address and mark it as verified
    const params = {
      UserPoolId: userPoolId,
      Username: username,
      UserAttributes: [
        { Name: "email", Value: newEmail },
        { Name: "email_verified", Value: "true" }, // Auto-confirm the email
      ],
    };

    try {
      await cognitoIdp.adminConfirmSignUp({
        UserPoolId: userPoolId,
        Username: username,
      });
    } catch (e) {}

    const response = await cognitoIdp
      .adminUpdateUserAttributes(params)
      .promise();

    return response;
  } catch (error) {
    console.error("Error updating email:", error);
    throw error;
  }
}

async function updateCognitoUserAttributes(userId, attributes) {
  try {
    const params = {
      UserPoolId: config.UserPoolId,
      Username: userId,
      UserAttributes: Object.entries(attributes).map(([Name, Value]) => ({
        Name,
        Value,
      })),
    };

    const response = await cognitoIdp
      .adminUpdateUserAttributes(params)
      .promise();
    return response;
  } catch (error) {
    console.error("Error updating Cognito user attributes:", error);
    throw error;
  }
}

function arraysHaveSameElements(arr1, arr2) {
  if (!Array.isArray(arr1) || !Array.isArray(arr2)) return false;
  if (arr1.length !== arr2.length) return false;

  const sortedArr1 = [...arr1].sort();
  const sortedArr2 = [...arr2].sort();

  return sortedArr1.every((element, index) => element === sortedArr2[index]);
}

module.exports = new Users();
