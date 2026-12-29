# 图片来源与授权记录（IMAGE_SOURCES）

本文件记录「未来视界 Future Horizons」网站使用的全部本地图片，包括 Pexels 授权照片与本站自制 SVG 信息图。所有图片均已下载到仓库内（`assets/images/` 与 `assets/svg/`），页面中不存在远程图片引用。

## 一、照片（Pexels）

- 来源平台：Pexels（https://www.pexels.com/）
- 授权类型：Pexels License（https://www.pexels.com/license/），可免费使用、可修改，无需署名；本站仍在页面与下方表格中注明作者与来源。
- 下载日期：2026-12-30
- 处理方式：由 `scripts/fetch_images.py` 下载原图后转换为 WebP，并生成同尺寸比例的移动端小图（`<name>-sm.webp`）；页面通过 `<picture>` + `srcset` 使用，均带 `alt` 与 `loading="lazy"`（首页主图除外）。
- 每张照片对应 `assets/images/<name>.webp`（桌面/大图）与 `assets/images/<name>-sm.webp`（移动端小图）两个文件。

| 文件名 | 图片描述 | 图片作者 | 作者主页 | 来源页面 | 授权类型 | 下载日期 | 使用说明 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `hero-city.webp` / `hero-city-sm.webp` | 夕阳下的现代城市天际线 | Steve Chen | https://www.pexels.com/@steve-chen-820549487/ | https://www.pexels.com/photo/skyscrapers-in-a-city-during-sunset-19296981/ | Pexels License | 2026-12-30 | 首页 Hero 主图 |
| `city-night.webp` / `city-night-sm.webp` | 黄昏后亮起灯光的城市 | Jimmy Liao | https://www.pexels.com/@jimmy-liao-3615017/ | https://www.pexels.com/photo/photo-of-an-illuminated-city-at-dusk-17007765/ | Pexels License | 2026-12-30 | 未来社会栏目配图 |
| `data-center.webp` / `data-center-sm.webp` | 现代化数据中心服务器机柜 | CookieCutter | https://www.pexels.com/@cookiecutter/ | https://www.pexels.com/photo/server-rack-in-modern-data-center-37605910/ | Pexels License | 2026-12-30 | 人工智能与智能革命栏目配图、AI 能源相关文章 |
| `engineer-servers.webp` / `engineer-servers-sm.webp` | 站在服务器机柜旁的软件工程师 | divinetechygirl | https://www.pexels.com/@divinetechygirl/ | https://www.pexels.com/photo/software-engineer-standing-beside-server-racks-1181354/ | Pexels License | 2026-12-30 | AI 与软件开发、AI 产业文章配图 |
| `robot-arm.webp` / `robot-arm-sm.webp` | 制造车间中的工业机械臂 | Freek Wolsink | https://www.pexels.com/@freek-wolsink-508219/ | https://www.pexels.com/photo/industrial-robot-arm-in-a-manufacturing-facility-34207359/ | Pexels License | 2026-12-30 | 机器人与自动化栏目配图 |
| `humanoid-robot.webp` / `humanoid-robot-sm.webp` | 汽车工厂中的人形机器人 | Hyundai Motor Group | https://www.pexels.com/@hyundaimotorgroup/ | https://www.pexels.com/photo/boston-dynamics-robot-in-a-car-factory-19319639/ | Pexels License | 2026-12-30 | 人形机器人与具身智能文章配图 |
| `lab-tube.webp` / `lab-tube-sm.webp` | 实验室中手持试管的研究人员 | Mikhail Nilov | https://www.pexels.com/@mikhail-nilov/ | https://www.pexels.com/photo/man-in-a-lab-coat-and-gloves-holding-a-tube-with-liquid-8851634/ | Pexels License | 2026-12-30 | 生物科技与未来健康栏目配图 |
| `microscope.webp` / `microscope-sm.webp` | 使用显微镜的科研人员 | Tima Miroshnichenko | https://www.pexels.com/@tima-miroshnichenko/ | https://www.pexels.com/photo/scientist-working-with-microscope-9574556/ | Pexels License | 2026-12-30 | AI 制药、精准医疗与健康文章配图 |
| `solar-wind.webp` / `solar-wind-sm.webp` | 光伏电站与风力发电机组 | Quang Nguyen Vinh | https://www.pexels.com/@quang-nguyen-vinh-222549/ | https://www.pexels.com/photo/wide-angled-view-of-expansive-solar-farm-and-wind-turbines-35105457/ | Pexels License | 2026-12-30 | 能源、气候与未来材料栏目配图 |
| `ev-charging.webp` / `ev-charging-sm.webp` | 正在充电的电动汽车 | Elmir Jafarov | https://www.pexels.com/@elmir-jafarov-375483362/ | https://www.pexels.com/photo/electric-car-while-charging-24376862/ | Pexels License | 2026-12-30 | 未来交通、自动驾驶与电气化文章配图 |
| `rocket-launch.webp` / `rocket-launch-sm.webp` | 火箭发射升空 | SpaceX | https://www.pexels.com/@spacex/ | https://www.pexels.com/photo/rocket-launch-space-discovery-23795/ | Pexels License | 2026-12-30 | 空间科技与未来交通栏目配图 |
| `chip.webp` / `chip-sm.webp` | 电路板与芯片特写 | Waterhouse | https://www.pexels.com/@waterhouse/ | https://www.pexels.com/photo/green-and-black-circuit-board-3665442/ | Pexels License | 2026-12-30 | 半导体、产业变迁与数字经济文章配图 |
| `port.webp` / `port-sm.webp` | 集装箱港口与岸桥 | Andrea Musto | https://www.pexels.com/@andrea-musto-135941147/ | https://www.pexels.com/photo/a-port-with-shipping-containers-and-cranes-13025947/ | Pexels License | 2026-12-30 | 供应链重构、全球贸易与物流自动化文章配图 |
| `team-office.webp` / `team-office-sm.webp` | 办公室中协作讨论的团队 | Mizunokozuki | https://www.pexels.com/@mizunokozuki/ | https://www.pexels.com/photo/employees-cooperating-in-office-12903168/ | Pexels License | 2026-12-30 | 未来工作与教育栏目配图 |
| `classroom.webp` / `classroom-sm.webp` | 课堂中的教师与学生 | Yan Krukau | https://www.pexels.com/@yankrukov/ | https://www.pexels.com/photo/teacher-standing-among-students-in-classroom-8617941/ | Pexels License | 2026-12-30 | 未来教育、终身学习文章配图 |
| `library.webp` / `library-sm.webp` | 摆满书籍的图书馆书架 | Melike | https://www.pexels.com/@melike-2157605065/ | https://www.pexels.com/photo/cozy-library-bookshelf-with-diverse-collection-37165246/ | Pexels License | 2026-12-30 | 研究资料中心页面配图 |
| `brainstorm.webp` / `brainstorm-sm.webp` | 会议室中的头脑风暴 | Gustavo Fring | https://www.pexels.com/@gustavofring/ | https://www.pexels.com/photo/businesspeople-brainstorming-in-conference-room-4872028/ | Pexels License | 2026-12-30 | 未来机会与趋势研究栏目配图 |
| `discussion.webp` / `discussion-sm.webp` | 围坐讨论的五个人 | divinetechygirl | https://www.pexels.com/@divinetechygirl/ | https://www.pexels.com/photo/five-people-having-conversation-1181738/ | Pexels License | 2026-12-30 | 未来社会、关于本站页面配图 |
| `bookshelf.webp` / `bookshelf-sm.webp` | 阳光下的图书馆书架 | Elif Gökçe | https://www.pexels.com/@elifgokce787/ | https://www.pexels.com/photo/shelves-with-books-in-a-library-13695499/ | Pexels License | 2026-12-30 | 书籍推荐、趋势观察专题配图 |

