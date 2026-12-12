const Submission = require("../models/Submission");
const Problem = require("../models/Problem");
const { evaluateSubmission } = require("../services/evaluationService");

const createSubmission = async (req, res) => {
  try {
    const { problemId, language, code } = req.body;

    if (!problemId || !language || !code) {
      return res.status(400).json({
        success: false,
        message: "Problem ID, language and code are required"
      });
    }

    const problem = await Problem.findById(problemId);

    if (!problem) {
      return res.status(404).json({
        success: false,
        message: "Problem not found"
      });
    }

    const supportedLanguages = [
      "c",
      "cpp",
      "java",
      "python",
      "javascript"
    ];

    if (!supportedLanguages.includes(language.toLowerCase())) {
      return res.status(400).json({
        success: false,
        message: "Unsupported programming language"
      });
    }

    const result = await evaluateSubmission(
      problemId,
      code,
      language
    );

    const submission = await Submission.create({
      user: req.user._id,
      problemId,
      language: language.toLowerCase(),
      code,
      status: result.verdict,
      executionTime: `${result.executionTime} sec`
    });

    res.status(201).json({
      success: true,
      message: "Submission evaluated successfully",
      submission,
      evaluation: {
        verdict: result.verdict,
        passedCount: result.passedCount,
        totalTestCases: result.totalTestCases,
        executionTime: result.executionTime
      }
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Submission failed",
      error: error.message
    });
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
    next(error);
  }
};

module.exports = {
  createSubmission,
  getUserSubmissions,
  getSubmissionById,
};