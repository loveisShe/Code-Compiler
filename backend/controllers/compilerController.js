const { executeCode } = require("../services/compilerService");

const runCode = async (req, res) => {
  try {
    const { code, language, input } = req.body;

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

    const result = await executeCode(
      code,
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
