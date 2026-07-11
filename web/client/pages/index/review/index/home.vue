<template>
    <div class="ReviewPage">
        <div class="PageTitle">
            <a-page-header title="审核后台" @back="navigateTo('/user/home')">
                <template #back-icon>
                    <icon-left />
                </template>
            </a-page-header>
        </div>

        <div class="Tabs">
            <div :class="['TabItem', { active: activeTab === 'threads' }]" @click="activeTab = 'threads'">
                <icon-file /> 帖子审核
                <span v-if="threadCount > 0" class="badge">{{ threadCount }}</span>
            </div>
            <div :class="['TabItem', { active: activeTab === 'comments' }]" @click="activeTab = 'comments'">
                <icon-message /> 评论审核
                <span v-if="commentCount > 0" class="badge">{{ commentCount }}</span>
            </div>
            <div :class="['TabItem', { active: activeTab === 'images' }]" @click="activeTab = 'images'">
                <icon-image /> 图片审核
                <span v-if="imageCount > 0" class="badge">{{ imageCount }}</span>
            </div>
        </div>

        <!-- 帖子审核 -->
        <div v-if="activeTab === 'threads'" class="ListSection">
            <a-empty v-if="pendingThreads.length === 0 && !loading" description="暂无待审核帖子" />
            <div v-for="item in pendingThreads" :key="item.id" class="ReviewCard">
                <div class="CardHeader">
                    <a-avatar :size="28" :image-url="item.user?.n_avatar || '/public/default-avatar.png'" />
                    <span class="username">{{ item.user?.n_nickname || '未知' }}</span>
                    <span class="time">{{ formatTime(item.n_time) }}</span>
                </div>
                <div class="CardTitle">{{ item.n_name }}</div>
                <div class="CardActions">
                    <a-button type="primary" size="small" @click="approveThread(item.id)">通过</a-button>
                    <a-button type="outline" status="danger" size="small" @click="rejectThread(item.id)">拒绝</a-button>
                </div>
            </div>
            <a-button v-if="pendingThreads.length > 0 && threadPageInfo.hasMore" class="LoadMore" long
                @click="loadThreads" :loading="loading">加载更多</a-button>
        </div>

        <!-- 评论审核 -->
        <div v-if="activeTab === 'comments'" class="ListSection">
            <a-empty v-if="pendingComments.length === 0 && !loading" description="暂无待审核评论" />
            <div v-for="item in pendingComments" :key="item.id" class="ReviewCard">
                <div class="CardHeader">
                    <a-avatar :size="28" :image-url="item.user?.n_avatar || '/public/default-avatar.png'" />
                    <span class="username">{{ item.user?.n_nickname || '未知' }}</span>
                    <span class="time">{{ formatTime(item.n_time) }}</span>
                </div>
                <div class="CardContent">{{ item.n_content }}</div>
                <div v-if="item.thread" class="CardRef">回复帖子：{{ item.thread.n_name }}</div>
                <div class="CardActions">
                    <a-button type="primary" size="small" @click="approveComment(item.id)">通过</a-button>
                    <a-button type="outline" status="danger" size="small" @click="rejectComment(item.id)">拒绝</a-button>
                </div>
            </div>
            <a-button v-if="pendingComments.length > 0 && commentPageInfo.hasMore" class="LoadMore" long
                @click="loadComments" :loading="loading">加载更多</a-button>
        </div>

        <!-- 图片审核 -->
        <div v-if="activeTab === 'images'" class="ListSection">
            <a-empty v-if="pendingImages.length === 0 && !loading" description="暂无待审核图片" />
            <div v-for="item in pendingImages" :key="item.id" class="ReviewCard">
                <div class="CardHeader">
                    <a-avatar :size="28" :image-url="item.user?.n_avatar || '/public/default-avatar.png'" />
                    <span class="username">{{ item.user?.n_nickname || '未知' }}</span>
                    <span class="time">{{ formatTime(item.n_time) }}</span>
                    <span class="type-tag">{{ item.n_type === 'avatar' ? '头像' : '背景图' }}</span>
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
                <div class="CardActions">
                    <a-button type="primary" size="small" @click="approveImage(item.id)">通过</a-button>
                    <a-button type="outline" status="danger" size="small" @click="rejectImage(item.id)">拒绝</a-button>
                </div>
            </div>
            <a-button v-if="pendingImages.length > 0 && imagePageInfo.hasMore" class="LoadMore" long
                @click="loadImages" :loading="loading">加载更多</a-button>
        </div>
    </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { Message } from '@arco-design/web-vue';