> 说明：以上 19 张照片与主题相关、互不重复，且均无水印。页面中的图片提示文字（alt）与本表描述一致。

## 二、本站自制 SVG 信息图

以下信息图由 `scripts/gen_svgs.mjs` 生成，为本站原创矢量图，不依赖任何第三方素材或字体，可随页面自适应缩放，不包含脚本与外部引用：

| 文件名 | 内容说明 |
| --- | --- |
| `favicon.svg` | 网站图标（深蓝底色 + 日出弧线） |
| `global-tech-change-map.svg` | 全球技术变革关系图：技术集群、物理基础与社会结构之间的相互影响 |
| `ai-tech-structure.svg` | AI 技术发展结构：算力、数据、模型、应用与治理的层次关系 |
| `robotics-industry-chain.svg` | 机器人产业链：零部件、本体、系统集成与场景应用 |
| `biotech-pathway.svg` | 生物科技发展路径：基础研究、临床验证、审批与商业化 |
| `future-energy-system.svg` | 未来能源系统：发电、储能、电网与终端用电 |
| `tech-diffusion-curve.svg` | 技术成熟度与扩散曲线示意图 |
| `value-chain-shift.svg` | 产业价值链迁移：技术如何改变附加值分布 |
| `future-skills-structure.svg` | 未来工作技能结构：可迁移能力、领域能力与工具能力 |
| `future-society-map.svg` | 未来社会变化关系图：人口、城市、制度与技术 |
| `trend-to-opportunity-flow.svg` | 从趋势到机会的分析流程 |
| `horizon-framework.svg` | 1–3 年、3–5 年、5–10 年观察框架 |

## 三、第三方名称与链接

研究资料页列出的书籍、机构与报告仅以文字形式引用名称、作者与公开链接，未使用其封面、标识或正文内容；相关商标与著作权归各自权利人所有。报告链接指向原始发布机构的公开页面，本站不转载报告全文。
