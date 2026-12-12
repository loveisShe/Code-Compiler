const express = require('express');
const router = express.Router();
const {
  createSubmission,
  getUserSubmissions,
  getSubmissionById,
  deleteSubmission,
} = require('../controllers/submissionController');
const protect = require('../middleware/authMiddleware');

router.post('/', protect, createSubmission);
router.get('/history', protect, getUserSubmissions);
router.get('/:id', protect, getSubmissionById);
router.delete('/:id', protect, deleteSubmission);

module.exports = router;