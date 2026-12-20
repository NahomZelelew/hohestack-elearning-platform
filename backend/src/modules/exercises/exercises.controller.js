import { asyncHandler } from '../../utils/asyncHandler.js';
import * as service from './exercises.service.js';

export const listForStudent = asyncHandler(async (req, res) => {
  const lessonId = req.query.lessonId ? Number(req.query.lessonId) : null;
  const data = await service.listForStudent(req.user.id, Number(req.params.courseId), lessonId);
  res.json({ data });
});

export const submit = asyncHandler(async (req, res) => {
  const data = await service.submit(req.user.id, Number(req.params.exerciseId), req.body);
  res.status(201).json({ data });
});

export const listForInstructor = asyncHandler(async (req, res) => {
  const data = await service.listForInstructor(Number(req.params.courseId), req.user);
  res.json({ data });
});

export const create = asyncHandler(async (req, res) => {
  const data = await service.create(Number(req.params.courseId), req.user, req.body);
  res.status(201).json({ data });
});

export const update = asyncHandler(async (req, res) => {
  const data = await service.update(Number(req.params.exerciseId), req.user, req.body);
  res.json({ data });
});

export const remove = asyncHandler(async (req, res) => {
  const data = await service.remove(Number(req.params.exerciseId), req.user);
  res.json({ data });
});
