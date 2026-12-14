const mongoose = require("mongoose");
const Problem = require("../models/Problem");
const { executeCode } = require("../services/compilerService");
const {
  hasStandaloneMain,
  prepareJavaSubmissionSource
} = require("../services/javaDriverService");

const runCode = async (req, res) => {
  try {
    const { code, language, input, problemId } = req.body;

    if (typeof code !== "string" || !code.trim() || !language) {
      return res.status(400).json({
        success: false,
        message: "Code and language are required"
      });
    }

    const supportedLanguages = ["c", "cpp", "java", "python", "javascript"];
    const normalizedLanguage = String(language).toLowerCase();

    if (!supportedLanguages.includes(normalizedLanguage)) {
      return res.status(400).json({
        success: false,
        message: "Unsupported programming language"
      });
    }

    let sourceToExecute = code;

    if (normalizedLanguage === "java" && problemId && !hasStandaloneMain(code)) {
      if (!mongoose.Types.ObjectId.isValid(problemId)) {
        return res.status(400).json({
          success: false,
          message: "Invalid problem ID"
        });
      }

      const problem = await Problem.findById(problemId).select("sheetOrder").lean();
      if (!problem) {
        return res.status(404).json({
          success: false,
          message: "Problem not found"
        });
      }

      try {
        sourceToExecute = prepareJavaSubmissionSource(code, problem);
      } catch (wrapError) {
        if (wrapError.code === "UNSUPPORTED_JAVA_PROBLEM") {
          return res.status(400).json({
            success: false,
            message: wrapError.message
          });
        }
        throw wrapError;
      }
    }

    const result = await executeCode(
      sourceToExecute,
      normalizedLanguage,
      input || ""
    );

    res.status(200).json({
      success: true,
      result
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

module.exports = { runCode };
