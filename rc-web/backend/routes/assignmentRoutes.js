const router = require('express').Router();
const c = require('../controllers/assignmentController');
const { authenticate, requireRole } = require('../middleware/auth');
const upload = require('../middleware/upload');

router.use(authenticate);
router.get('/', c.list);
router.post('/', requireRole('TEACHER'), ...upload.documentUpload('file'), c.create);

// submission routes first, so "submissions" is not mistaken for an :id
router.put('/submissions/:submissionId/grade', requireRole('TEACHER'), c.grade);
router.get('/submissions/:submissionId/file', requireRole('TEACHER'), c.downloadSubmissionFile);

router.delete('/:id', requireRole('TEACHER'), c.remove);
router.get('/:id/attachment', c.downloadAttachment);
router.get('/:id/submissions', requireRole('TEACHER'), c.submissions);
router.get('/:id/my-submission/file', requireRole('STUDENT'), c.downloadMySubmissionFile);
router.post('/:id/submit', requireRole('STUDENT'), ...upload.documentUpload('file'), c.submit);

module.exports = router;
