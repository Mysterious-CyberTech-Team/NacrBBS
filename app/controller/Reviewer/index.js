export default {
  /* 获取待审核帖子列表 */
  GetPendingThreads: (request, reply) => global.Fun(reply, async () => {
    const pre = request.body;
    const res = await global.db.getPaginatedData(
      'n_threads',
      'AND n_status = 0',
      [],
      ['id', 'desc'],
      pre.page || 1,
      pre.pagesize || 20
    );
    const Userid = res.data.map(t => t.n_uid).filter(Boolean);
    if (Userid.length > 0) {
      const User = await global.db.query(`SELECT id,n_nickname,n_avatar FROM n_users WHERE id IN (${Userid.join(',')})`);
      const userMap = User.reduce((acc, user) => {
        acc[user.id] = user;
        return acc;
      }, {});
      res.data = res.data.map(thread => {
        thread.user = userMap[thread.n_uid];
        return thread;
      });
    }
    global.sendMsg(reply, 200, '获取成功', res.data, res.total);
  }),
  /* 审核帖子 */
  ReviewThread: (request, reply) => global.Fun(reply, async () => {
    const pre = request.body;
    const status = parseInt(pre.status);
    if (!pre.id || !status) {
      return global.sendMsg(reply, 400, '参数错误');
    }
    if (![1, 2].includes(status)) {
      return global.sendMsg(reply, 400, '状态值无效');
    }
    const thread = await global.db.query('SELECT * FROM n_threads WHERE id = ?', [pre.id]);
    if (!thread || thread.length === 0) {
      return global.sendMsg(reply, 404, '帖子不存在');
    }
    await global.db.update('n_threads', { n_status: status }, 'id = ?', [pre.id]);
    const msg = status === 1 ? '帖子审核通过' : '帖子已拒绝';
    global.sendMsg(reply, 200, msg);
  }),
  /* 获取待审核评论列表 */
  GetPendingComments: (request, reply) => global.Fun(reply, async () => {
    const pre = request.body;
    const res = await global.db.getPaginatedData(
      'n_comment',
      'AND n_status = 0',
      [],
      ['id', 'desc'],
      pre.page || 1,
      pre.pagesize || 20
    );
    const Userid = res.data.map(c => c.n_uid).filter(Boolean);
    const Tid = res.data.map(c => c.n_tid).filter(Boolean);
    if (Userid.length > 0) {
      const User = await global.db.query(`SELECT id,n_nickname,n_avatar FROM n_users WHERE id IN (${Userid.join(',')})`);
      const userMap = User.reduce((acc, user) => {
        acc[user.id] = user;
        return acc;
      }, {});
      res.data = res.data.map(comment => {
        comment.user = userMap[comment.n_uid];
        return comment;
      });
    }
    if (Tid.length > 0) {
      const Thread = await global.db.query(`SELECT id,n_name FROM n_threads WHERE id IN (${Tid.join(',')})`);
      const threadMap = Thread.reduce((acc, thread) => {
        acc[thread.id] = thread;
        return acc;
      }, {});
      res.data = res.data.map(comment => {
        comment.thread = threadMap[comment.n_tid];
        return comment;
      });
    }
    global.sendMsg(reply, 200, '获取成功', res.data, res.total);
  }),
  /* 审核评论 */
  ReviewComment: (request, reply) => global.Fun(reply, async () => {
    const pre = request.body;
    const status = parseInt(pre.status);
    if (!pre.id || !status) {
      return global.sendMsg(reply, 400, '参数错误');
    }
    if (![1, 2].includes(status)) {
      return global.sendMsg(reply, 400, '状态值无效');
    }
    const comment = await global.db.query('SELECT * FROM n_comment WHERE id = ?', [pre.id]);
    if (!comment || comment.length === 0) {
      return global.sendMsg(reply, 404, '评论不存在');
    }
    await global.db.update('n_comment', { n_status: status }, 'id = ?', [pre.id]);
    const msg = status === 1 ? '评论审核通过' : '评论已拒绝';
    global.sendMsg(reply, 200, msg);
  }),
  /* 获取待审核图片列表 */
  GetPendingImageReviews: (request, reply) => global.Fun(reply, async () => {
    const pre = request.body;
    const res = await global.db.getPaginatedData(
      'n_image_review',
      'AND n_status = 0',
      [],
      ['id', 'desc'],
      pre.page || 1,
      pre.pagesize || 20
    );
    const Uid = res.data.map(r => r.n_uid).filter(Boolean);
    if (Uid.length > 0) {
      const User = await global.db.query(`SELECT id,n_nickname,n_avatar FROM n_users WHERE id IN (${Uid.join(',')})`);
      const userMap = User.reduce((acc, user) => {
        acc[user.id] = user;
        return acc;
      }, {});
      res.data = res.data.map(item => {
        item.user = userMap[item.n_uid];
        return item;
      });
    }
    global.sendMsg(reply, 200, '获取成功', res.data, res.total);
  }),
  /* 审核通过图片 */
  ApproveImageReview: (request, reply) => global.Fun(reply, async () => {
    const pre = request.body;
    if (!pre.id) {
      return global.sendMsg(reply, 400, '参数错误');
    }
    const review = await global.db.query('SELECT * FROM n_image_review WHERE id = ?', [pre.id]);
    if (!review || review.length === 0) {
      return global.sendMsg(reply, 404, '审核记录不存在');
    }
    const item = review[0];
    if (item.n_status !== 0) {
      return global.sendMsg(reply, 400, '已审核，请勿重复操作');
    }
    const field = item.n_type === 'avatar' ? 'n_avatar' : 'n_userback';
    await global.db.update('n_users', { [field]: item.n_new_url }, 'id = ?', [item.n_uid]);
    await global.db.update('n_image_review', { n_status: 1, n_review_time: new Date() }, 'id = ?', [pre.id]);
    global.sendMsg(reply, 200, '审核通过');
  }),
  /* 审核拒绝图片 */
  RejectImageReview: (request, reply) => global.Fun(reply, async () => {
    const pre = request.body;
    if (!pre.id) {
      return global.sendMsg(reply, 400, '参数错误');
    }
    const review = await global.db.query('SELECT * FROM n_image_review WHERE id = ?', [pre.id]);
    if (!review || review.length === 0) {
      return global.sendMsg(reply, 404, '审核记录不存在');
    }
    const item = review[0];
    if (item.n_status !== 0) {
      return global.sendMsg(reply, 400, '已审核，请勿重复操作');
    }
    await global.db.update('n_image_review', { n_status: 2, n_review_time: new Date() }, 'id = ?', [pre.id]);
    global.sendMsg(reply, 200, '已拒绝');
  }),
}