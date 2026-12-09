const router = require('express').Router({ mergeParams: true });
const authenticate  = require('../middleware/auth');
const tenantContext = require('../middleware/tenantContext');
const validate      = require('../middleware/validate');
const { createCommentSchema } = require('../validators/comment.schema');
const { addComment, listComments, deleteComment } = require('../controllers/comment.controller');

router.use(tenantContext, authenticate);

router.get('/',    listComments);
router.post('/',   validate(createCommentSchema), addComment);
router.delete('/:commentId', deleteComment);

module.exports = router;