const activeTab = ref('threads')
const loading = ref(false)

const pendingThreads = ref([])
const threadPageInfo = ref({ page: 1, hasMore: true })
const threadCount = ref(0)

const pendingComments = ref([])
const commentPageInfo = ref({ page: 1, hasMore: true })
const commentCount = ref(0)

const pendingImages = ref([])
const imagePageInfo = ref({ page: 1, hasMore: true })
const imageCount = ref(0)

const formatTime = (time) => {
    if (!time) return ''
    const d = new Date(time)
    const now = new Date()
    const diff = now - d
    if (diff < 60000) return '刚刚'
    if (diff < 3600000) return Math.floor(diff / 60000) + '分钟前'
    if (diff < 86400000) return Math.floor(diff / 3600000) + '小时前'
    return d.toLocaleDateString('zh-CN')
}

const loadThreads = async () => {
    if (loading.value || !threadPageInfo.value.hasMore) return
    loading.value = true
    try {
        const res = await useApiFetch().post('/api/reviewer/GetPendingThreads', {
            page: threadPageInfo.value.page,
            pagesize: 20
        })
        if (res.code === 200) {
            if (res.data.length === 0) {
                threadPageInfo.value.hasMore = false
            } else {
                pendingThreads.value.push(...res.data)
                threadPageInfo.value.page++
                threadCount.value = res.total || pendingThreads.value.length
            }
        }
    } catch (e) {
        Message.error('加载失败')
    } finally {
        loading.value = false
    }
}

const loadComments = async () => {
    if (loading.value || !commentPageInfo.value.hasMore) return
    loading.value = true
    try {
        const res = await useApiFetch().post('/api/reviewer/GetPendingComments', {
            page: commentPageInfo.value.page,
            pagesize: 20
        })
        if (res.code === 200) {
            if (res.data.length === 0) {
                commentPageInfo.value.hasMore = false
            } else {
                pendingComments.value.push(...res.data)
                commentPageInfo.value.page++
                commentCount.value = res.total || pendingComments.value.length
            }
        }
    } catch (e) {
        Message.error('加载失败')
    } finally {
        loading.value = false
    }
}

const loadImages = async () => {
    if (loading.value || !imagePageInfo.value.hasMore) return
    loading.value = true
    try {
        const res = await useApiFetch().post('/api/reviewer/GetPendingImageReviews', {
            page: imagePageInfo.value.page,
            pagesize: 20
        })
        if (res.code === 200) {
            if (res.data.length === 0) {
                imagePageInfo.value.hasMore = false
            } else {
                pendingImages.value.push(...res.data)
                imagePageInfo.value.page++
                imageCount.value = res.total || pendingImages.value.length
            }
        }
    } catch (e) {
        Message.error('加载失败')
    } finally {
        loading.value = false
    }
}

const approveThread = async (id) => {
    const res = await useApiFetch().post('/api/reviewer/ReviewThread', { id, status: 1 })
    if (res.code === 200) {
        Message.success('已通过')
        pendingThreads.value = pendingThreads.value.filter(i => i.id !== id)
        threadCount.value = Math.max(0, threadCount.value - 1)
    } else {
        Message.error(res.msg || '操作失败')
    }
}

const rejectThread = async (id) => {
    const res = await useApiFetch().post('/api/reviewer/ReviewThread', { id, status: 2 })
    if (res.code === 200) {
        Message.success('已拒绝')
        pendingThreads.value = pendingThreads.value.filter(i => i.id !== id)
        threadCount.value = Math.max(0, threadCount.value - 1)
    } else {
        Message.error(res.msg || '操作失败')
    }
}

const approveComment = async (id) => {
    const res = await useApiFetch().post('/api/reviewer/ReviewComment', { id, status: 1 })
    if (res.code === 200) {
        Message.success('已通过')
        pendingComments.value = pendingComments.value.filter(i => i.id !== id)
        commentCount.value = Math.max(0, commentCount.value - 1)
    } else {
        Message.error(res.msg || '操作失败')
    }
}

