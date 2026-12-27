# 新港城 - 2D网页游戏

## 项目概述
一款以唐代文物为主题的2D网页游戏，包含账号系统、挖宝鉴定、回合制对战、交易市场、银行系统和管理员后台。UI采用苹果iOS风格设计。

## 本轮需求
- 账号系统：注册选动物角色、登录、自定义技能提交审核
- 挖宝系统：随机获得宝物，消耗8唐币进行文物鉴定
- 鉴定系统：随机概率0-100，失败文物碎掉价值归零，成功作为法宝使用
- 对战系统：10x10棋盘，骰子回合制，4人对战/1V1/机器人，火/云/墙障碍物，技能系统
- 银行系统：存款、借贷、利息、龙眼/唐币兑换
- 交易系统：玩家间文物/法宝交易
- 管理员后台：内置管理员账号（用户名 Admin、密码 12345678）在普通登录页登录，登录后自动进入管理后台；支持技能审核、用户管理（含添加用户：用户名/密码/动物初始角色/初始唐币）、封号/解封、删除用户账号、文物管理（删除任意文物含市场/背包中的、直接将文物上架市场）、发放奖励（唐币/指定文物）
- 个人中心：玩家可自助注销账户（二次确认，注销后清理账号数据并退出登录）
- 聊天系统：玩家私聊（会话列表 + 未读计数 + 消息记录），手机端列表/对话切换，电脑端双栏，短轮询刷新；新消息页内横幅 + 浏览器通知、离线补提醒、在线状态与未读角标
- 自定义 ID 与头像：users.user_name（1–16 位汉字/字母/数字/下划线，不区分大小写唯一，不能用 Admin 及保留字，注册可填或自动生成 user_八位）、users.avatar（内置头像 preset:<key>:<bg> 或 256×256/200KB 内 data URL，null 回退动物角色）；全局展示统一头像 + @自定义 ID 为主、用户名副信息
- 管理员全员好友：Admin 与全部玩家自动建立 friendships.is_system 系统好友（已有回填、新用户注册/管理员创建时自动建立），双方好友列表可见且不可删除，不影响正常聊天和普通好友流程
- 好友系统：搜索用户、发送好友申请、接受/拒绝申请、好友列表、发消息入口、删除好友
- 封号与注销：被封用户无法登录和调用业务接口；管理员可删除普通用户账号（级联清理聊天/好友/背包等数据）
- iOS风格UI，2D游戏

## 设计规范

### 场景约束
- 产品定位：玩家用动物角色在唐代世界挖宝、鉴宝、对战，用起来像精致的iOS游戏App，而不是又一个简陋的网页游戏
- 应用类型：消费类游戏应用；判定理由：游戏娱乐属性，卡片式内容，丰富视觉反馈
- 使用者与场合：休闲玩家，随时可以玩一把
- 视觉主角：文物法宝卡片和对战棋盘
- 信息密度：中等，游戏界面信息丰富但不拥挤
- 页面结构：chrome 材质顶栏 + 悬浮胶囊 Dock（移动端/电脑端均悬浮，电脑端居中限宽 440px）；选择理由：游戏类应用适合底部 Dock 切换主功能，遵循 Apple Human Interface Guidelines
- 工作面板：无
- 用户风格原话：整个游戏是2D游戏，并且UI风格是苹果iOS的风格
- 应用身份：展示；理由：游戏需要品牌识别度，顶部展示游戏名称

### 视觉方向：Apple Liquid Glass 原生材质
（方向名是内部代号，不得出现在任何界面文案里）

