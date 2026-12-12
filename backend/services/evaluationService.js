const TestCase = require("../models/TestCase");
const { executeCode } = require("./compilerService");

const normalizeOutput = (output) => {
    return (output || "").trim().replace(/\r\n/g, "\n");
};

const evaluateSubmission = async (problemId, code, language) => {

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
            code,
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
