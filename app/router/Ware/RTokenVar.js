export default async function (request, reply) {
  try {
    const token = request.headers[global.CONFIG.userToken.HeadersKey];

    if (!token) {
      return global.sendMsg(reply, 401, '缺少token');
    }

    const verifyResult = global.AuthVerifyAuthCode(token, global.CONFIG.userToken.secretKey);

    if (verifyResult.code !== 200) {
      return global.sendMsg(reply, verifyResult.code, verifyResult.msg);
    }

    if (verifyResult.data.endtime < Date.now()) {
      return global.sendMsg(reply, 401, 'token已过期');
    }

    const user = await global.db.query('SELECT n_group_id,n_administrator FROM n_users WHERE id = ?', [verifyResult.data.id]);
    if (!user || user.length === 0) {
      return global.sendMsg(reply, 401, '用户不存在');
    }

    const isReviewer = parseInt(user[0].n_group_id) === 7;
    const isAdmin = parseInt(user[0].n_administrator) === 1;
    if (!isReviewer && !isAdmin) {
      return global.sendMsg(reply, 403, '权限不足，需要审核员身份');
    }

    request.Ware = verifyResult.data;

  } catch (error) {
    console.error('RTokenVar中间件错误:', error);
    return global.sendMsg(reply, 500, '服务器内部错误');
  }
}