| 项 | 取值 | 用途 | 出处 |
|---|---|---|---|
| 背景 | 浅色 grouped background / 深色 system background（token: `--background`） | 页面底色 | Apple HIG |
| 正文 | 浅色近黑 / 深色近白（`--foreground`，对比度 ≥ 4.5:1） | 正文与标题 | Apple HIG |
| 主色 | `--primary`：浅色 iOS 蓝深阶、深色亮蓝；`--primary-foreground` 保证按钮对比度 | 主操作、选中、Dock 选中态、链接 | iOS system blue |
| 强调色 | `--warning` / `--coin-color` | 唐币、龙眼、珍贵物品；`--success` 成功、`--destructive` 危险 | iOS 语义色 |
| 边框 | `--border` / `--input` / `--sys-hairline` | 卡片细边、输入框、材质内描边 | Apple HIG |
| 语义色 | 成功 `--success` / 警告 `--warning` / 失败 `--destructive` / 品质 `--rarity-*` | 状态标签、品质 | iOS 语义色 + 游戏品质色 |
| 字体 | `-apple-system, BlinkMacSystemFont, "SF Pro Text", "SF Pro Display", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif` | 全局系统字体栈，正文 17px / 副标题 15px / 说明 13px / 标题 20/22/28px | Apple HIG SF 字阶 |
| 圆角 | `--radius-sm 10px / md 14px / lg 15px / xl 20px / 2xl 24px`，`--radius-glass 15px`、`--radius-badge 24px`、`--radius-group 16px / inner 13px` | 控件、卡片、弹窗、徽标（不再滥用 28–32px 大圆角） | Apple HIG + Landmarks 示例 |
| 材质 | regular（18px 模糊+180% 饱和，alpha 0.56，用于卡片/浮层/工具条）；clear（14px 仅用于头图等丰富背景并有遮罩保护）；thick（28px 用于弹窗，alpha 0.64）；chrome（24px 用于顶栏、20px 用于 Dock，alpha 0.42/0.52，随滚动边缘强度连续变化）；遮罩 blur 10px 并压暗；卡片与列表组同样使用 regular 玻璃透出背景，嵌套卡片降为低透明内嵌底；同组玻璃用 `.glass-group` 共享一层模糊，组内分隔用 `.glass-divider` | 三层层级 | Apple Liquid Glass Landmarks |
| 图标 | `SfIcon` 内联 SVG，圆角端点、stroke 1.8、尺寸 17/20/24；玻璃上的图标与文字 `.medium` 字重，图标与标签间距 6–8 | 全应用统一图标，不使用 emoji/lucide/外链图标 | SF Symbols 风格 |
| 动效 | 时长 `--duration-fast 150ms / base 300ms / slow 400ms`，曲线 `--ease-ios`；仅位移+淡入/缩放 0.97，无无限循环 | 交互反馈 | Apple HIG |
| 配图风格 | 无配图，游戏内图形用 SVG/CSS/SfIcon 绘制 | 不需要配图填无 | 无 |

### 间距
- 8pt 网格 token：`--space-1 4px / 2 8px / 3 12px / 4 16px / 5 24px / 6 32px / 7 40px / 8 48px`
- Landmarks 对齐尺度：`--space-regular 14px`（常规间距）、`--space-hidden 16px`（隐藏四周间距与桌面区块间距）、`--space-content-indent 26px`（桌面内容左缩进）、`--space-safe 30px`（安全区边距）、`--badge-size 52px / --radius-badge 24px`（悬浮徽标）、`--header-h 60px`
- 页面内边距 14/16px（移动端）/ 16px + 26px 左右（电脑端）；卡片内边距 16px；列表行最小高度 44px
- 元素间距 8 / 12 / 14 / 16px；列表项间距 12px

