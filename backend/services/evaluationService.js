const Problem = require("../models/Problem");
const TestCase = require("../models/TestCase");
const { executeCode } = require("./compilerService");
const { prepareJavaSubmissionSource } = require("./javaDriverService");

const normalizeOutput = (output) => {
    return (output || "").trim().replace(/\r\n/g, "\n");
};

const evaluateSubmission = async (problemId, code, language) => {
    let executionCode = code;

    if (String(language).toLowerCase() === "java") {
        const problem = await Problem.findById(problemId).select("sheetOrder").lean();
        executionCode = prepareJavaSubmissionSource(code, problem);
    }

    const testCases = await TestCase.find({
        problem: problemId
    }).sort({ _id: 1 });

    if (testCases.length === 0) {
        throw new Error("No test cases found for this problem");
    }

    let passedCount = 0;
    let totalExecutionTime = 0;
    let finalVerdict = "Accepted";

    for (const testCase of testCases) {

        const result = await executeCode(
            executionCode,
            language,
            testCase.input
        );

        if (result.status !== "Accepted") {

            const status = result.status;

            if (status === "Compilation Error") {
                finalVerdict = "Compilation Error";
            } else if (status.includes("Time Limit")) {
                finalVerdict = "Time Limit Exceeded";
            } else {
                finalVerdict = "Runtime Error";
            }

            break;
        }

        const actualOutput = normalizeOutput(result.output);
        const expectedOutput = normalizeOutput(
            testCase.expectedOutput
        );

        totalExecutionTime += Number(result.executionTime || 0);

        if (actualOutput !== expectedOutput) {
            finalVerdict = "Wrong Answer";
            break;
        }

        passedCount++;
    }

    return {
        verdict: finalVerdict,
        passedCount,
        totalTestCases: testCases.length,
        executionTime: totalExecutionTime
    };
};

module.exports = { evaluateSubmission };
