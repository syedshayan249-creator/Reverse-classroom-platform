const router = require('express').Router();
const c = require('../controllers/quizController');
const { authenticate, requireRole } = require('../middleware/auth');

router.use(authenticate);
router.get('/', c.list);
router.post('/', requireRole('TEACHER'), c.create);
router.delete('/:id', requireRole('TEACHER'), c.remove);
router.get('/:id/questions', requireRole('STUDENT'), c.getQuestions);
router.post('/:id/attempt', requireRole('STUDENT'), c.attempt);

module.exports = router;
