var express = require("express");
const user = require("../controllers/userController");
const { checkToken } = require("../utilities/authToken");
const { singleFileUpload } = require("../utilities/upload");
var router = express.Router();

router.post("/login", user.UserLogin);
router.get("/test", user.Test);
router.post("/refresh", user.RefreshToken);
router.post("/verified", user.AWSConfirm);
router.post("/signUp", user.UserSignUp);
router.post("/resendCode", user.ResendCode);
router.post("/addFCMToken", checkToken, user.addFCMToken);
router.post("/forgotPassword", user.ForgotPassword);
router.post("/resetPassword", user.ConfirmNewPassword);
router.get("/allUsers", checkToken, user.GetAllUsers);
router.post("/addFCMToken", checkToken, user.addFCMToken);
router.get("/getOne/:userId", checkToken, user.GetUserById);
router.get("/getUserByEmail/:email", checkToken, user.GetUserByEmail);
router.get("/getCurrentUser", checkToken, user.GetUserToken);
router.get("/ecwidSSOProfile", checkToken, user.GetEcwidSSOProfile);
router.get(
  "/deleteMyAccountPermanently",
  checkToken,
  user.PermanentlyDeleteAccount
);

router.patch("/updateUser", checkToken, user.UpdateUser);
router.put("/updateUserById", checkToken, user.UpdateUserById);
router.patch("/updateUserWithAccessControl", checkToken, user.UpdateUserById);
router.put("/updateActiveStatus", checkToken, user.UpdateActiveStatus);
// router.put("/updatePassword/:customerId", checkToken, user.UpdateUserPassword);
router.delete("/deleteUser/:id", checkToken, user.DeleteUser);
router.delete(
  "/deleteUserInLocation/:userId/:locationId",
  checkToken,
  user.DeleteUserForLocation
);
module.exports = router;
