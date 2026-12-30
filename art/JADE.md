# 观潮 · 窑记 ｜ 瓷鹿工作台

从 ?jade 进入自由创作，选择静立、饮水或回望后再调局部。环看时拖动旋转，滚轮或双指缩放，右键平移，Home 归位。落笔模式锁定镜头，Esc 退出落笔，Ctrl / Cmd + Z 撤销，配合 Shift 重做。底稿、罩彩、金饰三层独立。金饰层的亮度会进入金属与凹凸贴图。藏阁选择作品后重回编辑。切换作品前请先存档。Ctrl / Cmd + S 保存到当前浏览器。

窑内先低火，后添柴开风，退火时收风。长时间满柴满风会导致胎裂，选去修补后沿鹿侧的暗线描金。重烧前可另存副本。选藏阁的入画主题，按左上方区域右端的「入画」回到故事。作品颜料分布决定梦岸起伏，主题决定天气，水乡水色受釉色影响。没有对任意笔迹做语义识别。制陶走另一条路线，修坯可试模、调壁厚、展足、刮泥、晾坯。上彩后装船，可在地图上点水面或地名，三处渡印委托与潮市共用原有器物档。鹿的订件交付复制品，碗瓶的竞拍交付原作。皆为本机模拟。

## 制作与复现

使用 Blender 4.3.2。从本仓库 jade.blend 和 kiln.blend 继续制作。根目录建 proof 文件夹，对 hart、hall、fire、isles 分别执行下列命令，将 hart 替换为相应名称。第一条会重建对应同名工程与 Cycles 预览，请在副本中运行。检查后用第二条导出。原始造型、摆放与材质在 art，运行时衍生造型、开片和笔刷在 src/hart.ts、brush.ts、jade.ts，水面在 river.ts 和 lake.ts。按鹿角端点锚定梅花，漆座与金边可切换。用逐三角形切平面投射过渡 UV 缝，空间桶缩小检索范围。保留原法线并随头颈旋转。极薄部位、尖角和大幅跨曲面的印章仍可能有拉伸。导出的 GLB 包含当前姿态和贴图，编辑图层及烧制历史请用 JSON 保存。

    blender -b -t 5 -P art/master.py -- hart
    blender -b -t 5 -P art/export.py -- hart
    npm ci
    npm run typecheck
    npm run build
    python3 -m http.server 4190 -d dist

## 美术参考和授权

以青釉和木色为主，收住高光，让鹿角上的一点金和落在侧腹的颜色先被看见。馆中格窗、搁板与沿河屋瓦使用同一组木、石、釉色。工坊故事、人物、纹样线稿与游戏规则为本作创作。新模型由仓库已有模型和自建几何衍生。没有打包博物馆图片、商业游戏资产或第三方 HDRI。用户导入纹样的再分发权限由用户自行确认。遵循仓库原有权利归属，不为第三方作品另行授予许可。

- 故宫博物院 [汝窑天青釉盘](https://www.dpm.org.cn/collection/ceramic/226819.html) 和 [青花鱼莲纹罐](https://www.dpm.org.cn/collection/ceramic/227866.html) 供釉面和题材参考，游戏图案为重新绘制。
- [龙泉青瓷传统烧制技艺](https://ich.unesco.org/en/RL/traditional-firing-technology-of-longquan-celadon-00205) 用于理解火候与釉色的关系。游戏将窑气、柴量、风量、冷却抽象为短时体验，无实际配方。金缮为跨工艺的艺术化修补，不能用此流程指导实窑。
- Three.js 及 examples 模块、React 采用 MIT 许可，Lucide 采用 ISC 并含原 Feather 授权内容。沿用原站的 Google Fonts 引用，Noto Serif SC、Cormorant Garamond 采用 SIL OFL。依赖版本见 package-lock.json。

## 检验与性能

proof/hart、hall、fire、isles 是 Blender 预览。其余为迭代中的 Chromium 实拍。start、land、coast 是最后一轮模型复查。qa-jade.py 使用隔离的 Playwright Chromium 上下文，行舟测试直接写入装船后的器物状态，未模拟所有委托。启动上面的静态服务后，在安装了 Python Playwright 的环境运行 CHROME=/path/to/chromium python3 qa-jade.py。脚本主动阻断外部字体请求以检验离线回退，截图会覆盖同名测试图。

950 × 664，移动视口 390 × 780，软件 WebGL SwiftShader。本地构建一次冷启动到首张截图约 4.3 秒（含脚本等待 950 毫秒及截图），该次梅花印测试导出 GLB 5,630,520 字节、透明 PNG 797,589 字节、海报 808,635 字节。四个 GLB 约 0.8–1.2 MiB / 件。工作台空闲时跳过绘制，按需加载窑室、展厅和河岸，编辑用 2048 贴图，船上远景副本用 512。开窑及地图在软件渲染下较慢。未用此结果推断手机实机帧率。

## 当前边界

工作台与故事、拉坯共存。藏阁按件陈列，保留当前展位与展灯。没有多人市场、完整十二地形开放世界、独立步行展馆、全工艺仿真或每种饰物。数字资产仍为未做 Draco / KTX2 压缩的 GLB 与运行时贴图，未实施全场景烘焙和完整设备分级。存档基于 IndexedDB 和 localStorage。整库恢复时新增鹿的副本，并在确认后替换器物与经营进度。第三方浏览器或清除缓存后需要手动导入。

回退基线见 backup/kiln-before-jade-0c60a2d。只需在分支上 revert 本次发布提交并重新部署，保留浏览器的本地作品数据。
