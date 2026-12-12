
const mongoose = require("mongoose");
const TestCase = require("../models/TestCase");

require("dotenv").config();

const testCases = require("./TestCases.json");

const seedTestCases = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log("MongoDB connected");

    await TestCase.deleteMany({});

    const formattedTestCases = testCases.map((testCase) => ({
      problem: testCase.problem,
      input: testCase.input,
      expectedOutput: testCase.expectedOutput,
      isHidden: testCase.isHidden ?? false
    }));

    await TestCase.insertMany(formattedTestCases);

    console.log(
      `${formattedTestCases.length} test cases inserted successfully`
    );

    await mongoose.connection.close();
    process.exit(0);

  } catch (error) {
    console.error("Seeding failed:", error);
    await mongoose.connection.close();
    process.exit(1);
  }
};

seedTestCases();
