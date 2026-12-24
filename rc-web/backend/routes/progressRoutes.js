const router = require('express').Router();
const c = require('../controllers/progressController');
const { authenticate, requireRole } = require('../middleware/auth');

router.use(authenticate);
router.get('/', requireRole('TEACHER'), c.allStudents);
router.get('/me', requireRole('STUDENT'), c.mine);

module.exports = router;