const rejectComment = async (id) => {
    const res = await useApiFetch().post('/api/reviewer/ReviewComment', { id, status: 2 })
    if (res.code === 200) {
        Message.success('已拒绝')
        pendingComments.value = pendingComments.value.filter(i => i.id !== id)
        commentCount.value = Math.max(0, commentCount.value - 1)
    } else {
        Message.error(res.msg || '操作失败')
    }
}

const approveImage = async (id) => {
    const res = await useApiFetch().post('/api/reviewer/ApproveImageReview', { id })
    if (res.code === 200) {
        Message.success('已通过')
        pendingImages.value = pendingImages.value.filter(i => i.id !== id)
        imageCount.value = Math.max(0, imageCount.value - 1)
    } else {
        Message.error(res.msg || '操作失败')
    }
}

const rejectImage = async (id) => {
    const res = await useApiFetch().post('/api/reviewer/RejectImageReview', { id })
    if (res.code === 200) {
        Message.success('已拒绝')
        pendingImages.value = pendingImages.value.filter(i => i.id !== id)
        imageCount.value = Math.max(0, imageCount.value - 1)
    } else {
        Message.error(res.msg || '操作失败')
    }
}

onMounted(() => {
    loadThreads()
    loadComments()
    loadImages()
})
</script>

<style lang="scss" scoped>
.ReviewPage {
    width: calc(100% - 30px);
    max-width: 800px;
    margin: 0 auto;
    padding: 0 15px;
}

.PageTitle {
    background: #fff;
    border-radius: 12px;
    margin-bottom: 10px;
}

.Tabs {
    display: flex;
    gap: 8px;
    margin-bottom: 10px;
    background: #fff;
    border-radius: 12px;
    padding: 8px;

    .TabItem {
        flex: 1;
        text-align: center;
        padding: 10px 8px;
        border-radius: 8px;
        cursor: pointer;
        font-size: 14px;
        color: #666;
        transition: all 0.2s;
        position: relative;

        &:hover {
            background: #f5f5f5;
        }

        &.active {
            background: #00d181;
            color: #fff;
        }

        .badge {
            position: absolute;
            top: 2px;
            right: 2px;
            background: #f56c6c;
            color: #fff;
            font-size: 11px;
            min-width: 18px;
            height: 18px;
            line-height: 18px;
            text-align: center;
            border-radius: 9px;
            padding: 0 5px;
        }
    }
}

.ListSection {
    min-height: 200px;
}

.ReviewCard {
    background: #fff;
    border-radius: 12px;
    padding: 14px;
    margin-bottom: 8px;

    .CardHeader {
        display: flex;
        align-items: center;
        gap: 8px;
        margin-bottom: 8px;

        .username {
            font-size: 13px;
            color: #333;
            font-weight: 500;
        }

        .time {
            font-size: 11px;
            color: #999;
            margin-left: auto;
        }

        .type-tag {
            font-size: 11px;
            background: #e8f5e9;
            color: #2e7d32;
            padding: 2px 6px;
            border-radius: 4px;
        }
    }

    .CardTitle {
        font-size: 15px;
        color: #222;
        font-weight: 600;
        margin-bottom: 8px;
    }

    .CardContent {
        font-size: 13px;
        color: #555;
        margin-bottom: 6px;
        line-height: 1.5;
    }

    .CardRef {
        font-size: 12px;
        color: #888;
        margin-bottom: 6px;
    }

    .CardActions {
        display: flex;
        gap: 10px;
        margin-top: 8px;
    }

    .ImageCompare {
        display: flex;
        gap: 10px;
        margin: 8px 0;

        .ImageBox {
            flex: 1;

            .ImageLabel {
                font-size: 11px;
                color: #888;
                margin-bottom: 4px;
            }

            img {
                width: 100%;
                max-height: 120px;
                object-fit: cover;
                border-radius: 8px;
                border: 1px solid #eee;
            }
        }
    }
}

.LoadMore {
    margin-top: 10px;
}

@media (max-width: 767px) {
    .ReviewPage {
        width: calc(100% - 12px);
        padding: 0 6px;
    }

    .Tabs {
        padding: 6px;
        gap: 4px;

        .TabItem {
            font-size: 12px;
            padding: 8px 4px;
        }
    }

    .ReviewCard {
        padding: 10px;
    }
}
</style>