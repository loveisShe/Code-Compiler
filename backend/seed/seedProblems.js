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
        sheetOrder: item.sheetOrder
      });

      if (existing) {
        skipped++;
        continue;
      }

      const existingTitle = await Problem.findOne({
        title: item.title,
        sheetOrder: { $exists: false }
      });

      if (existingTitle) {
        skipped++;
        continue;
      }

      await Problem.create({
        title: item.title,
        description: item.description || "",
        difficulty: item.difficulty,
        topics: item.topics,
        sheetOrder: item.sheetOrder,
        leetcodeUrl: item.leetcodeUrl || "",
        constraints: item.constraints || [],
        examples: item.examples || [],
        starterCode: item.starterCode || {},
        sources: item.sources || [],
        phases: item.phases || []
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
