const mongoose = require('mongoose');
const Problem = require('../models/Problem');
const Submission = require('../models/Submission');
const { evaluateSubmission } = require('../services/evaluationService');

const createSubmission = async (req, res, next) => {
  try {
    const { problemId, language, code } = req.body;

    if (!problemId || !language || !code || !code.trim()) {
      return res.status(400).json({ message: 'Problem ID, language, and code are required' });
    }

    if (!mongoose.Types.ObjectId.isValid(problemId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid problem ID',
      });
    }

    const supportedLanguages = ['c', 'cpp', 'java', 'python', 'javascript'];
    const normalizedLanguage = String(language).toLowerCase();
    if (!supportedLanguages.includes(normalizedLanguage)) {
      return res.status(400).json({
        success: false,
        message: 'Unsupported programming language',
      });
    }

    const problemExists = await Problem.exists({ _id: problemId });
    if (!problemExists) {
      return res.status(404).json({
        success: false,
        message: 'Problem not found',
      });
    }

    // Run code against all test cases of the problem via evaluationService
    const evaluation = await evaluateSubmission(problemId, code, normalizedLanguage);

    const allowedStatuses = [
      'Accepted',
      'Wrong Answer',
      'Compilation Error',
      'Runtime Error',
      'Time Limit Exceeded',
    ];

    if (!allowedStatuses.includes(evaluation.verdict)) {
      return res.status(500).json({ message: `Invalid evaluation verdict: ${evaluation.verdict}` });
    }

    const formattedExecutionTime = `${Number(evaluation.executionTime || 0)} ms`;

    const submission = await Submission.create({
      user: req.user._id,
      problemId,
      language: normalizedLanguage,
      code,
      status: evaluation.verdict,
      executionTime: formattedExecutionTime,
    });

    res.status(201).json({
      message: 'Code submitted successfully',
      evaluation: {
        verdict: evaluation.verdict,
        passedCount: evaluation.passedCount,
        totalTestCases: evaluation.totalTestCases,
        executionTime: formattedExecutionTime,
      },
      submission,
    });
  } catch (error) {
    if (error.code === 'UNSUPPORTED_JAVA_PROBLEM') {
      return res.status(400).json({ success: false, message: error.message });
    }
    if (error.message === 'No test cases found for this problem') {
      return res.status(404).json({ message: error.message });
    }
    next(error);
  }
};

const getUserSubmissions = async (req, res, next) => {
  try {
    const { problemId, status, language, page = 1, limit = 10 } = req.query;

    const query = { user: req.user._id };
    if (problemId) query.problemId = problemId;
    if (status) query.status = status;
    if (language) query.language = language.toLowerCase();

    const skip = (Number(page) - 1) * Number(limit);

    const [submissions, total] = await Promise.all([
      Submission.find(query)
        .populate('user', 'name email')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(Number(limit)),
      Submission.countDocuments(query),
    ]);

    res.status(200).json({
      total,
      page: Number(page),
      totalPages: Math.ceil(total / Number(limit)),
      submissions,
    });
  } catch (error) {
    next(error);
  }
};

const getSubmissionById = async (req, res, next) => {
  try {
    const submission = await Submission.findById(req.params.id).populate('user', 'name email');

    if (!submission) {
      return res.status(404).json({ message: 'Submission not found' });
    }

    if (submission.user._id.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized to view this submission' });
    }

    res.status(200).json(submission);
  } catch (error) {
    if (error.name === 'CastError') {
      return res.status(400).json({ message: 'Invalid submission ID' });
    }
    next(error);
  }
};

const deleteSubmission = async (req, res, next) => {
  try {
    const submission = await Submission.findById(req.params.id);

    if (!submission) {
      return res.status(404).json({ message: 'Submission not found' });
    }

    if (submission.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized to delete this submission' });
    }

    await submission.deleteOne();

    res.status(200).json({
      message: 'Submission deleted successfully',
      id: req.params.id,
    });
  } catch (error) {
    if (error.name === 'CastError') {
      return res.status(400).json({ message: 'Invalid submission ID' });
    }
    next(error);
  }
};

module.exports = {
  createSubmission,
  getUserSubmissions,
  getSubmissionById,
  deleteSubmission,
};