const  protect  = require("../middleware/authMiddleware");
const adminOnly = require("../middleware/adminMiddleware");

const express = require("express");
const router = express.Router();
const { createTestCase, getPublicTestCases } = require("../controllers/TestCaseController");

router.post("/:problemId", protect, adminOnly, createTestCase);
router.get("/:problemId", getPublicTestCases);

module.exports = router;
