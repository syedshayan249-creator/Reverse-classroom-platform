const router = require('express').Router();
const c = require('../controllers/quizController');
const { authenticate, requireRole } = require('../middleware/auth');

router.use(authenticate);
router.get('/', requireRole('TEACHER'), c.allResults);
router.get('/mine', requireRole('STUDENT'), c.myResults);

module.exports = router;
