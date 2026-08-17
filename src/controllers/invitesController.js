const InvitesServices = require("../services/invitesService");
const UserServices = require("../services/userService");
const messageUtil = require("../utilities/message");
const mailer = require("../utilities/emailSender");
const {
  successResponse,
  notFoundResponse,
  serverErrorResponse,
  badRequestErrorResponse,
} = require("../utilities/response");
const { emailSenderSES } = require("../utilities/emailSenderSES");
const InviteUsersLocations = require("../models/inviteUsersLocations");
const { allAccessOrganizations } = require("../config/config");
const crypto = require("crypto");

class Invites {
  CreateInvites = async (req, res) => {
    let errors = [];
    let organization = -1;

    try {
      const {
        userId,
        role_id: current_role,
        organization_id: current_organization_id,
      } = req;

      // Validate the token and user role
      organization = current_organization_id;
      if (!userId) {
        return notFoundResponse(res, messageUtil.AuthorizationError);
      }
      if (current_role !== 1 && current_role !== 3) {
        return notFoundResponse(res, messageUtil.AuthorizationError);
      }

      let { role_id, email, organization_id, location_ids } = req.body;

      // Validate required fields
      if (!role_id) errors.push("Role");
      if (!email || !Array.isArray(email)) errors.push("Email");
      if (
        organization_id !== current_organization_id &&
        !allAccessOrganizations.includes(current_organization_id)
      ) {
        errors.push("Organization Id");
      }
      if (
        current_role === 3 &&
        allAccessOrganizations.includes(current_organization_id)
      ) {
        organization = organization_id;
      }
      if (errors.length > 0) {
        return badRequestErrorResponse(
          res,
          messageUtil.Empty_Field + errors.join(", ")
        );
      }

      // Handle multiple emails
      let invites = [];
      let failedEmails = [];
      let location_invites;
      for (let singleEmail of email) {
        singleEmail = singleEmail.trim(); // Remove any leading or trailing whitespace

        // Generate UUID using crypto instead of uuid package
        let code = crypto.randomUUID();

        // Check if the user already exists
        let existingUser = await UserServices.getUser({ email: singleEmail });
        if (existingUser) {
          failedEmails.push(singleEmail);
          continue; // Skip this email if the user already exists
        }

        // Create or update the invite
        let newInvite = await InvitesServices.updateOrCreateByEmail(
          { email: singleEmail },
          {
            email: singleEmail,
            role_id: role_id,
            organization_id: organization,
            invite_code: code,
          }
        );

        if (!newInvite) {
          failedEmails.push(singleEmail);
          continue;
        }

        invites.push(newInvite);

        // Handle location invites
        let invite_id = newInvite?.dataValues?.id;
        if (location_ids.length === 0) location_ids = [];

        await InviteUsersLocations.destroy({
          where: {
            invite_id: invite_id,
          },
        });

        location_invites = location_ids.map(async (location) => {
          try {
            await InviteUsersLocations.findOrCreate({
              where: {
                invite_id: invite_id,
                location_id: location,
              },
              defaults: {
                invite_id: invite_id,
                location_id: location,
              },
            });
          } catch (error) {
            console.error(
              `Error creating location invite for email: ${singleEmail}`
            );
          }
        });

        await Promise.all(location_invites);

        // Send the invitation email
        emailSenderSES(
          singleEmail,
          "",
          "Halcyon Eco - Invite",
          `<p>Hi there,</p>
        <p>You have been invited to join Halcyon Eco Training platform.</b><br/><br/>
        Please click the following link to register:<br/>
        https://wiz.halcyon-eco.com/register/${code}<br/><br/>

        Thanks,<br/>
        The Halcyon-Eco Team.</p>`
        );
      }

      if (invites.length === 0 && failedEmails.length > 0) {
        return badRequestErrorResponse(res, messageUtil.UserAlreadyExist);
      } else if (invites.length === 0) {
        return badRequestErrorResponse(res, messageUtil.RecordNotCreated);
      }

      // Response with details of successful and failed invites
      return successResponse(res, messageUtil.OK, {
        successInvites: invites.length,
        failedEmails,
      });
    } catch (err) {
      return serverErrorResponse(res, err);
    }
  };

