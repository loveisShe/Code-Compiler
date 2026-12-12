const mongoose = require("mongoose");

const problemSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true
    },

    description: {
      type: String,
      default: ""
    },

    difficulty: {
      type: String,
      enum: ["Easy", "Medium", "Hard"],
    },

    topics: {
      type: [String],
      required: true
    },
    sheetOrder: {
      type: Number
    },

    leetcodeUrl: {
      type: String,
      default: ""
    },

    constraints: {
      type: [String],
      default: []
    },

    examples: [
      {
        input: {
          type: String,
          required: true
        },
        output: {
          type: String,
          required: true
        },
        explanation: {
          type: String
        }
      }
    ],

    starterCode: {
      type: Map,
      of: String,
      default: {}
    },
    sources: {
      type: [String],
      default: []
    },

    phases: {
      type: [String],
      default: []
    }
  },
  {
    timestamps: true
  }
);

module.exports = mongoose.model("Problem", problemSchema);
