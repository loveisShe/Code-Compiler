const JUDGE0_URL = process.env.JUDGE0_API_URL || "https://ce.judge0.com";

const languageIds = {
    c: 50,
    cpp: 54,
    java: 62,
    javascript: 63,
    python: 71
};

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const executeCode = async (sourceCode, language, stdin = "") => {
    try {
        const languageId = languageIds[language.toLowerCase()];

        if (!languageId) {
            throw new Error("Unsupported programming language");
        }

        const submissionResponse = await fetch(
            `${JUDGE0_URL}/submissions?base64_encoded=false&wait=false`,
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    source_code: sourceCode,
                    language_id: languageId,
                    stdin
                })
            }
        );

        if (!submissionResponse.ok) {
            throw new Error("Failed to submit code to Judge0");
        }

        const submissionData = await submissionResponse.json();
        const token = submissionData.token;

        if (!token) {
            throw new Error("Judge0 did not return a submission token");
        }

        for (let attempt = 0; attempt < 15; attempt++) {
            await delay(1000);

            const resultResponse = await fetch(
                `${JUDGE0_URL}/submissions/${token}?base64_encoded=false&fields=stdout,stderr,compile_output,message,status,time,memory`
            );

            if (!resultResponse.ok) {
                throw new Error("Failed to fetch execution result");
            }

            const result = await resultResponse.json();

            if (result.status && result.status.id > 2) {
                return {
                    output: result.stdout,
                    error: result.stderr,
                    compileOutput: result.compile_output,
                    message: result.message,
                    status: result.status.description,
                    executionTime: result.time ? Number(result.time) * 1000 : 0,
                    memory: result.memory
                };
            }
        }

        throw new Error("Code execution timed out");

    } catch (error) {
        throw new Error(error.message);
    }
};

module.exports = { executeCode };