### 页面实现约束
- 颜色、间距、圆角、阴影、透明度、字阶、动效只能使用 `client/src/tailwind-theme.css` 的 CSS 变量与 `client/src/index.css` 的 `.ios-*` 全局类，禁止写死色值或散落任意 px
- 三层视觉权重：控制层（Dock、顶栏按钮、主操作 50px 高）> 辅助层（提示、标签、次要按钮 36–44px）> 内容层（卡片、列表、棋盘、背包网格最安静）
- 字体使用系统字体栈；正文 17px / 副标题 15px / 说明 13px / 标题 20/22/28px；金额与点数必须 `.tnum`；页面主标题 `.font-display`
- 图标统一使用 `@client/src/components/icons/SfIcon`（`name` 为 kebab-case，尺寸 20/24/28，stroke 1.8），禁止使用 emoji、lucide-react 或外链图标字体；替换页面中 🏺 等装饰 emoji
- 控件尺寸：按钮分两级——普通操作用 `.ios-button-secondary` / `glass-control`（中透明度玻璃胶囊，44px 高、胶囊圆角、内边距 16px）；单个一屏主操作用 `.ios-button-primary` / `.ios-button-prominent`（带主色填色的 prominent 胶囊，50px 高，一屏只保留一个，不要把多个按钮都做成亮蓝块）；输入框 `.ios-input` / `Input` 46px 高、圆角 14px、内边距 16px；列表行 `.ios-list-row` 最小 44px；开关使用 `Switch` iOS 胶囊
- 头图与英雄区：头图延伸到顶栏下方（Layout 顶栏用 `.glass-header.glass-header-fixed` 固定并叠在其上，独立页面顶栏保持 sticky；滚动时 top 边缘玻璃强度从 soft 连续过渡到 hard）；首页英雄区约半屏高（`height: clamp(280px, 50svh, 460px)`，最小 260px），过度下拉拉伸、向上滚动收起，滚动用 requestAnimationFrame + CSS 变量/transform 驱动，不用每帧 setState；头图上叠文字必须加 `.readability-scrim`（底部 black 0.8 到中上部透明的线性渐变遮罩，圆角与容器一致）
- 悬浮徽标：52px 徽标用 `.glass-badge-52`（`--badge-size` + `--radius-badge` 24px）；头图上的玻璃胶囊用 `.hero-chip`（白色文字 + 深色玻璃底）
- 形变动效：Dock 选中指示器 `.dock-indicator` 与分段控件滑块 `.ios-segment-thumb` 用共享形变过渡（transform/width，`--ease-spring`）；弹窗开关用缩放+位移融合动画；`prefers-reduced-motion` 下取消形变与过渡
- 弹窗定位：所有 Dialog / AlertDialog 经 Portal 挂到 `document.body`，外层 `.dialog-viewport`（position: fixed; inset: 0; flex 居中，四周 24px 并含 `env(safe-area-inset-*)`）包裹遮罩与弹窗；弹窗本体不用 translate 定位，`max-h-[min(85dvh,900px)]` + `overflow-y-auto overscroll-contain` 内滚；手机端（<640px）视口 `align-items: flex-end` 为底部上滑面板并保留顶部间距；动画只能改 scale/translateY，禁止再叠加 `translate(-50%,-50%)`；Dialog 默认 `modal={false}`，背景可滚动而弹窗固定在视口不动
- 布局高度统一用 `100dvh` / `min-h-dvh`（不用 100vh / min-h-screen），固定顶栏页面用 `.page-main` 的 padding-top 占位，独立页面顶栏用 sticky 留在文档流
- 材质：卡片、控件与浮层统一使用 Liquid Glass（`.glass` `.glass-card` `.bg-card` `.surface-card` `.ios-list-group` `.glass-control` `.glass-thick` `.glass-chrome` `.glass-pill` `.glass-group`），由 backdrop blur+saturate（顶栏 24px、Dock 20px、弹窗/遮罩 28px/10px、卡片 18px）与 rim 内描边、顶部 specular 高光、边缘折射 box-shadow 组成；`backdrop-filter` 直接加在元素自身上（元素自身或伪元素皆需避免影响 fixed 子元素），不得再用高不透明底色覆盖；嵌套 `.bg-card` 自动降为无模糊低透明内嵌材质，移动端卡片 16px；`@supports not (backdrop-filter)` 只做真实降级，`prefers-reduced-transparency` 仅在用户系统开启时生效
- regular 与 clear 严格区分：regular 用于导航、卡片、弹窗、工具条；clear（`.glass-clear`）仅用于图像/背景特别丰富区域或沉浸式查看，且必须保证文字对比度；弹窗用 thick、顶栏/Dock 用 chrome
- 同心圆角：卡片/列表组外层 `--radius-concentric-lg`(28px) 配 16px 内边距，内层控件 `--radius-md`(12px)；弹窗外层 `--radius-concentric-xl`(32px) 配 20px 内边距，内层 12px；分段控件/胶囊组外层 `--radius-group`(16px) 配 3px 内边距，内层 `--radius-group-inner`(13px)
- 成组控制：顶栏左右控制组、底部 Dock、分段控件、对战操作区使用一颗胶囊玻璃组，组内用 `.glass-divider` 半透明亮线分隔，不要每颗按钮各自浮一张卡片
- 深浅色：完整支持 `prefers-color-scheme`，由 `ThemeProvider` 写入 `data-theme=system|light|dark` 并持久化；个人中心「外观」设置使用 `SegmentedControl` 保留；浅/深两套玻璃 rim、高光、折射与自适应 brightness 都不得发灰发脏
- 无障碍：响应 `prefers-reduced-transparency`（实色/高不透明度 + 关闭折射与模糊）、`prefers-contrast: more`（加深 rim 与文字）、`prefers-reduced-motion`（关闭光泽位移与弹性动画）、`forced-colors`；焦点 ring 全局可见；触控目标 ≥44px；表单错误用 `.ios-error` + `SfIcon name="alert-circle"` 同时给图标与文字；弹窗 Esc 关闭由 Radix Dialog 提供
- 动效遵循 iOS 弹性曲线（`--ease-spring`/`--ease-glass`，临界阻尼），列表错峰淡入（`.rise` / `.ios-stagger`），按压缩放 0.97；悬停光泽仅电脑端 hover 沿边缘游走，按压高光向中心收紧，不做彩虹流光、旋转与无限循环动画
- 兼容降级：`@supports not (backdrop-filter)` 时所有玻璃类降为 `--glass-fallback-bg` 高不透明度实色并移除模糊；性能上避免同区域多层 backdrop-filter，移动端使用 `--glass-mobile-card-blur`/`--glass-mobile-control-blur`
- 用户展示统一规则：所有用户条目使用 `UserAvatar`（真实头像 + 在线点），文案以 `formatUserHandle`（@自定义 ID）为主、登录用户名 `username` 为副信息
- 圆角只用 `--radius-*` 派生的几档，一个页面不超过 3 种；内容卡片与列表组用 `--radius-glass`(15px)，弹窗用 `--radius-concentric-xl`(24px)，胶囊按钮用 `rounded-full`，徽标用 `--radius-badge`(24px)
- 内容层卡片（`.glass-card` / `.surface-card` / `.bg-card` / `.ios-list-group`）使用 regular 玻璃（18px 模糊 + 半透明底），背景光晕必须能透出；相邻玻璃控件放进同一个 `.glass-group` 共享模糊，嵌套卡片不再叠模糊，避免层层嵌套模糊
- 底部悬浮胶囊 Dock 是游戏主入口（首页、挖宝、对战、市场、聊天、我的），不承载聊天角标以外的入口；`Layout` 的 main 用 `.page-main` 预留底部安全间距
- 游戏货币为"唐币"（最小单位），高面额单位为"龙眼"（1 龙眼 = 10 唐币）；数据库以 users.coins 唐币总值为单一真相，展示层用 shared/currency.ts 的 formatCoinBalance 与 CoinBalance 组件统一显示；奖励/借贷/对战奖金/市场交易仍以唐币结算
- 文物品质分级：普通、稀有、史诗、传说，使用 `.rarity-common/rare/epic/legendary` + `.rarity-panel/.rarity-badge/.rarity-icon` 的 token 色，不再在页面中拼 inline hex
- 页面错误文案使用共享 `getApiErrorMessage`；不得改动任何玩法逻辑、接口路径、请求/响应字段或数据结构

