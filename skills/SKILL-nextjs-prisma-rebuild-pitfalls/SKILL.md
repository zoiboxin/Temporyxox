---
name: nextjs-prisma-rebuild-pitfalls
description: 在此沙箱中用 Next.js 16 + Prisma(SQLite) 全量重建/新建全栈应用时的踩坑清单：schema 关系反向字段、include+select 冲突、useData URL 不稳定导致无限请求、React Compiler lint 规则（effect 内同步 setState、渲染期创建组件）。适用于"重写/重建项目、新做管理系统"类任务。
---

# Next.js 16 + Prisma 全栈重建：踩坑记录

在此沙箱重建整个应用（删旧代码 → 新 schema → seed → API → UI → 浏览器验证）时按此清单规避已踩过的坑。

## 1. Prisma schema：每个关系字段必须有反向关系
- 只写标量外键（如 `authorId String?`）而不声明关系字段（`author User? @relation(...)`）时，生成的 client 里该 include/select 会不存在 → 运行时 PrismaClientValidationError，且 TS 报错一大片（"does not exist in type XxxInclude"）。
- 双向都要加：关系模型上加 `@relation("命名关系", fields:[fk], references:[id])`，对方模型上加反向数组字段并用同名关系名（如 User 上 `discussions Discussion[] @relation("DiscussionAuthor")`）。
- 改完必须 `npx prisma db push --accept-data-loss && npx prisma generate`，再重启 dev server（旧进程内存里是旧 client）。

## 2. include 与 select 不能同时用于同一关系
- `project: { select: {...}, include: { stages: true } }` → 运行时错误 "Please either use `include` or `select`, but not both"。
- 改法：全部塞进 `select`（关系也在 select 里写 `{ orderBy }` 等子查询）。
- 定位这类 500：错误体在响应里是空的，但 dev.log 里有完整 invocation + 尾部一句话错误；`grep -A80 PrismaClientValidationError dev.log | tail` 查看。

## 3. useData/fetch 的 URL 必须稳定，否则无限请求循环
- URL 里嵌 `new Date().toISOString()`（每次渲染毫秒不同）→ useEffect 依赖 path 变化 → refetch → setState → 再渲染 → 死循环，会瞬间打满服务器甚至把它压垮。
- 所有日期参数用 `useMemo(..., [])`（每次挂载算一次）或由稳定的 state（如 cursor 月份）派生。
- 症状识别：dev.log 中同一接口每秒多条、`from` 参数毫秒位每次不同。

## 4. Next 16（React Compiler lint）三大规则
- effect 里同步调用 setState 直接报错（react-hooks/set-state-in-effect）。改法：把"清空/重置"类 setState 挪进 setTimeout/async 回调里；或用 `useRef` 做一次性标记；或初始值用 `useState(() => 派生)` + 渲染期回退（`const activeId = picked ?? list?.[0]?.id`）。
- 渲染期定义大写组件（如 `const Th = () => <th/>`）报 react-hooks/static-components。改法：改成小写渲染函数 `const th = (...) => <th/>` 以 `{th(...)}` 使用。
- "Existing memoization could not be preserved"：删掉该处 useMemo 让编译器自动记忆化即可。

## 5. 其他已踩坑
- Next 16 路由 `params` 是 Promise：`export async function GET(req, { params }) { const { id } = await params; }`；页面组件用 `useParams()` 更省事。
- 列表 API 若剥离大字段（如 dataUrl），前端 grid 不要再 `<img src={dataUrl ?? ""}/>`——空字符串 src 会触发浏览器整页重取的 console error；改为占位卡片，详情弹层再拉完整数据。
- Radix Dialog/Sheet 内容必须含 DialogTitle/SheetTitle（可用 `className="sr-only"`），否则 a11y console error 使 dev 角标常驻。
- 端口占用：旧 dev server 存活时 `kill PID` 可能不够，用 `pkill -9 -f "next dev"` 后重启。
- 快速验证全量 API：`for ep in ...; do curl -s -o /dev/null -w "%{http_code}" host/api/$ep; done` 一轮列出所有非 200。

## 6. 推荐重建顺序（本沙箱单 turn 可完成）
1) 删旧域代码（保留 shadcn ui kit、lib/db、hooks、globals.css）→ 2) 新 schema + push → 3) seed（相对日期造逾期/本周数据）→ 4) lib(session/helpers) → 5) 全部 API → 6) `npx tsc --noEmit` 清零 → 7) UI 组件与页面 → 8) 再 tsc + eslint → 9) 启动 dev + agent-browser 逐页验证（snapshot 文本断言为主、截图为辅，控制图片读取预算）→ 10) API 级端到端用例（表单提交→建任务、timer→TimeEntry）补 UI 不易自动化的流程。
