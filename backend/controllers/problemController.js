const mongoose = require("mongoose");
const Problem = require("../models/Problem");

const getAllProblems = async (req, res) => {
  try {
    const {
      page = 1,
      limit = 20,
      difficulty,
      topic,
      search
    } = req.query;

    const pageNumber = Math.max(1, parseInt(page) || 1);
    const limitNumber = Math.min(100, Math.max(1, parseInt(limit) || 20));

    const filter = {};

    if (difficulty) {
      filter.difficulty = difficulty;
    }

    if (topic) {
      filter.topics = { $regex: topic, $options: "i" };
    }

    if (search) {
      filter.title = { $regex: search, $options: "i" };
    }

    const totalProblems = await Problem.countDocuments(filter);

    const problems = await Problem.find(filter)
      .sort({ sheetOrder: 1, createdAt: -1 })
      .skip((pageNumber - 1) * limitNumber)
      .limit(limitNumber);

    res.status(200).json({
      success: true,
      totalProblems,
      currentPage: pageNumber,
      totalPages: Math.ceil(totalProblems / limitNumber),
      count: problems.length,
      problems
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to fetch problems",
      error: error.message
    });
  }
};


const getProblemById = async (req, res) => {
  try {

    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid problem ID"
      });
    }

    const problem = await Problem.findById(id);

    if (!problem) {
      return res.status(404).json({
        success: false,
        message: "Problem not found"
      });
    }

    res.status(200).json({
      success: true,
      problem
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to fetch problem",
      error: error.message
    });
  }
};

const createProblem = async (req, res) => {
  try {
    const problem = await Problem.create(req.body);

    res.status(201).json({
      success: true,
      message: "Problem created successfully",
      problem
    });

  } catch (error) {
    res.status(400).json({
      success: false,
      message: "Failed to create problem",
      error: error.message
    });
  }
};

module.exports = {
  getAllProblems,
  getProblemById,
  createProblem
};
