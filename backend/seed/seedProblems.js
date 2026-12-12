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
      const existing = await Problem.findOne({
        sheetOrder: item.id
      });

      if (existing) {
        skipped++;
        continue;
      }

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

        difficulty: item.difficulty || undefined,

        topics: item.topics?.length
          ? item.topics
          : item.topic
            ? [item.topic]
            : [],

        sheetOrder: item.id,

        leetcodeUrl: item.leetcode_url || "",

        sources: item.sources || [],
        phases: item.phases || [],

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
