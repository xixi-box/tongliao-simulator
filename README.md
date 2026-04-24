# 通辽模拟器

一个基于 Vue 3、Vite、Tailwind CSS 和 ECharts 的架空历史/奇葩国家生存模拟器。

## 常用命令

```bash
npm install
npm run dev
npm run build
npm run preview
```

## 项目结构

- `src/views/`：页面级视图与主要游戏布局
- `src/components/`：复用弹窗、面板和展示组件
- `src/stores/`：游戏状态、事件引擎和日报状态
- `src/composables/`：可复用的游戏流程和 UI 效果逻辑
- `src/services/`：剧本发现和地图数据转换
- `src/data/`：国家和英雄剧本数据
- `src/assets/`：本地静态资源与地图数据

## 剧本标准

- 人看说明：`docs/scenario-schema.md`
- 机器校验：`docs/scenario.schema.json`

当前项目以统一剧本结构为准，不再建议继续添加旧字段兼容写法。
