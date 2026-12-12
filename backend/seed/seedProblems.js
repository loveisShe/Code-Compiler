require("dotenv").config();

const mongoose = require("mongoose");
const connectDB = require("../config/db");
const Problem = require("../models/Problem");
const problems = require("./Problems");

const seedProblems = async () => {
  try {
    await connectDB();

    let inserted = 0;
    let skipped = 0;

    for (const item of problems) {
      // Avoid duplicate sheet entries
      const existing = await Problem.findOne({
        sheetOrder: item.id
      });

      if (existing) {
        skipped++;
        continue;
      }

      // Avoid duplicating questions already present
      const existingTitle = await Problem.findOne({
        title: item.problem_name,
        sheetOrder: { $exists: false }
      });

      if (existingTitle) {
        skipped++;
        continue;
      }

      await Problem.create({
        title: item.problem_name,
        description: `DSA Sheet problem: ${item.problem_name}. Refer to the practice link for the full problem statement.`,
        difficulty: item.difficulty,
        topics: [item.topic],
        sheetOrder: item.id,
        leetcodeUrl: item.leetcode_url || "",
        constraints: [],
        examples: [],
        starterCode: {}
      });

      inserted++;
    }

    console.log("\nSeeding completed!");
    console.log("Total entries:", problems.length);
    console.log("Inserted:", inserted);
    console.log("Skipped:", skipped);

  } catch (error) {
    console.error("Seeding failed:", error);
  } finally {
    await mongoose.connection.close();
  }
};

seedProblems();
