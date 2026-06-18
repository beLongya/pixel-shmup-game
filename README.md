# 像素星空巡航

一个纯 HTML/CSS/JavaScript 实现的竖版像素风飞行射击游戏。项目使用 Canvas 2D 渲染，包含无尽模式、闯关模式、可选战机、升级系统、精英怪、Boss、多层动态背景和 image_gen 生成的像素资产。

## 快速开始

直接启动静态服务后在浏览器打开：

```powershell
python -m http.server 8765 --bind 127.0.0.1
```

然后访问：

```text
http://127.0.0.1:8765/index.html
```

也可以直接打开 `index.html`，但建议使用静态服务，避免部分浏览器对本地资源加载的限制。

## 操作方式

- `W/A/S/D`：移动战机
- `J`：释放主动技能
- `R`：重新开始
- 游戏会自动射击

## 游戏内容

- 四架可选战机：突击型、激光型、导弹型、护卫型
- 主武器：机炮、激光、散弹、电磁炮、等离子、导弹
- 副武器：追踪导弹、浮游炮、旋转能量球、闪电链
- 升级系统：攻击力、攻速、血量、防御、暴击、技能冷却、弹幕数量等
- 模式：
  - 无尽模式：持续刷怪、升级、挑战高分
  - 闯关模式：多关卡推进，每关约 3-4 分钟
- 敌人：
  - 普通敌机、辅助敌机、精英怪、Boss
  - 多种弹幕：直线、瞄准、散射、环形、波动、激光预警、障碍机制

## 资源说明

项目中的战机、敌机、Boss、背景等像素图片使用内置 `image_gen` 生成，并经过绿幕抠图或项目内处理后接入游戏。仓库只保留运行所需资产，生成源图和 raw 图已通过 `.gitignore` 排除。

## 文件结构

```text
.
├── index.html
├── style.css
├── game.js
├── assets/
│   ├── backgrounds/
│   ├── enemies/
│   ├── planes/
│   └── pixel-shooter-sheet.png
└── docs/
    ├── GAME_DESIGN.md
    └── PROMPT_LOG.md
```

## 编码提示

游戏入口和脚本当前使用 GBK 编码，以兼容此前的中文显示修复。编辑 `index.html`、`style.css`、`game.js` 时请保持现有编码，避免中文乱码。

## 开发校验

`game.js` 为 GBK 编码，语法检查时可先转为临时 UTF-8 文件：

```powershell
$gbk=[System.Text.Encoding]::GetEncoding(936)
$utf8=New-Object System.Text.UTF8Encoding($false)
$js=$gbk.GetString([System.IO.File]::ReadAllBytes((Join-Path (Get-Location) 'game.js')))
[System.IO.File]::WriteAllText('C:\tmp\game-gbk-check.js',$js,$utf8)
node --check C:\tmp\game-gbk-check.js
```

