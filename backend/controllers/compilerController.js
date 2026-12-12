const { executeCode } = require("../services/compilerService");

const runCode = async (req, res) => {
  try {
    const { code, language, input } = req.body;

    if (!code || !language) {
      return res.status(400).json({
        success: false,
        message: "Code and language are required"
      });
    }

    const result = await executeCode(
      code,
      language,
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
