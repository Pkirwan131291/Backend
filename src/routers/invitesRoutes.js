var express = require("express");
const invites = require("../controllers/invitesController");
const { checkToken } = require("../utilities/authToken");
var router = express.Router();

router.post("/create", checkToken, invites.CreateInvites);
router.post("/sendReminder", checkToken, invites.SendReminder);
router.post("/invitesByLocation/", checkToken, invites.GetInvitesByLocationIds);
router.delete(
  "/deleteByInviteId/:invite_id",
  checkToken,
  invites.DeleteByInviteId
);
router.get(
  "/getAllWithAccessControl",
  checkToken,
  invites.GetAllInvitesWithAccessControl
);
// router.get("/getById/:invitesId", checkToken, invites.GetInvitesById);
// router.post("/getAll", checkToken, invites.GetAllInvites);
// router.patch("/update/:invitesId", checkToken, invites.UpdateInvites);

module.exports = router;
