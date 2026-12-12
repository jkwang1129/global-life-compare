# Global Life Compare · 全球19个候选地终身宜居性评估

原 ChatGPT 对话中最后一套五个可视化的独立静态网页移植版。

## 功能
- 19地 × 18维度评分、五种权重预设、手动权重、语言筛选、单项排名、两地对比
- 原对话中的年度工时和税后购买力两张图（14地、8地）
- 五个人生阶段的19地热力图，点击阶段排序
- 19地的职业收入潜力与低压力生活定位图

## 本地运行
直接用浏览器打开 `index.html`，不需要安装依赖、启动服务或设置 API Key。

## GitHub Pages
1. 创建公开仓库（建议名称 `global-life-compare`）。
2. 将 `index.html`、`README.md` 和 `.nojekyll` 放在 `main` 分支根目录。
3. Settings → Pages → Build and deployment → Source: Deploy from a branch → Branch: main → /(root) → Save。
4. 部署完成后，在 Settings → Pages 查看实际网站地址。通常为 `https://<username>.github.io/global-life-compare/`。

Pages 网站通常公开可访问。不要提交私人信息。

## 数据与移植说明
- 保留原对话中的全部 342 项评分、权重、统计数值、95 项人生阶段评分以及19个定位点坐标。主观评分与定位不是实测统计；原对话引用的统计数据未在本次移植中重新核验。
- 原 ChatGPT 容器、主题及图表渲染器不能直接搬到 GitHub Pages；用独立 CSS、HTML 条形图和 SVG 替代，不保证逐像素一致。新增自定义权重模式标记与深浅主题自动适配，图表数据和评分计算逻辑不变。
- 本项目仅包含最后一轮的5个可视化，不含此前三国日程或权重配置器，也不包含原回答全文。
