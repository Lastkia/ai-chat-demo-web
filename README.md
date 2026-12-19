# ai-chat

这是基于Vue3开发的 DeepSeek 的本地 RAG 文档问答

## 技术栈

- Vue 3（组合式 API + `<script setup>`）
- Vue Router 5（history 模式、懒加载、全局守卫）
- Pinia 4（组合式 store）
- Vite 8
- TypeScript（`vue-tsc` 做类型检查）
- SCSS（全局变量自动注入）
- Axios（统一封装拦截器）
- pinia-plugin-persistedstate（状态持久化）
- unplugin-auto-import / unplugin-vue-components（免手写 import）
- ESLint 10 + Prettier
- microsoft/fetch-event-source（实现对话）

## 快速开始

```bash
npm install
npm run dev
```

## 可用脚本

- `npm run dev` 启动开发服务器（默认 http://localhost:5173）
- `npm run build` 打包到 `dist/`
- `npm run preview` 本地预览打包产物
- `npm run type-check` 全量类型检查
- `npm run lint` ESLint 检查并自动修复
- `npm run format` Prettier 格式化 `src/`

## 目录结构

```
ai-chat/
├── public/                # 静态资源，构建时原样拷贝
├── src/
│   ├── api/               # 接口定义，按业务模块分文件
│   ├── assets/            # 需要被构建处理的资源（图片、字体）
│   ├── components/        # 可复用组件
│   ├── layouts/
│   │   └── DefaultLayout.vue
│   ├── router/
│   │   ├── index.ts       # createRouter 实例
│   │   ├── routes.ts      # 路由表
│   │   └── guards.ts      # 全局守卫（标题、鉴权）
│   ├── stores/
│   │   ├── index.ts       # createPinia 实例 + 持久化插件
│   │   ├── user.ts        # 用户状态（token、登录、登出）
│   │   └── counter.ts     # 示例 store
│   ├── styles/
│   │   ├── index.scss     # 全局样式与重置
│   │   └── variables.scss # 全局变量（已自动注入）
│   ├── utils/
│   │   └── request.ts    # axios 实例 + 拦截器
│   ├── views/             # 页面级组件
│   ├── App.vue
│   └── main.ts
├── .env                   # 共用环境变量
├── .env.development
├── .env.production
├── tsconfig.json          # 项目引用，指向下面两个
├── tsconfig.app.json     # src 的配置（DOM 环境）
├── tsconfig.node.json    # 构建脚本的配置（Node 环境）
├── vite.config.ts
└── package.json
```

## 约定

**路径别名**：`@` 指向 `src/`，写 `import Foo from '@/components/Foo.vue'`，别用 `../../`。

**环境变量**：只有 `VITE_` 前缀的变量会被打进客户端代码。取值用 `import.meta.env.VITE_API_BASE_URL`。

**开发代理**：`vite.config.ts` 里 `/api` 转发到 `http://localhost:8080`，改成你的后端地址即可，这样开发期不用处理 CORS。

**路由**：在 `src/router/routes.ts` 加条目。需要登录的页面加 `meta: { requiresAuth: true }`，守卫会自动拦截并带上 `redirect`。

**状态**：一个业务模块一个 store 文件。组件里解构 state 要用 `storeToRefs`，否则会丢响应性：

```ts
const store = useCounterStore()
const { count } = storeToRefs(store)   // 保持响应
const { increment } = store            // action 直接取没问题
```

**接口**：在 `src/api/` 按模块建文件，内部调 `@/utils/request`。拦截器已经剥掉外层 `{ code, message, data }`，业务代码里拿到的就是 `data`。响应结构不一致的话改 `request.ts` 的响应拦截器。

**持久化**：给 store 加 `persist: true` 存全部 state，或 `persist: { pick: ['token'] }` 只存指定字段。

## 待办

- [ ] 把 `src/stores/user.ts` 里的 mock 登录换成真实接口
- [ ] 确认 `vite.config.ts` 的代理目标地址
- [ ] 确认 `.env.production` 的 API 地址
