const protect  = require("../middleware/authMiddleware");
const adminOnly = require("../middleware/adminMiddleware");

const express = require("express");

const router = express.Router();

const { getAllProblems, getProblemById, createProblem } = require("../controllers/problemController");

router.get("/getAllProblem", getAllProblems);
router.get("/:id", getProblemById);
router.post("/createProblem", protect, adminOnly, createProblem);

module.exports = router;
