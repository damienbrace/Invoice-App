const express = require('express');
const router = express.Router();
const { validateJob } = require('../middleware/validation');
const auth = require('../middleware/auth');
const {
    getJobs,
    getJob,
    createJob,
    updateJob,
    deleteJob
} = require('../controllers/jobController');


// All routes require authentication
router.use(auth);

// Get all jobs for the authenticated user
router.get('/', getJobs);

// Get a specific job
router.get('/:id', getJob);

// Create a new job
router.post('/', createJob);

// Update a job
router.put('/:id', updateJob);

// Delete a job
router.delete('/:id', deleteJob);

module.exports = router;