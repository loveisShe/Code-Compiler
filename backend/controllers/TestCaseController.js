const mongoose = require("mongoose");
const TestCase = require("../models/TestCase");
const Problem = require("../models/Problem");

const createTestCase = async (req, res) => {
  try {
    const { problemId } = req.params;
    const { input, expectedOutput, isHidden } = req.body;

    if (input === undefined || expectedOutput === undefined) {
      return res.status(400).json({
        success: false,
        message: "Input and expected output are required"
      });
    }

    if (!mongoose.Types.ObjectId.isValid(problemId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid problem ID"
      });
    }

    const problem = await Problem.findById(problemId);

    if (!problem) {
      return res.status(404).json({
        success: false,
        message: "Problem not found"
      });
    }

    const testCase = await TestCase.create({
      problem: problemId,
      input,
      expectedOutput,
      isHidden: isHidden ?? false
    });

    res.status(201).json({
      success: true,
      message: "Test case created successfully",
      testCase
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to create test case",
      error: error.message
    });
  }
};

const getPublicTestCases = async (req, res) => {
  try {
    const { problemId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(problemId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid problem ID"
      });
    }

    const testCases = await TestCase.find({
      problem: problemId,
      isHidden: false
    }).select("-__v");

    res.status(200).json({
      success: true,
      count: testCases.length,
      testCases
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to fetch test cases",
      error: error.message
    });
  }
};

module.exports = {
  createTestCase,
  getPublicTestCases
};
