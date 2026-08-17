var express = require("express");
const quiz = require("../controllers/quizController");
const { checkToken } = require("../utilities/authToken");
var router = express.Router();

// router.post("/create", checkToken, quiz.CreateQuiz);
// router.get("/getById", checkToken, quiz.GetQuizById);
router.get("/getByUserId", checkToken, quiz.GetQuizByUserId);
// router.post("/getAll", checkToken, quiz.GetAllQuiz);
// router.patch("/update", checkToken, quiz.UpdateQuiz);
router.post("/submit-answers/:quizId", checkToken, quiz.SubmitAnswers);

module.exports = router;