### 响应式布局
- 断点：`md`（768px）为电脑端 / 手机端分界；手机端默认样式，电脑端用 `md:` 前缀覆盖
- 布局容器：Layout 顶栏、主内容、底部 Tab 在手机端 `max-w-lg`，电脑端 `md:max-w-5xl`
- 背包界面：72 格网格（`grid-cols-4 md:grid-cols-9`）；手机端 4 列 × 18 行，电脑端 9 列 × 8 行；点击格子用 Dialog 查看详情并鉴定
- 聊天界面：手机端列表/对话二选一切换（对话带返回按钮），电脑端卡片内双栏（会话列表 280px + 消息区），消息区内部滚动；会话列表与当前对话均 3s 短轮询；会话列表、聊天页顶部、好友列表、搜索结果均展示绿/灰在线点与在线/离线描述
- 好友界面：手机单列（搜索、申请、我的好友），电脑端 `md:grid md:grid-cols-2` 左右两列
- 其他页面：桌面端采用多列布局（首页入口 3 列、市场/银行/个人中心/管理后台双列、对战棋盘与玩家信息左右分栏），手机端保持单列可正常操作
- 不出现横向滚动，390px 宽下所有页面正常显示

### 配图清单
- 无（游戏内图形用SVG/CSS绘制）

## 技术架构

