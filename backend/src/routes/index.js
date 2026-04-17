const express = require('express');
const router = express.Router();

const { apiLimiter } = require('../middleware/rateLimit');

router.use(apiLimiter);

router.use('/auth',      require('./auth'));
router.use('/documents', require('./documents'));
router.use('/analysis',  require('./analysis'));

module.exports = router;
