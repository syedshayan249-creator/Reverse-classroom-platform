const router = require('express').Router();
const c = require('../controllers/materialController');
const { authenticate, requireRole } = require('../middleware/auth');
const upload = require('../middleware/upload');

router.use(authenticate);
router.get('/', c.list);
router.get('/:id/download', c.download);
router.post('/', requireRole('TEACHER'), upload.single('file'), c.create);
router.delete('/:id', requireRole('TEACHER'), c.remove);

module.exports = router;
