const commentService = require('../services/comment.service');

const addComment = async (req, res, next) => {
  try {
    const comment = await commentService.addComment(
      req.body,
      req.params.ticketId,
      req.user,
      req.tenant
    );
    res.status(201).json({ status: 'success', data: { comment } });
  } catch (err) { next(err); }
};

const listComments = async (req, res, next) => {
  try {
    const comments = await commentService.listComments(
      req.params.ticketId,
      req.user,
      req.tenant
    );
    res.json({ status: 'success', data: { comments } });
  } catch (err) { next(err); }
};

const deleteComment = async (req, res, next) => {
  try {
    await commentService.deleteComment(req.params.commentId, req.user, req.tenant);
    res.status(204).send();
  } catch (err) { next(err); }
};

module.exports = { addComment, listComments, deleteComment };