  SendReminder = async (req, res) => {
    let errors = [];

    const { email, code } = req.body;

    if (!code) {
      errors.push("Code");
    }

    if (!email) {
      errors.push("Email");
    }

    if (errors.length > 0) {
      errors = errors.join(", ");
      return badRequestErrorResponse(
        res,
        messageUtil.Empty_Field + " " + errors
      );
    }

    try {
      let emailSent = await emailSenderSES(
        email,
        "",
        "Halcyon Eco - Invite",
        `<p>Hi there,</p><p>You have been invited to join Halcyon Eco Training platform.</b><br/><br/>
            Please click the following link to register:<br/>
            https://wiz.halcyon-eco.com/register/${code}<br/><br/>

            
            Thanks,<br/>
            The Halcyon-Eco Team.</p>
            `
      );

      if (emailSent) {
        return successResponse(res, messageUtil.OK, "Reminder sent!");
      } else {
        return serverErrorResponse(res, "Failed to send!");
      }
    } catch (err) {
      return serverErrorResponse(res, err);
    }
  };

  DeleteByInviteId = async (req, res) => {
    const { invite_id } = req.params;

    if (req.role_id === 2) {
      return notFoundResponse(res, messageUtil.AuthorizationError);
    }

    let invites;
    try {
      invites = await InvitesServices.deleteByInviteId({ invite_id });

      if (!invites) {
        return notFoundResponse(res, messageUtil.Not_Found);
      } else {
        return successResponse(res, messageUtil.OK, invites);
      }
    } catch (err) {
      return serverErrorResponse(res, err);
    }
  };

  GetAllInvites = async (req, res) => {
    let invites;

    if (!req.userId) {
      return notFoundResponse(res, messageUtil.AuthorizationError);
    }

    if (req.role_id === 2) {
      return notFoundResponse(res, messageUtil.AuthorizationError);
    }

    try {
      invites = await InvitesServices.getAllInvites({ ...req.body });

      if (!invites) {
        return notFoundResponse(res, messageUtil.Not_Found);
      } else {
        return successResponse(res, messageUtil.OK, invites);
      }
    } catch (err) {
      return serverErrorResponse(res, err);
    }
  };

  GetInvitesById = async (req, res) => {
    const { invitesId } = req.params;

    let invites;

    try {
      invites = await InvitesServices.getInvites({ id: invitesId });

      if (!invites) {
        return notFoundResponse(res, messageUtil.Not_Found);
      } else {
        return successResponse(res, messageUtil.OK, invites);
      }
    } catch (err) {
      return serverErrorResponse(res, err);
    }
  };

  GetInvitesByLocationIds = async (req, res) => {
    const { location_ids } = req.body;

    if (!req.userId) {
      return notFoundResponse(res, messageUtil.AuthorizationError);
    }

    if (req.role_id === 2) {
      return notFoundResponse(res, messageUtil.AuthorizationError);
    }

    let invites;

    try {
      invites = await InvitesServices.getInvitesByLocationId({ location_ids });

      if (!invites) {
        return notFoundResponse(res, messageUtil.Not_Found);
      } else {
        return successResponse(res, messageUtil.OK, invites);
      }
    } catch (err) {
      return serverErrorResponse(res, err);
    }
  };

  UpdateInvites = async (req, res) => {
    const { invitesId } = req.params;

    if (!req.userId) {
      return notFoundResponse(res, messageUtil.AuthorizationError);
    }

    if (req.role_id === 2) {
      return notFoundResponse(res, messageUtil.AuthorizationError);
    }

    let invites;

    try {
      invites = await InvitesServices.updateById(
        { id: invitesId },
        { ...req.body }
      );

      if (!invites) {
        return notFoundResponse(res, messageUtil.Not_Found);
      } else {
        return successResponse(res, messageUtil.Update_Success, invites);
      }
    } catch (err) {
      return serverErrorResponse(res, err);
    }
  };

  GetAllInvitesWithAccessControl = async (req, res) => {
    try {
      const { userId, role_id, organization_id, location_ids } = req;

      // Check if user is authenticated
      if (!userId) {
        return notFoundResponse(res, messageUtil.AuthorizationError);
      }

      // Call the service with the necessary parameters for access control
      const invites = await InvitesServices.getAllInvitesWithAccessControl({
        userId,
        role_id,
        organization_id,
        location_ids,
      });

      return successResponse(res, messageUtil.OK, invites);
    } catch (err) {
      return serverErrorResponse(res, err);
    }
  };
}

module.exports = new Invites();
