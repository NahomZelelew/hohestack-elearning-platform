import * as quizzesService from './quizzes.service.js';

// instructor

export const listInstructorQuizzes = async (req, res) => {
  const data = await quizzesService.listInstructorQuizzes(req.user, Number(req.params.courseId));
  res.json({ data });
};

export const createQuiz = async (req, res) => {
  const data = await quizzesService.createQuiz(req.user, Number(req.params.courseId), req.body);
  res.status(201).json({ data });
};

export const updateQuiz = async (req, res) => {
  const data = await quizzesService.updateQuiz(req.user, Number(req.params.quizId), req.body);
  res.json({ data });
};

export const deleteQuiz = async (req, res) => {
  const data = await quizzesService.deleteQuiz(req.user, Number(req.params.quizId));
  res.json({ data });
};

export const createQuestion = async (req, res) => {
  const data = await quizzesService.createQuestion(req.user, Number(req.params.quizId), req.body);
  res.status(201).json({ data });
};

export const updateQuestion = async (req, res) => {
  const data = await quizzesService.updateQuestion(req.user, Number(req.params.questionId), req.body);
  res.json({ data });
};

export const deleteQuestion = async (req, res) => {
  const data = await quizzesService.deleteQuestion(req.user, Number(req.params.questionId));
  res.json({ data });
};

// student

export const listStudentQuizzes = async (req, res) => {
  const data = await quizzesService.listStudentQuizzes(req.user, Number(req.params.courseId));
  res.json({ data });
};

export const startAttempt = async (req, res) => {
  const { resumed, ...data } = await quizzesService.startAttempt(req.user, Number(req.params.quizId));
  res.status(resumed ? 200 : 201).json({ data });
};

export const submitAttempt = async (req, res) => {
  const data = await quizzesService.submitAttempt(
    req.user,
    Number(req.params.attemptId),
    req.body.answers ?? []
  );
  res.json({ data });
};

export const getAttemptReview = async (req, res) => {
  const data = await quizzesService.getAttemptReview(req.user, Number(req.params.attemptId));
  res.json({ data });
};
