const express = require('express');
const router = express.Router();
const Resume = require('../models/Resume');
const User = require('../models/User');
const Template = require('../models/Template');
const logger = require('../utils/logger');

// @desc    Get public statistics for home page
// @route   GET /api/public/home-stats
// @access  Public
router.get('/home-stats', async (req, res) => {
    try {
        // Get basic counts
        const totalResumes = await Resume.countDocuments();
        const totalUsers = await User.countDocuments();
        const totalTemplates = await Template.countDocuments({ 'availability.isPublic': true });

        // Resumes created today (last 24 hours)
        const twentyFourHoursAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
        const resumesCreatedToday = await Resume.countDocuments({
            createdAt: { $gte: twentyFourHoursAgo }
        });

        // Average ATS Score (across resumes that have been analyzed)
        const atsStats = await Resume.aggregate([
            {
                $match: {
                    'atsAnalysis.overall_score': { $exists: true, $ne: null }
                }
            },
            {
                $group: {
                    _id: null,
                    averageScore: { $avg: '$atsAnalysis.overall_score' }
                }
            }
        ]);

        // Popular Templates (Top 3)
        const popularTemplates = await Template.find({ 'availability.isPublic': true })
            .sort({ 'usage.totalUses': -1 })
            .limit(3)
            .select('name category preview usage.totalUses');

        res.json({
            success: true,
            data: {
                // Real counts only. The homepage decides whether they are worth showing.
                stats: {
                    totalResumes,
                    totalUsers,
                    totalTemplates,
                    resumesCreatedToday,
                    averageAtsScore: atsStats.length > 0 ? Math.round(atsStats[0].averageScore) : null
                },
                popularTemplates,
                // No longer shown, but the pre-redesign homepage reads
                // testimonials.length. Keep an empty list so it can't crash
                // while the backend and frontend deploys roll out. Remove in
                // a later release.
                testimonials: []
            }
        });
    } catch (error) {
        logger.error('Get home stats error:', error);
        res.status(500).json({
            success: false,
            error: 'Server error'
        });
    }
});

module.exports = router;
