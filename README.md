# TG 信息台 · Telegram Mini App

一个纯静态的 Telegram 小程序（Mini App），只依赖 Telegram 官方的 `telegram-web-app.js`，没有框架、没有构建步骤。

## 展示什么

- 用户资料：名字、@username、数字 ID、语言、Premium 徽章
- 运行环境：客户端平台、WebApp 版本、配色、视口、安全区、UA、屏幕、DPR、时区、内存/线程/网络
- initData：`query_id`、`chat_type`、`start_param`、`auth_date`、`hash` 等完整字段 + 原始串
- 主题色：13 个 `themeParams` 颜色值
- 能力清单：18 个接口可用性打分

## 能动手的

触感反馈、原生弹窗/确认框/自定义弹窗、剪贴板读写、定位、二维码扫描、底部主按钮、分享、内联查询、打开链接。

## 自带的小功能

- 云便签：写进 `CloudStorage`，换设备登录同账号还在
- 每日一签
- 专注计时（结束有触感）
- 资料名片：canvas 画一张图，可保存分享

## 部署

任意静态托管都行：GitHub Pages、Cloudflare Pages、Vercel。没有后端，不需要密钥。

## 接入 Telegram

1. 找 @BotFather 发 `/newapp`，选 Bot，填标题、描述、封面、Web App URL。
2. 或者 `/setmenubutton` 给 Bot 配一个菜单按钮。
3. 需要定位/二维码等能力时，在 BotFather 里给对应权限开关。

> 注意：没有后端校验 `initData` 的签名，页面里展示的是客户端自报数据，做个玩具够用；要做「登录」就必须在服务端用 Bot Token 校验 hash。