### 数据模型
- users: 玩家账号（username 登录名、user_name 自定义 ID、avatar 头像、动物角色、唐币余额、技能审核状态、isAdmin 管理员标记、isBanned 封禁标记、last_active_at 在线心跳时间）；user_name 非空且 `users_user_name_lower_key` 大小写不敏感唯一
- items: 文物/法宝物品（名称、描述、品质、基础价值、类型）
- inventory: 玩家背包（用户ID、物品ID、数量、是否已鉴定）
- skills: 技能（名称、描述、伤害、消耗、类型、审核状态、创建者）
- battles: 对战记录（4人/1V1、房间号 room_code、mode: pvp/duel、4人位、棋盘状态、回合、结果 winner_id）
- market_listings: 交易市场挂单（卖家、物品、价格、状态）
- bank_records: 银行记录（存款、借贷、利息）
- dig_logs: 挖宝记录
- chat_messages: 私聊消息（sender_id、receiver_id、content、is_read、notified 是否已提醒、offline 发送时对方是否离线）
- friendships: 好友关系（requester_id、addressee_id、status: pending/accepted/rejected、is_system 管理员系统好友标识）

### 模块划分
- auth 模块：注册、登录、JWT认证（统一鉴权入口 AuthService.authenticate，含封禁检查）、管理员账号登录、自定义 ID 查询（GET /api/auth/check-user-name）、资料更新（PATCH /api/auth/profile）、注册/管理员创建用户时自动建立 Admin 系统好友
- game 模块：挖宝、鉴定、背包
- battle 模块：4人混战与 1V1 对决（/api/battle/*）：create（4人匹配）、duel/match（自动匹配或创建等待房间）、duel/room（创建房间）、duel/join（房间号加入）、duel/robot（机器人即时开局）、move/skill、list、get:id
- market 模块：交易市场
- bank 模块：银行存取款、借贷、龙眼/唐币兑换（POST /api/bank/exchange，事务内校验余额并记 bank_transactions，固定 10:1 无手续费）
- chat 模块：会话列表、消息记录与发送、在线心跳、未提醒通知拉取（/api/chat/*；heartbeat 刷新 users.last_active_at，notifications 事务内原子标记 notified 并返回待提醒消息、offlineCount、unreadTotal）
- friends 模块：搜索用户（@开头优先自定义 ID，同时匹配用户名）、好友申请与处理、好友列表（含 isSystem）、删除好友（系统好友返回 403「管理员好友无法删除」）（/api/friends/*）
- admin 模块：普通玩家令牌 + isAdmin 校验（/api/admin/*）、技能审核、用户管理、封号/解封、删除账号、文物管理、发放奖励

### 管理员与封禁约定
- 内置管理员账号：users 表中 username=Admin、isAdmin=true 的账号（密码 12345678），不再有独立管理员登录页/接口
- 管理员在普通登录页登录，前端根据 user.isAdmin 自动跳转 /admin；/admin 路由仅 isAdmin 用户可进，否则重定向首页；普通玩家令牌调用 /api/admin/* 返回 403
- 注册时禁止使用与 admin 同名的用户名（大小写不敏感）
- 中文名字规则：用户名 2–16 个字符、自定义 ID 1–16 个字符，允许汉字、字母、数字、下划线，不允许空格与标点/表情；注册、管理员创建用户、修改 ID、忘记密码申请/重置统一先去除前后空格并把全角字母/数字/下划线/@ 归一化为半角，再按 `Array.from` 字符数校验；登录同样 trim + 全角转半角，并按 `lower(btrim(username))` 不区分大小写查询。中文重名按 `lower()` 唯一索引拦截并提示「该用户名已被占用」/「该 ID 已被占用」；共享规则在 `shared/user.ts`
- 用户名唯一性：注册/管理员创建用户时先归一化再按 `lower(btrim(username))` 不区分大小写查重，重复返回 409「该用户名已被占用」，并捕获 PG 23505 转为同一 409；数据库有唯一索引 `users_username_lower_trim_key ON users (lower(btrim(username)))` 防并发重名；公开接口 `GET /api/auth/check-username?username=` 返回 `{ available, message }`，注册页在输入框失焦/提交时校验并在输入框下方与内联错误区展示「该用户名已被占用」，未通过不提交
- 被封禁用户（users.is_banned=true）无法登录，且既有令牌调用任何业务接口都会返回 401「账号已被封禁，请联系管理员」
- 删除用户（管理员删除 / 玩家自助注销）走 AuthService.deleteUserAccount 事务：先置空 battles 的玩家/胜者引用、market_listings.buyer_id、skills.creator_id，再删除 users（聊天、好友、背包、借贷、挂单等外键级联删除）；管理员账号不可被删除、封禁或注销；应用 PG 的 users 与 battles 必须对 authenticated 角色开放 DELETE 策略，否则删除影响 0 行仍返回 200
- 文物管理基于 inventory 表（含市场挂单）：删除 inventory 行会级联删除其市场挂单；上架仅允许已鉴定且未损毁且无在售挂单的文物，sellerId 为该文物持有者
- 货币与挂单价格边界：`shared/currency.ts` 导出 `MAX_COIN_AMOUNT = 2147483647` 与 `isValidCoinAmount`（安全整数且 1–int4 上限）；市集/管理员上架价格、银行存取借贷还款、管理员调币统一校验，非法返回 400；前端价格输入设置 `max` 并在提交前校验，避免超大数或小数写 integer 列触发 22P02 500
- 发放奖励：可同时发放唐币（写入 users.coins）和指定文物模板（按数量逐件插入 inventory，直接为已鉴定状态、价值等于模板基础价值）
- 管理员添加用户（POST /api/admin/users）：AuthService.createUserByAdmin 校验用户名 2–16 个字符（汉字、字母、数字、下划线）与可选自定义 ID 1–16 个字符（同样规则），先归一化并去重（不区分大小写），禁止 admin（任意大小写）；密码 ≥4 字符、动物角色合法、初始唐币 0–100000000 整数；重复返回 409、格式错误返回 400；新用户带默认已审核技能，可直接登录
- 管理员修复文物：POST /api/admin/items/:id/repair（单件）与 POST /api/admin/items/repair（{ inventoryIds } 批量），仅管理员可用，普通玩家返回 403「仅管理员可修复文物」；事务内把已损毁文物恢复为 isDestroyed=false、isIdentified=false、identifiedValue=模板 baseValue，持有者不变，不扣唐币/龙眼、不产生银行流水；已上架或已售出（market_listings active/sold）不可修复返回 400「已上架或已售出的文物不可修复」，已修复再次修复返回 400「该文物无需修复」；批量原子校验失败整批回滚，成功返回 { success, repairedCount, message: '已修复 N 件文物' }。玩家背包损毁文物弹窗展示「已损毁 · 价值 0 唐币」与不可鉴定提示，无修复入口
- 退改密码（所有登录用户含 Admin）：POST /api/auth/change-password（鉴权，仅改当前令牌用户自己，忽略 body 中 username），校验旧密码（错→400「旧密码不正确」）、新密码 ≥4 且 ≤100 位、新旧相同→400「新密码不能与旧密码相同」；更新 users.password_hash 后以新哈希重新签发 token 返回，前端 AuthContext.changePassword 无缝替换本地令牌保持登录，其他设备旧令牌因指纹失效返 401；前端共用组件 ChangePasswordDialog（旧密码/新密码/确认新密码），个人中心「修改密码」入口 + 管理后台顶栏「修改密码」入口，成功提示「密码修改成功，下次请用新密码登录」
- 忘记密码：表 password_reset_requests（user_id FK 级联、username、pickup_code、note、status: pending/approved/rejected/completed、reject_reason、reviewed_at）。提交申请/重置用户名支持中文并做 trim + 全角转半角归一化，按大小写不敏感查询用户。公开接口 POST /api/auth/password-reset/request（校验用户名格式与用户存在、非管理员、取件码 ^[A-Za-z0-9]{4,8}$（也做全角转半角/去空格）、同用户无 pending 申请否则 409）与 POST /api/auth/password-reset/complete（取最新一条申请：取件码不符「取件码不正确」、pending「申请正在审核中」、rejected 带原因提示、completed「不可重复使用」；approved 时事务内将状态置 completed 并更新 users.password_hash）。管理员接口 GET /api/admin/password-requests、POST /api/admin/password-requests/:id/approve、.../reject（只允许 pending，否则 409）。登录令牌 HMAC payload 额外绑定 sha256(passwordHash) 前 16 位指纹，authenticate 比对当前密码哈希，密码重置后旧令牌自动 401。前端页面 /forgot-password（提交申请 / 重置密码两个 tab），登录页密码框下「忘记密码？」入口，管理后台「密码申请」标签页

### 对战模式约定（4人混战 / 1V1）
- battles 表 mode 列：`pvp`（4人混战）与 `duel`（1V1），默认 `pvp`；room_code 为 1V1 房间号（6 位大写字母数字，不含易混淆字符）
- 1V1：2 名玩家，初始 hp 100 / mp 10，10×10 棋盘（BOARD_SIZE=10）、火/云/墙随机障碍 15–25 个且保证出生点连通，沿用技能/抗火/飞行规则；开局位置 player0 (0,0)、player1 (9,9)；最多 10 回合（DUEL_MAX_ROUNDS），第 10 回合双方行动后未分胜负比较 hp，hp 相同比 mp，仍相同则平局（boardData.isDraw=true，无胜负统计与奖励）
- 骰子回合：每回合先 POST /api/battle/roll 掷 1–6 点（均匀随机，boardData.players[i].diceValue/remainingSteps/diceRolled 持久化，boardData.lastRoll 记录最近点数）；POST /api/battle/move 每次仅可移动到四方向相邻一格，逐格执行墙阻挡、云层阻挡飞行玩家、火格扣 15 血（抗火免疫一次）与占位检查，步数用尽自动结束回合；POST /api/battle/end-turn 可提前结束，未用完步数不结转；技能使用后同样结束回合。前端 DicePanel 显示骰子滚动动画、当前点数与剩余步数，棋盘高亮可走相邻格
- 机器人：battles.player2_id 为空，boardData.players[1].id='robot'，创建即 playing；机器人回合也掷 1–6 点并最多走对应步数（避开墙与火焰向玩家移动，相邻时普通攻击 10 伤害，冻结则跳过），然后回合回到玩家
- 旧 5×6 棋盘数据在 getBattle/加入/行动时通过 ensureBoard 自动迁移为 10×10（清除玩家所在格障碍并持久化）
- 胜负结算统一走 BattleService.finishBattle（事务内条件更新 status playing→finished 防重复结算）：胜者 wins+1 且 coins + BATTLE_REWARD_COINS（pvp 30 / duel 40），败者 losses+1，平局不变；机器人无统计不入账，机器人获胜时 winnerId 为空、由 boardData.winnerIndex=1 标记
- 1V1 开局方式：duel/match（优先加入他人 waiting 的 duel 房间，否则创建房间）、duel/room（仅创建房间）、duel/join（按 room_code 加入，不能加入自己房间/已开始房间）、duel/robot（直接对机器人开局）；4人匹配 createBattle 仅匹配 mode='pvp' 的 waiting 房间
- 退出对战 POST /api/battle/quit（鉴权，仅可退出自己所在对战）：waiting 房间直接释放（duel 删行；pvp 移除自己，无人时删行，无胜负结算）；playing：1V1 判对手胜利并结算对手奖励、退出者计入败场（机器人局 winnerIndex=1 无奖励）；4 人混战移除该玩家并记 loss+1，剩余玩家继续，仅剩 1 人时直接结算其胜利；已结束对局重复退出不重复结算（槽位条件更新防重）；前端标题行右侧「退出」按钮（iOS 浅灰次要按钮 + LogOut 图标），二次确认弹窗后调用，回待机态并提示「已退出对战」/刷新战绩与唐币，待机态点退出直接返回首页

### 聊天提醒与在线状态约定
- 在线状态：`users.last_active_at` 由登录与 `POST /api/chat/heartbeat` 更新；前端 `NotificationContext` 登录后立即心跳、每 25s 一次，页面重新可见/聚焦时补心跳；`shared/presence.ts` 以 60 秒内活跃为在线，否则按 `lastActiveAt` 显示「离线 · X 分钟前」。`PublicUser` 附带 `lastActiveAt` 与 `isOnline`，好友列表、搜索结果、聊天会话列表、聊天窗口顶部均展示；个人中心根据心跳状态显示「你当前在线」
- 消息提醒字段：`chat_messages.notified` 初始 false、`chat_messages.offline` 在发送时按收件人 `last_active_at` 是否在线判定；`GET /api/chat/notifications` 仅查自己作为收件人且 `notified=false` 的消息，事务内 `UPDATE ... WHERE notified=false RETURNING` 原子置 true（跨设备只投递一次），返回 `messages`（含 sender 在线信息）、`offlineCount`、`unreadTotal`；`GET /api/chat/messages` 打开会话时同时置 `isRead=true, notified=true`
- 前端全局提醒（`client/src/context/NotificationContext.tsx` + `ChatNotificationBanner`）：3s 轮询通知；每条消息显示最多 2 条堆叠横幅（其余排队上限 6 条），5s 自动滑出，可点击跳转 `/chat?userId=...`、可关闭；正在与发送者对话（`/chat?userId=senderId`）时跳过横幅与系统通知，仅由聊天页更新消息并清零未读；离线消息汇总累加为「你不在线时收到 N 条新消息」，首页与聊天列表顶部展示，点击清除并进入聊天列表
- 浏览器通知：首次登录且权限为 `default` 时在 Layout 顶部显示可关闭提示条（按用户 localStorage 记住关闭）；点击开启才调用 `Notification.requestPermission()`，拒绝后不再主动提示，仅个人中心「浏览器通知」入口可重新请求/检测；不支持 Notification 的浏览器静默降级为页内横幅；通知标题为发送者昵称、正文为最多 20 字消息摘要，点击聚焦页面并跳转聊天
- 未读角标：Dock 聊天入口与首页聊天卡片显示红色数字角标，上限 `99+`，数字取自 `/api/chat/notifications` 的 `unreadTotal`
- 登录态失效处理：`RequireAuth` 订阅 AuthContext（`isLoading` 时骨架占位，`user` 为空跳 `/login`）；ChatPage 与 NotificationContext 的请求遇到 401 立即 `logout()` 并跳登录页，停止无令牌轮询；`isUnauthorizedError` 统一在 `client/src/lib/api-error.ts`

### 自定义 ID、头像与管理员系统好友约定
- 自定义 ID：数据库 `users.user_name varchar(16) not null`，唯一索引 `users_user_name_lower_key ON users (lower(user_name))`；格式 1–16 位汉字/字母/数字/下划线（`\p{Script=Han}` 或半角 `[A-Za-z0-9_]`），输入先 trim + 全角转半角，不区分大小写唯一，保留字（admin/administrator/system/root/support/official/moderator/staff/null/undefined）与非 Admin 用户冲突；Admin 账号保留 `admin`。注册时可填 `userName`（自动去掉前导 @），不填自动生成 `user_` + 8 位数字，显式传入空串/纯空格报 400「请输入自定义 ID」；`GET /api/auth/check-user-name` 检查可用性；`PATCH /api/auth/profile` 可随时改名/改头像，中文重名 409「该 ID 已被占用」，格式错误 400
- 全局展示：`User`/`PublicUser` 都含 `userName`、`avatar`；所有页面用 `UserAvatar` + `formatUserHandle`（@自定义ID）为主、`username` 为副信息；聊天、好友、市场、对战、管理后台均按 userId 关联实时查用户表，改名后历史内容同步显示新 ID
- 头像：`users.avatar text` 可空；空值回退动物角色 emoji；内置头像值 `preset:<presetKey>:<bgKey>`（`shared/avatar.ts` 定义动物/文物/龙眼/唐字等 12 个预设与 8 个背景色，分页 6 个/页）；自定义头像为 `data:image/(png|jpeg|webp);base64,...`，前端 `fileToAvatarDataUrl` 居中裁剪 256×256 并压缩至 200KB 以内，格式/大小不符即时提示；后端用 `isValidAvatarValue` 校验，非法返回 400。配色 class 需在客户端文件用字面量映射（`client/src/lib/avatar-style.ts`），避免 Tailwind 未扫描 shared 导致调色板缺色
- 管理员全员好友：`friendships.is_system boolean not null default false`。内置 Admin 与所有非管理员玩家建立/回填 accepted + is_system 关系（迁移已有关系置 accepted/system）；`AuthService.register` 与 `createUserByAdmin` 创建用户后调用 `ensureAdminFriendship`；`GET /api/friends/list` 返回 `isSystem`；`removeFriend` 遇到系统关系抛 403「管理员好友无法删除」（玩家与 Admin 同规则）；前端好友行禁用删除按钮并展示「管理员」/「管理员好友」/「已自动建立好友关系」；管理员用户列表返回 `isAdminFriend` 并显示「已自动建立好友关系」；系统好友不阻止双方正常聊天与普通好友申请/接受/删除
