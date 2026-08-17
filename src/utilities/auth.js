const allowedEmails = [
  "martin.clowry@halcyongroup.ie",
  "john.coleman@halcyongroup.ie",
  "conordisigns@gmail.com",
];

const validateEmail = async (req, res, next) => {
  const userId = req.userId;
  const user = await userServices.getUser(userId);
  const userEmail = user.email;

  if (!userEmail) {
    return res
      .status(401)
      .json({ message: "Unauthorized - No user email found" });
  }

  if (!allowedEmails.includes(userEmail)) {
    return res
      .status(403)
      .json({ message: "Forbidden - Email not authorized" });
  }

  next();
};

module.exports = {
  validateEmail,
  allowedEmails,
};
