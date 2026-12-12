const mongoose = require("mongoose");
const Problem = require("../models/Problem");
const TestCase = require("../models/TestCase");

require("dotenv").config();

const testCases = require("./TestCases.json");

const buildTestCaseKey = (problemId, input, expectedOutput) =>
  `${problemId.toString()}\0${input}\0${expectedOutput}`;

const seedTestCases = async () => {
  let exitCode = 0;

  try {
    if (!process.env.MONGO_URI) {
      throw new Error("MONGO_URI is not defined in environment variables");
    }

    await mongoose.connect(process.env.MONGO_URI);
    console.log("MongoDB connected");

    const problems = await Problem.find({}).select("_id sheetOrder").lean();
    const sheetOrderToProblemId = new Map();

    for (const prob of problems) {
      if (!Number.isInteger(prob.sheetOrder)) {
        continue;
      }
      if (sheetOrderToProblemId.has(prob.sheetOrder)) {
        throw new Error(
          `Duplicate sheetOrder ${prob.sheetOrder} found in Problem collection`
        );
      }
      sheetOrderToProblemId.set(prob.sheetOrder, prob._id);
    }

    const mappedTestCases = [];
    const referencedProblemIds = new Set();

    for (let i = 0; i < testCases.length; i++) {
      const tc = testCases[i];

      if (!Number.isInteger(tc.problemSheetOrder)) {
        throw new Error(
          `Invalid or missing problemSheetOrder at TestCases.json index ${i}: ${tc.problemSheetOrder}`
        );
      }

      const problemId = sheetOrderToProblemId.get(tc.problemSheetOrder);
      if (!problemId) {
        throw new Error(
          `No Problem found in MongoDB for problemSheetOrder ${tc.problemSheetOrder} (TestCases.json index ${i})`
        );
      }

      if (typeof tc.input !== "string" || typeof tc.expectedOutput !== "string") {
        throw new Error(
          `Invalid input or expectedOutput at TestCases.json index ${i} (problemSheetOrder ${tc.problemSheetOrder})`
        );
      }

      referencedProblemIds.add(problemId);
      mappedTestCases.push({
        problem: problemId,
        input: tc.input,
        expectedOutput: tc.expectedOutput,
        isHidden: tc.isHidden ?? false
      });
    }

    const existingTestCases = await TestCase.find({
      problem: { $in: Array.from(referencedProblemIds) }
    })
      .select("problem input expectedOutput")
      .lean();

    const existingKeys = new Set(
      existingTestCases.map((doc) =>
        buildTestCaseKey(doc.problem, doc.input, doc.expectedOutput)
      )
    );

    const toInsert = [];
    let skipped = 0;

    for (const tc of mappedTestCases) {
      const key = buildTestCaseKey(tc.problem, tc.input, tc.expectedOutput);
      if (existingKeys.has(key)) {
        skipped++;
        continue;
      }
      existingKeys.add(key);
      toInsert.push(tc);
    }

    if (toInsert.length > 0) {
      await TestCase.insertMany(toInsert, { ordered: true });
    }

    console.log("TestCase seeding completed!");
    console.log("Total entries:", mappedTestCases.length);
    console.log("Inserted:", toInsert.length);
    console.log("Skipped (already exist):", skipped);
  } catch (error) {
    console.error("Seeding failed:", error.message);
    exitCode = 1;
  } finally {
    if (mongoose.connection.readyState !== 0) {
      await mongoose.connection.close();
    }
    process.exit(exitCode);
  }
};

seedTestCases();
