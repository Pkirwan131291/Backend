const UserServices = require("../services/userService");
const QuizServices = require("../services/quizService");
const CertificateServices = require("../services/certificateServices");
const messageUtil = require("../utilities/message");

const { questions } = require("../assets/data");
const {
  successResponse,
  existAlreadyResponse,
  notFoundResponse,
  authorizationErrorResponse,
  serverErrorResponse,
  badRequestErrorResponse,
  quizErrorResponse,
  quizFailedResponse,
} = require("../utilities/response");

class Quiz {
  CreateQuiz = async (req, res) => {
    let errors = [];
    try {
      const { course_id, organization_id, user_id } = req.body;

      if (!course_id) {
        errors.push("Course Id");
      }

      if (!organization_id) {
        errors.push("Organization Id");
      }

      if (!user_id) {
        errors.push("Employee Id");
      }

      if (errors.length > 0) {
        errors = errors.join(", ");
        return badRequestErrorResponse(res, messageUtil.Empty_Field + errors);
      }

      let quiz = await QuizServices.createQuiz({
        ...req.body,
      });

      if (!quiz) {
        return badRequestErrorResponse(res, messageUtil.RecordNotCreated);
      }

      return successResponse(res, messageUtil.OK, quiz);
    } catch (err) {
      return serverErrorResponse(res, err);
    }
  };

  GetAllQuiz = async (req, res) => {
    let quiz;
    try {
      quiz = await UserServices.getUser({ _id: req.userId });
      if (quiz.role === "employee") {
        return authorizationErrorResponse(res, messageUtil.AuthorizationError);
      }
      quiz = await QuizServices.getAll({ ...req.body });
      //console.log({ quiz, request: req.body });

      if (!quiz) {
        return notFoundResponse(res, messageUtil.Not_Found);
      } else {
        return successResponse(res, messageUtil.OK, quiz);
      }
    } catch (err) {
      return serverErrorResponse(res, err);
    }
  };

  GetQuizById = async (req, res) => {
    try {
      let quiz = await QuizServices.getQuiz({ ...req.query });

      if (!quiz) {
        return notFoundResponse(res, messageUtil.Not_Found);
      } else {
        return successResponse(res, messageUtil.OK, quiz);
      }
    } catch (err) {
      return serverErrorResponse(res, err);
    }
  };

  GetQuizByUserId = async (req, res) => {
    try {
      const { userId, organization_id } = req;

      //console.log({ userId });

      if (!userId) {
        return notFoundResponse(res, messageUtil.AuthorizationError);
      }

      let quiz = await QuizServices.getQuiz(
        { user_id: userId, organization_id },
        { ...req.body }
      );

      console.log({ quiz });

      if (!quiz) {
        return notFoundResponse(res, messageUtil.Not_Found);
      } else {
        return successResponse(res, messageUtil.OK, quiz);
      }
    } catch (err) {
      return serverErrorResponse(res, err);
    }
  };

  UpdateQuiz = async (req, res) => {
    try {
      const { quizId } = req.params;

      let quiz;

      quiz = await QuizServices.updateById({ _id: quizId }, { ...req.body });

      if (!quiz) {
        return notFoundResponse(res, messageUtil.Not_Found);
      } else {
        return successResponse(res, messageUtil.Update_Success, quiz);
      }
    } catch (err) {
      return serverErrorResponse(res, err);
    }
  };

  SubmitAnswers = async (req, res) => {
    try {
      const { course_id, answers } = req.body;
      const { userId: user_id, organization_id } = req;
      let { quizId } = req.params;

      let errors = [];

      if (!user_id) {
        errors.push("User Id");
      }

      if (!quizId) {
        errors.push("Quiz Id");
      }

      if (errors.length > 0) {
        errors = errors.join(", ");
        return badRequestErrorResponse(res, messageUtil.Empty_Field + errors);
      }

      const TOTAL_QUESTIONS_TO_ANSWER = 15;
      const PASS_RATE = 0.9;

      const completed_at = new Date();
      let quiz;
      let correctCount = 0;

      let totalAnsweredQuestions = Object.keys(answers).length;

      if (totalAnsweredQuestions < TOTAL_QUESTIONS_TO_ANSWER) {
        return quizErrorResponse(res, messageUtil.QuizError);
      }

      // loops through and checks question answers are correct
      for (var question of questions) {
        const userAnswer = answers[question.questionId];
        if (userAnswer === question.correctAnswer) {
          correctCount++;
        }
      }

      // correctAnswers = as a fraction string
      const correctAnswers = correctCount + "/" + totalAnsweredQuestions;
      const passRatePercentage = Math.round(
        (correctCount / totalAnsweredQuestions) * 100
      );

      // if the pass the quiz
      if (correctCount >= TOTAL_QUESTIONS_TO_ANSWER * PASS_RATE) {
        // update quiz to passed
        quiz = await QuizServices.updateById(
          {
            id: quizId,
          },
          {
            score: passRatePercentage,
            passed: true,
          }
        );

        // create a certificate for the user when they've passed.
        const certificate = await CertificateServices.createCertificate({
          quiz_id: quizId,
          user_id,
          course_id: course_id,
          organization_id,
          completed_at,
          passed: true,
          score: passRatePercentage,
        });

        return successResponse(res, "Passed", certificate);
      } else {
        quiz = await QuizServices.updateById(
          {
            id: quizId,
          },
          {
            score: Math.round((correctCount / totalAnsweredQuestions) * 100),
            passed: true,
          }
        );
        return successResponse(res, "Failed", correctAnswers);
      }
    } catch (err) {
      console.log({ err });
      return serverErrorResponse(res, err);
    }
  };
}

module.exports = new Quiz();
