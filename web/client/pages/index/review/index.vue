<template>
    <div class="PageBox">
        <div class="Page">
            <div class="Content">
                <NuxtPage />
            </div>
        </div>
    </div>
</template>

<script setup>
import { Message } from '@arco-design/web-vue';
const route = useRoute()
const UserInfo = useUserInfo()

if (route.path === '/review' || route.path === '/review/') {
    navigateTo('/review/home')
}

UserInfo.init((res) => {
    if (!res) {
        Message.error('请先登录')
        navigateTo('/login')
        return
    }
    const isReviewer = parseInt(res.n_group_id) === 7
    const isAdmin = parseInt(res.n_administrator) >= 1
    if (!isReviewer && !isAdmin) {
        Message.error('权限不足')
        navigateTo('/')
    }
})
</script>

<style lang="scss" scoped>
.PageBox {
    width: calc(100%);
    position: relative;
    background: linear-gradient(135deg, #f5f7fa 0%, #e4e8ec 100%);
}

.Page {
    width: 100%;
    padding: 70px 0px 30px;
    position: relative;
    z-index: 12;
    max-width: 1280px;
    margin: 0 auto;
    display: flex;

    .Content {
        width: calc(100%);
        overflow: hidden;
        overflow-y: auto;
    }
}

@media (max-width: 1024px) {
    .Page .Content {
        width: calc(100% - 20px);
        margin: 0 auto;
    }
}
</style>