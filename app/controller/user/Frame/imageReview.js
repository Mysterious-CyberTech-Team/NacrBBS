export default {
  /* 获取我自己的图片审核记录 */
  GetMyImageReviews: (request, reply) => global.Fun(reply, async () => {
    const Ware = request.Ware;
    const pre = request.body;
    const page = pre.page || 1;
    const pagesize = pre.pagesize || 20;
    let statusFilter = '';
    if (pre.status !== undefined && pre.status !== null && pre.status !== '') {
      statusFilter = ` AND n_status = ${parseInt(pre.status)}`;
    }
    const res = await global.db.getPaginatedData(
      'n_image_review',
      `AND n_uid = ?${statusFilter}`,
      [Ware.id],
      ['id', 'desc'],
      page,
      pagesize
    );
    global.sendMsg(reply, 200, '获取成功', res.data, res.total);
  }),
}