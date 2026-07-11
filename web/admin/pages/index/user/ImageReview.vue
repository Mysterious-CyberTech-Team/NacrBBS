<template>
    <div>
        <div class="Page">
            <a-page-header title="图片审核" :show-back="false">
                <template #subtitle>
                    <a-space>
                        <a-select v-model="statusFilter" placeholder="审核状态" style="width:120px" @change="GetList">
                            <a-option :value="0">待审核</a-option>
                            <a-option :value="1">已通过</a-option>
                            <a-option :value="2">已拒绝</a-option>
                        </a-select>
                        <a-button type="primary" @click="GetList">刷新</a-button>
                    </a-space>
                </template>
            </a-page-header>
            <div class="Pagecontent">
                <a-spin :loading="loading" style="width:100%">
                    <a-empty v-if="!loading && list.length === 0" description="暂无数据" />
                    <div class="review-grid" v-else>
                        <div class="review-card" v-for="item in list" :key="item.id">
                            <div class="card-header">
                                <a-avatar :size="28">
                                    <img :src="item.user?.n_avatar" />
                                </a-avatar>
                                <span class="user-name">{{ item.user?.n_nickname }}</span>
                                <a-tag :color="item.n_status === 0 ? 'orange' : item.n_status === 1 ? 'green' : 'red'" size="small">
                                    {{ item.n_status === 0 ? '待审核' : item.n_status === 1 ? '已通过' : '已拒绝' }}
                                </a-tag>
                            </div>
                            <div class="card-body">
                                <div class="image-compare">
                                    <div class="image-box">
                                        <div class="image-label">原{{ item.n_type === 'avatar' ? '头像' : '背景' }}</div>
                                        <img :src="item.n_old_url || '/public/default-avatar.png'" />
                                    </div>
                                    <div class="arrow">→</div>
                                    <div class="image-box">
                                        <div class="image-label">新{{ item.n_type === 'avatar' ? '头像' : '背景' }}</div>
                                        <img :src="item.n_new_url" />
                                    </div>
                                </div>
                                <div class="card-time">提交时间: {{ item.n_time }}</div>
                            </div>
                            <div class="card-actions" v-if="item.n_status === 0">
                                <a-button type="primary" status="success" @click="approve(item.id)" :loading="loadingId === item.id">通过</a-button>
                                <a-button type="primary" status="danger" @click="reject(item.id)" :loading="loadingId === item.id" style="margin-left:8px">拒绝</a-button>
                            </div>
                        </div>
                    </div>
                </a-spin>
                <div class="page-nav" v-if="total > pagesize">
                    <a-pagination @change="GetList" v-model:current="page" v-model:pageSize="pagesize" :total="total" size="mini" show-total />
                </div>
            </div>
        </div>
    </div>
</template>

<script setup>
import { Message } from '@arco-design/web-vue';
const list = ref([]);
const loading = ref(false);
const loadingId = ref(null);
const page = ref(1);
const pagesize = ref(20);
const total = ref(0);
const statusFilter = ref(0);

const GetList = async () => {
    loading.value = true;
    const res = await useApiFetch().post('/api/GetImageReviews', {
        page: page.value,
        pagesize: pagesize.value,
        status: statusFilter.value
    });
    if (res.code === 200) {
        list.value = res.data;
        total.value = res.total;
    } else {
        Message.error(res.msg || '获取失败');
    }
    loading.value = false;
};

const approve = async (id) => {
    loadingId.value = id;
    const res = await useApiFetch().post('/api/ApproveImageReview', { id });
    if (res.code === 200) {
        Message.success('审核通过');
        GetList();
    } else {
        Message.error(res.msg || '操作失败');
    }
    loadingId.value = null;
};

const reject = async (id) => {
    loadingId.value = id;
    const res = await useApiFetch().post('/api/RejectImageReview', { id });
    if (res.code === 200) {
        Message.success('已拒绝');
        GetList();
    } else {
        Message.error(res.msg || '操作失败');
    }
    loadingId.value = null;
};

onMounted(() => {
    GetList();
});
</script>

<style lang="scss" scoped>
.Page {
    background-color: #fff;
    margin: 1px;
    width: calc(100% - 2px);
    .Pagecontent {
        width: calc(100% - 20px);
        padding: 10px;
    }
}
.review-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(360px, 1fr));
    gap: 16px;
}
.review-card {
    background: #f8f9fa;
    border-radius: 12px;
    padding: 16px;
    border: 1px solid #e8e8e8;
    .card-header {
        display: flex;
        align-items: center;
        gap: 8px;
        margin-bottom: 12px;
        .user-name {
            flex: 1;
            font-weight: 600;
            font-size: 14px;
        }
    }
    .card-body {
        .image-compare {
            display: flex;
            align-items: center;
            gap: 12px;
            margin-bottom: 8px;
            .image-box {
                flex: 1;
                text-align: center;
                .image-label {
                    font-size: 11px;
                    color: #999;
                    margin-bottom: 4px;
                }
                img {
                    width: 100%;
                    max-height: 120px;
                    object-fit: cover;
                    border-radius: 8px;
                    border: 1px solid #e8e8e8;
                }
            }
            .arrow {
                font-size: 20px;
                color: #999;
                flex-shrink: 0;
            }
        }
        .card-time {
            font-size: 12px;
            color: #999;
        }
    }
    .card-actions {
        margin-top: 12px;
        display: flex;
        justify-content: center;
    }
}
.page-nav {
    margin-top: 20px;
    text-align: center;
}
</style>