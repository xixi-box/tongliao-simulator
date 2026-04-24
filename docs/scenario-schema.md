# 剧本结构标准

这份文档定义 `src/data/` 和 `src/data/heroes/` 下剧本的统一结构。

目标只有两个：

1. 新剧本按一套字段写，别再长兼容分支。
2. 运行时只处理标准结构，不再猜字段意思。

## 总则

- 所有剧本必须有 `scenario_id`
- 国家剧本必须有 `country_name`
- 英雄剧本必须有 `hero_name`
- 事件统一用 `trigger_date + description + choices`
- 政策统一用 `cost_ap + description + monthly_effects`
- 人才池统一用 `monthly_effects`
- 固定事件不再使用 `year/month/text/effects`
- 事件选项不再使用 `result_text`、`default_choice_text`

## 通用字段

```json
{
  "scenario_id": "unique_id",
  "mode": "country",
  "title": "显示标题",
  "description": "一句到两句简介",
  "start_year": 1971,
  "start_month": 1,
  "tags": ["标签A", "标签B"],
  "map_area_name": "Iceland",
  "map_coords": [-19.0208, 64.9631],
  "iso_code": "is",
  "initial_stats": {
    "treasury": 1000,
    "swissBank": 100,
    "militaryLoyalty": 60,
    "eliteSupport": 50,
    "civilianAnger": 20,
    "usRelation": 40,
    "suRelation": 10,
    "abstractness": 10
  }
}
```

## 国家剧本

```json
{
  "scenario_id": "iceland_fish_and_finance",
  "mode": "country",
  "country_name": "冰岛",
  "title": "鳕鱼、火山和银行外壳",
  "description": "简介",
  "start_year": 1944,
  "start_month": 6,
  "tags": ["北大西洋", "鳕鱼战争"],
  "map_area_name": "Iceland",
  "map_coords": [-19.0208, 64.9631],
  "iso_code": "is",
  "initial_stats": {},
  "presidents": [],
  "ministers_pool": [],
  "fixed_events": [],
  "random_events": [],
  "policies": [],
  "active_policies": []
}
```

### `presidents`

```json
{
  "id": "olafur_ragnar",
  "name": "奥拉维尔·拉格纳尔·格里姆松",
  "title": "金融泡沫见证人",
  "buff_desc": "总统被动说明",
  "theme_color": "#5c3d8b",
  "next_president_id": null,
  "on_take_office": {
    "effects": { "treasury": 1200 },
    "clear_policies": false,
    "clear_cabinet": false,
    "message": "上任提示"
  },
  "active_skills": [
    {
      "id": "banking_push",
      "name": "银行外扩",
      "cost_ap": 1,
      "cooldown": 4,
      "effects": { "treasury": 140 },
      "result_text": "技能结算日志"
    }
  ]
}
```

### `ministers_pool`

```json
{
  "id": "fishery_minister",
  "name": "真实人名或明确角色名",
  "title": "鳕鱼边界执法总协调",
  "type": "economy",
  "ability": 7,
  "loyalty": 6,
  "abstractness": 4,
  "desc": "人物描述",
  "monthly_effects": {
    "treasury": 60,
    "eliteSupport": 2
  }
}
```

说明：

- `type` 允许 `defense`、`economy`、`foreign`
- `monthly_effects` 是唯一月结字段

### `fixed_events` / `random_events`

```json
{
  "id": "banking_collapse",
  "trigger_date": "2008-10",
  "title": "银行体系崩塌",
  "description": "事件正文",
  "is_historical": true,
  "weight": 6,
  "choices": [
    {
      "text": "继续",
      "effects": {
        "treasury": -260,
        "civilianAnger": 14
      },
      "log": "事件日志"
    }
  ]
}
```

说明：

- `fixed_events` 必须有 `trigger_date`
- `random_events` 不需要 `trigger_date`，一般带 `weight`
- 事件正文统一写在 `description`
- 事件后果统一写在 `choices[*].effects`

### `policies`

```json
{
  "id": "offshore_banking",
  "name": "外向型银行扩张",
  "description": "政策说明",
  "cost_ap": 2,
  "monthly_effects": {
    "treasury": 80,
    "swissBank": 20,
    "abstractness": 3
  },
  "immediate_effects": {
    "treasury": 100
  },
  "minister_synergy": {
    "economy": {
      "min_ability": 7,
      "base_effects": { "treasury": 20 }
    }
  },
  "triggers": {
    "event": "banking_blacklist",
    "delay": 4,
    "activate_flag": "offshore_banking_active"
  },
  "tags": ["金融膨胀"]
}
```

说明：

- `cost_ap` 是唯一行动力消耗字段
- `description` 是唯一政策说明字段
- `monthly_effects` 是唯一持续效果字段

## 英雄剧本

```json
{
  "scenario_id": "hero_norton_the_first",
  "mode": "hero",
  "hero_name": "约书亚·亚伯拉罕·诺顿",
  "hero_title": "从破产商人到美利坚大皇帝",
  "title": "从破产商人到美利坚大皇帝",
  "description": "简介",
  "birth_year": 1818,
  "start_year": 1857,
  "start_month": 1,
  "portrait": "/heroes/norton.jpg",
  "tags": ["旧金山团宠"],
  "initial_stats": {},
  "stats_mapping": {},
  "life_stages": [],
  "presidents": []
}
```

说明：

- 英雄模式统一使用 `hero_name`
- 不再使用 `character_name`

## 禁用旧字段

以下字段不再作为标准结构的一部分：

- `year`
- `month`
- `text`（事件正文）
- `effects`（直接挂在事件根上）
- `default_choice_text`
- `result_text`（事件选项）
- `cost`
- `desc`（政策说明）
- `monthly_effect`
- `character_name`

说明：

- 技能里的 `result_text` 仍保留，它是技能结算日志，不属于事件结构。
- 总统/人物上的 `desc` 仍可用，它是人物描述，不是政策说明。
