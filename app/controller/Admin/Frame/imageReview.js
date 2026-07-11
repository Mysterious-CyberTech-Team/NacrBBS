
export default {
    /* 获取待审核图片列表 */
    GetImageReviews: (request, reply) => global.Fun(reply, async () => {
        const pre = request.body;
        const page = pre.page || 1;
        const pagesize = pre.pagesize || 20;
        let conditionSql = '';
        let conditionParams = [];
        if (pre.status !== undefined && pre.status !== null) {
            conditionSql = 'AND n_status = ?';
            conditionParams = [parseInt(pre.status)];
        }
        const res = await global.db.getPaginatedData(
            'n_image_review',
            conditionSql,
            conditionParams,
            ['id', 'desc'],
            page,
            pagesize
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
