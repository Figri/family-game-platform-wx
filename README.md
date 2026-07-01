# 家庭棋牌游戏平台 - 微信小程序版

一个适合家庭成员和朋友聚会的棋牌游戏平台小程序。打开即玩，无需注册，大字体大按钮，让 60 岁老人也能在 30 秒内学会使用。

## 技术栈

- Taro 4.2 + React + TypeScript
- Zustand（状态管理）
- 微信小程序 Canvas 2D

## 功能特性

### 7 款游戏

| 游戏 | 人数 | 模式 |
|------|------|------|
| 斗地主 | 3人 | 单机(vs AI) |
| 掼蛋 | 4人 | 单机(vs AI) |
| 拖拉机 | 4人 | 单机(vs AI) |
| 四川麻将 | 4人 | 单机(vs AI)，血战到底 |
| 五子棋 | 2人 | 人机/双人 |
| 俄罗斯方块 | 1-2人 | 单机/双人对战 |
| 贪吃蛇 | 1-2人 | 单机/双人竞技 |

### 通用功能

- **无需注册**：自动生成游客身份
- **深色/浅色模式**：一键切换
- **老人模式**：超大字体、按钮放大、高对比度、简化动画
- **AI 托管**：智能 AI 陪玩
- **排行榜**：今日/本周/总榜

## 快速开始

```bash
# 安装依赖
yarn install

# 开发模式（微信开发者工具导入 dist 目录）
yarn dev:weapp

# 构建生产包
yarn build:weapp
```

## 项目结构

```
src/
├── app.config.ts          # 小程序全局配置
├── app.ts                 # 应用入口
├── app.scss               # 全局样式
├── data/
│   └── games.ts           # 游戏列表数据
├── stores/
│   ├── user.ts            # 用户状态
│   ├── theme.ts           # 主题状态
│   └── elderly.ts         # 老人模式状态
├── lib/games/             # 游戏核心逻辑
│   ├── gomoku.ts
│   ├── snake.ts
│   ├── tetris.ts
│   ├── doudizhu.ts
│   ├── mahjong.ts
│   ├── sichuan-mahjong.ts
│   ├── guandan.ts
│   ├── tractor.ts
│   └── poker.ts
├── components/            # 公共组件
│   ├── poker-card.tsx
│   ├── mahjong-tile.tsx
│   ├── snake-leaderboard.tsx
│   └── tetris-leaderboard.tsx
└── pages/                 # 页面
    ├── index/             # 首页
    ├── settings/          # 设置页
    └── */                 # 各游戏菜单和游戏页
```

## 发布流程

1. 运行 `yarn build:weapp` 生成生产包
2. 打开微信开发者工具，导入 `dist` 目录
3. 填写自己的小程序 AppID（替换 `project.config.json` 中的 `touristappid`）
4. 上传代码 -> 提交审核 -> 发布

## 许可证

MIT
