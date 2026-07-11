<template>
    <div>
        <UserHeader title="图片审核记录"></UserHeader>
        <div class="content">
            <div class="Tabs">
                <div :class="['TabItem', { active: activeStatus === '' }]" @click="activeStatus = '', load()">全部</div>
                <div :class="['TabItem', { active: activeStatus === '0' }]" @click="activeStatus = '0', load()">待审核</div>
                <div :class="['TabItem', { active: activeStatus === '1' }]" @click="activeStatus = '1', load()">已通过</div>
                <div :class="['TabItem', { active: activeStatus === '2' }]" @click="activeStatus = '2', load()">已拒绝</div>
            </div>

            <a-empty v-if="list.length === 0 && !loading" description="暂无记录" />

            <div v-for="item in list" :key="item.id" class="RecordCard">
                <div class="RecordHeader">
                    <span class="type-tag">{{ item.n_type === 'avatar' ? '头像' : '背景图' }}</span>
                    <span :class="['status-tag', statusClass(item.n_status)]">{{ statusText(item.n_status) }}</span>
                    <span class="time">{{ formatTime(item.n_time) }}</span>
                </div>
                <div class="ImageCompare">
                    <div class="ImageBox">
                        <p class="ImageLabel">原图</p>
                        <img :src="item.n_old_url" />
                    </div>
                    <div class="ImageBox">
                        <p class="ImageLabel">新图</p>
                        <img :src="item.n_new_url" />
                    </div>
                </div>
                <div v-if="item.n_review_time" class="ReviewTime">审核时间：{{ formatTime(item.n_review_time) }}</div>
            </div>

            <a-button v-if="hasMore" class="LoadMore" long @click="loadMore" :loading="loading">加载更多</a-button>
        </div>
    </div>
</template>

<script setup>
import { ref } from 'vue'
import { Message } from '@arco-design/web-vue';

const list = ref([])
const loading = ref(false)
const page = ref(1)
const hasMore = ref(true)
const activeStatus = ref('')

const statusClass = (s) => {
    if (s === 0) return 'pending'
    if (s === 1) return 'approved'
    return 'rejected'
}

const statusText = (s) => {
    if (s === 0) return '待审核'
    if (s === 1) return '已通过'
    return '已拒绝'
}

const formatTime = (time) => {
    if (!time) return ''
    return new Date(time).toLocaleString('zh-CN')
}

const load = async () => {
    page.value = 1
    hasMore.value = true
    list.value = []
    await loadMore()
}

const loadMore = async () => {
    if (loading.value || !hasMore.value) return
    loading.value = true
    try {
        const res = await useApiFetch().post('/api/GetMyImageReviews', {
            page: page.value,
            pagesize: 20,
            status: activeStatus.value
        })
        if (res.code === 200) {
            if (res.data.length === 0) {
                hasMore.value = false
            } else {
                list.value.push(...res.data)
                page.value++
            }
        }
    } catch (e) {
        Message.error('加载失败')
    } finally {
        loading.value = false
    }
}

load()
</script>

<style lang="scss" scoped>
.content {
    width: calc(100% - 30px);
    padding: 0 15px;
}

.Tabs {
    display: flex;
    gap: 6px;
    margin-bottom: 10px;
    background: #fff;
    border-radius: 10px;
    padding: 6px;

    .TabItem {
        flex: 1;
        text-align: center;
        padding: 8px 4px;
        border-radius: 6px;
        cursor: pointer;
        font-size: 13px;
        color: #666;
        transition: all 0.2s;

        &:hover { background: #f5f5f5; }
        &.active { background: #00d181; color: #fff; }
    }
}

.RecordCard {
    background: #fff;
    border-radius: 10px;
    padding: 12px;
    margin-bottom: 8px;

    .RecordHeader {
        display: flex;
        align-items: center;
        gap: 8px;
        margin-bottom: 8px;

        .type-tag {
            font-size: 11px;
            background: #e8f5e9;
            color: #2e7d32;
            padding: 2px 6px;
            border-radius: 4px;
        }

        .status-tag {
            font-size: 11px;
            padding: 2px 6px;
            border-radius: 4px;
            &.pending { background: #fff7e6; color: #d46b08; }
            &.approved { background: #e8f5e9; color: #2e7d32; }
            &.rejected { background: #fff1f0; color: #cf1322; }
        }

        .time {
            font-size: 11px;
            color: #999;
            margin-left: auto;
        }
    }

    .ImageCompare {
        display: flex;
        gap: 8px;

        .ImageBox {
            flex: 1;

            .ImageLabel {
                font-size: 11px;
                color: #888;
                margin-bottom: 4px;
            }

            img {
                width: 100%;
                max-height: 100px;
                object-fit: cover;
                border-radius: 6px;
                border: 1px solid #eee;
            }
        }
    }

    .ReviewTime {
        font-size: 11px;
        color: #999;
        margin-top: 6px;
    }
}

.LoadMore {
    margin: 10px 0;
}
</style>