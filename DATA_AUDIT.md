# V2.3.0 数据补齐审计（2026-12-26）

本次以95个既有指标为边界，不新增虚构维度。原库253/1805（14.0%），现513/1805（28.4%）；有数值的指标17→34，完全缺失61项。历史种子76点→3446点（8条WDI年序列，2000年以来实际报告年份；不插值）。
本次核验新增记录及WDI刷新；旧非WDI记录未全部重新核验。已有数值并不等于最新、可横比或能参与评分。

## 主要来源与口径

- WDI API：沿用 scripts/refresh_data.py 中的校验、来源保护及缺失保护；原表记录的年度可不同。2019年道路死亡率仅作历史背景。
- WDI：居民消费价格水平=同年PPP/官方汇率×100；政府效能为主值，政治稳定单独保存在说明；医疗困难为新SDG 3.8.2口径。
- WHO：健康寿命为模型估计，记录不确定区间。
- ILOSTAT：以2024年度为优先共同参考期，缺失时使用实际可用年度；国家统计非全球模型。长工时为实际49+小时/已知工时就业者；移民差距为25–54岁本国出生减国外出生，百分点带符号；集体谈判仅为历史数据，不代表目前制度。
- OECD：夜间安全感与社会支持来自调查，后者为100减原正向比例。老年贫困采用50%等值可支配收入中位数，逐国原参考年。
- WHR：2023–2025三年生活评价均值；WJP为独立指数（非官方法律或统计）；Demographia为2025 Q3代表都市区中位房价/家庭收入，不作为国别综合分输入。
- 所有逐条数值、来源、表号、参考期及限定条件均在 data/indicators.json 中；源数据自动更新目前仍仅限8条WDI系列。

## 新增覆盖

| 指标 | 原覆盖 | 新覆盖 | 新增 |
|---|---:|---:|---:|
| 55–64岁就业率 | 0 | 17 | 17 |
| 实际每周工作49小时及以上占比 | 0 | 13 | 13 |
| 集体谈判覆盖率 | 0 | 14 | 14 |
| 代表都市区房价收入比 | 0 | 8 | 8 |
| 消费价格水平 | 0 | 18 | 18 |
| 自付医疗支出导致财务困难（新版SDG） | 0 | 8 | 8 |
| 安全饮水可达性 | 0 | 16 | 16 |
| 出生时预期寿命 | 14 | 18 | 4 |
| 健康预期寿命 | 0 | 17 | 17 |
| 道路交通死亡率 | 0 | 17 | 17 |
| 夜间独行安全感 | 0 | 14 | 14 |
| 缺乏社会支持比例 | 0 | 14 | 14 |
| 25–54岁本国出生与国外出生就业率差 | 0 | 14 | 14 |
| 总体生活评价（Cantril阶梯） | 0 | 19 | 19 |
| 老年相对贫困率 | 0 | 14 | 14 |
| 法治指数 | 0 | 17 | 17 |
| 政府效能与政治稳定（政府效能主值） | 0 | 18 | 18 |
| 实际人均GDP增长 | 0 | 18 | 18 |

## 仍待补齐的关键指标

1. SWE就业及薪资：岗位去重、经验档、职业薪资与实际工时，需本地招聘/工资调查样本，不能用全国平均工资代替。
2. 代表城市生活成本：租金收入比、食品、公用事业、通勤、服务价格需要统一房型、消费篮子及时间窗口。独立城市库已有租赁等观测，不直接复制成国别记录。
3. 医疗等待、最新劳动法与公共服务：需核对治疗类型、个人资格、法域及生效日期。
4. 台湾、香港及其他非OECD样本：覆盖仍显著较低，需本地来源并校准统计范围。

## 95项指标全量缺失清单

| ID | 指标 | 已有/19 | 缺失国家/地区代码 |
|---|---|---:|---|
| unemployment | 总体失业率 | 19/19 | — |
| junior_jobs | 初级SWE有效岗位 | 0/19 | CHN, HKG, TWN, SGP, MYS, USA, CAN, GBR, AUS, NZL, IRL, NLD, DEU, CHE, DNK, SWE, NOR, FIN, LUX |
| job_competition | 初级岗位竞争 | 0/19 | CHN, HKG, TWN, SGP, MYS, USA, CAN, GBR, AUS, NZL, IRL, NLD, DEU, CHE, DNK, SWE, NOR, FIN, LUX |
| reemployment | 再就业时间 | 0/19 | CHN, HKG, TWN, SGP, MYS, USA, CAN, GBR, AUS, NZL, IRL, NLD, DEU, CHE, DNK, SWE, NOR, FIN, LUX |
| older_employment | 55–64岁就业率 | 17/19 | CHN, TWN |
| salary_growth | SWE实际薪资增长 | 0/19 | CHN, HKG, TWN, SGP, MYS, USA, CAN, GBR, AUS, NZL, IRL, NLD, DEU, CHE, DNK, SWE, NOR, FIN, LUX |
| senior_pay | 资深SWE薪资中位数 | 0/19 | CHN, HKG, TWN, SGP, MYS, USA, CAN, GBR, AUS, NZL, IRL, NLD, DEU, CHE, DNK, SWE, NOR, FIN, LUX |
| industry_diversity | 技术岗位行业多样性 | 0/19 | CHN, HKG, TWN, SGP, MYS, USA, CAN, GBR, AUS, NZL, IRL, NLD, DEU, CHE, DNK, SWE, NOR, FIN, LUX |
| promotion | 晋升机会 | 0/19 | CHN, HKG, TWN, SGP, MYS, USA, CAN, GBR, AUS, NZL, IRL, NLD, DEU, CHE, DNK, SWE, NOR, FIN, LUX |
| training | 成人学习参与率 | 0/19 | CHN, HKG, TWN, SGP, MYS, USA, CAN, GBR, AUS, NZL, IRL, NLD, DEU, CHE, DNK, SWE, NOR, FIN, LUX |
| gross_ppp | 平均工资税前年收入（PPP） | 14/19 | CHN, HKG, TWN, SGP, MYS |
| net_ppp | 平均工资税后年收入（PPP） | 14/19 | CHN, HKG, TWN, SGP, MYS |
| net_ratio | 平均工资税后保留比例 | 14/19 | CHN, HKG, TWN, SGP, MYS |
| savings | 同等生活水平年储蓄 | 0/19 | CHN, HKG, TWN, SGP, MYS, USA, CAN, GBR, AUS, NZL, IRL, NLD, DEU, CHE, DNK, SWE, NOR, FIN, LUX |
| wealth | 家庭净财富中位数 | 0/19 | CHN, HKG, TWN, SGP, MYS, USA, CAN, GBR, AUS, NZL, IRL, NLD, DEU, CHE, DNK, SWE, NOR, FIN, LUX |
| investment_tax | 投资税费及资产可达性 | 0/19 | CHN, HKG, TWN, SGP, MYS, USA, CAN, GBR, AUS, NZL, IRL, NLD, DEU, CHE, DNK, SWE, NOR, FIN, LUX |
| hours | 人均年度实际工时 | 14/19 | CHN, HKG, TWN, SGP, MYS |
| fulltime_hours | 全职SWE实际周工时 | 0/19 | CHN, HKG, TWN, SGP, MYS, USA, CAN, GBR, AUS, NZL, IRL, NLD, DEU, CHE, DNK, SWE, NOR, FIN, LUX |
| long_hours | 实际每周工作49小时及以上占比 | 13/19 | CHN, HKG, TWN, SGP, AUS, NZL |
| leave | 法定最低带薪年假 | 0/19 | CHN, HKG, TWN, SGP, MYS, USA, CAN, GBR, AUS, NZL, IRL, NLD, DEU, CHE, DNK, SWE, NOR, FIN, LUX |
| commute | 通勤往返耗时 | 0/19 | CHN, HKG, TWN, SGP, MYS, USA, CAN, GBR, AUS, NZL, IRL, NLD, DEU, CHE, DNK, SWE, NOR, FIN, LUX |
| disconnect | 离线权与下班边界 | 0/19 | CHN, HKG, TWN, SGP, MYS, USA, CAN, GBR, AUS, NZL, IRL, NLD, DEU, CHE, DNK, SWE, NOR, FIN, LUX |
| job_quality | 工作压力/工作紧张度 | 0/19 | CHN, HKG, TWN, SGP, MYS, USA, CAN, GBR, AUS, NZL, IRL, NLD, DEU, CHE, DNK, SWE, NOR, FIN, LUX |
| employment_protection | 解雇程序与保护 | 0/19 | CHN, HKG, TWN, SGP, MYS, USA, CAN, GBR, AUS, NZL, IRL, NLD, DEU, CHE, DNK, SWE, NOR, FIN, LUX |
| autonomy | 工作自主性 | 0/19 | CHN, HKG, TWN, SGP, MYS, USA, CAN, GBR, AUS, NZL, IRL, NLD, DEU, CHE, DNK, SWE, NOR, FIN, LUX |
| collective | 集体谈判覆盖率 | 14/19 | HKG, TWN, SGP, IRL, LUX |
| discrimination_work | 职场歧视经历 | 0/19 | CHN, HKG, TWN, SGP, MYS, USA, CAN, GBR, AUS, NZL, IRL, NLD, DEU, CHE, DNK, SWE, NOR, FIN, LUX |
| rent_burden | 一卧整租税后收入比 | 0/19 | CHN, HKG, TWN, SGP, MYS, USA, CAN, GBR, AUS, NZL, IRL, NLD, DEU, CHE, DNK, SWE, NOR, FIN, LUX |
| price_income | 代表都市区房价收入比 | 8/19 | CHN, TWN, MYS, NLD, DEU, CHE, DNK, SWE, NOR, FIN, LUX |
| space | 人均住宅空间 | 0/19 | CHN, HKG, TWN, SGP, MYS, USA, CAN, GBR, AUS, NZL, IRL, NLD, DEU, CHE, DNK, SWE, NOR, FIN, LUX |
| thermal | 保温与住房质量 | 0/19 | CHN, HKG, TWN, SGP, MYS, USA, CAN, GBR, AUS, NZL, IRL, NLD, DEU, CHE, DNK, SWE, NOR, FIN, LUX |
| tenant | 租客权益与租期稳定性 | 0/19 | CHN, HKG, TWN, SGP, MYS, USA, CAN, GBR, AUS, NZL, IRL, NLD, DEU, CHE, DNK, SWE, NOR, FIN, LUX |
| price_level | 消费价格水平 | 18/19 | TWN |
| food | 每月食品杂货成本 | 0/19 | CHN, HKG, TWN, SGP, MYS, USA, CAN, GBR, AUS, NZL, IRL, NLD, DEU, CHE, DNK, SWE, NOR, FIN, LUX |
| utilities | 每月水电网成本 | 0/19 | CHN, HKG, TWN, SGP, MYS, USA, CAN, GBR, AUS, NZL, IRL, NLD, DEU, CHE, DNK, SWE, NOR, FIN, LUX |
| services | 人工服务价格篮子 | 0/19 | CHN, HKG, TWN, SGP, MYS, USA, CAN, GBR, AUS, NZL, IRL, NLD, DEU, CHE, DNK, SWE, NOR, FIN, LUX |
| essential_ratio | 必要支出占税后收入 | 0/19 | CHN, HKG, TWN, SGP, MYS, USA, CAN, GBR, AUS, NZL, IRL, NLD, DEU, CHE, DNK, SWE, NOR, FIN, LUX |
| transit_access | 公共交通可达性 | 0/19 | CHN, HKG, TWN, SGP, MYS, USA, CAN, GBR, AUS, NZL, IRL, NLD, DEU, CHE, DNK, SWE, NOR, FIN, LUX |
| carfree | 无车通勤可行性 | 0/19 | CHN, HKG, TWN, SGP, MYS, USA, CAN, GBR, AUS, NZL, IRL, NLD, DEU, CHE, DNK, SWE, NOR, FIN, LUX |
| internet | 互联网使用率 | 18/19 | TWN |
| broadband | 固定宽带可负担性 | 0/19 | CHN, HKG, TWN, SGP, MYS, USA, CAN, GBR, AUS, NZL, IRL, NLD, DEU, CHE, DNK, SWE, NOR, FIN, LUX |
| accessibility | 无障碍基础设施 | 0/19 | CHN, HKG, TWN, SGP, MYS, USA, CAN, GBR, AUS, NZL, IRL, NLD, DEU, CHE, DNK, SWE, NOR, FIN, LUX |
| digital_services | 政务数字化便利 | 0/19 | CHN, HKG, TWN, SGP, MYS, USA, CAN, GBR, AUS, NZL, IRL, NLD, DEU, CHE, DNK, SWE, NOR, FIN, LUX |
| delivery | 外卖与快递服务 | 0/19 | CHN, HKG, TWN, SGP, MYS, USA, CAN, GBR, AUS, NZL, IRL, NLD, DEU, CHE, DNK, SWE, NOR, FIN, LUX |
| grocery_access | 超市步行可达性 | 0/19 | CHN, HKG, TWN, SGP, MYS, USA, CAN, GBR, AUS, NZL, IRL, NLD, DEU, CHE, DNK, SWE, NOR, FIN, LUX |
| opening | 营业时间便利性 | 0/19 | CHN, HKG, TWN, SGP, MYS, USA, CAN, GBR, AUS, NZL, IRL, NLD, DEU, CHE, DNK, SWE, NOR, FIN, LUX |
| payment | 日常支付便利 | 0/19 | CHN, HKG, TWN, SGP, MYS, USA, CAN, GBR, AUS, NZL, IRL, NLD, DEU, CHE, DNK, SWE, NOR, FIN, LUX |
| care_coverage | 核心医疗服务资格覆盖率 | 14/19 | CHN, HKG, TWN, SGP, MYS |
| care_satisfaction | 优质医疗服务可及满意度 | 14/19 | CHN, HKG, TWN, SGP, MYS |
| care_finance | 强制预付机制覆盖医疗支出 | 12/19 | CHN, HKG, TWN, SGP, MYS, USA, NZL |
| unmet_care | 未满足医疗需求比例 | 11/19 | CHN, HKG, TWN, SGP, MYS, USA, AUS, NZL |
| wait | 专科/择期诊疗等待 | 0/19 | CHN, HKG, TWN, SGP, MYS, USA, CAN, GBR, AUS, NZL, IRL, NLD, DEU, CHE, DNK, SWE, NOR, FIN, LUX |
| catastrophic | 自付医疗支出导致财务困难（新版SDG） | 8/19 | HKG, TWN, SGP, CAN, AUS, NZL, IRL, DEU, DNK, SWE, NOR |
| pm25 | 人口暴露PM2.5 | 14/19 | CHN, HKG, TWN, SGP, MYS |
| climate | 气候舒适度 | 0/19 | CHN, HKG, TWN, SGP, MYS, USA, CAN, GBR, AUS, NZL, IRL, NLD, DEU, CHE, DNK, SWE, NOR, FIN, LUX |
| water | 安全饮水可达性 | 16/19 | CHN, TWN, AUS |
| hazard | 自然灾害暴露风险 | 0/19 | CHN, HKG, TWN, SGP, MYS, USA, CAN, GBR, AUS, NZL, IRL, NLD, DEU, CHE, DNK, SWE, NOR, FIN, LUX |
| green | 绿地可达性 | 0/19 | CHN, HKG, TWN, SGP, MYS, USA, CAN, GBR, AUS, NZL, IRL, NLD, DEU, CHE, DNK, SWE, NOR, FIN, LUX |
| life_expectancy | 出生时预期寿命 | 18/19 | TWN |
| healthy_life | 健康预期寿命 | 17/19 | HKG, TWN |
| diabetes | 成人糖尿病患病率 | 14/19 | CHN, HKG, TWN, SGP, MYS |
| fitness | 健身与运动设施可达性 | 0/19 | CHN, HKG, TWN, SGP, MYS, USA, CAN, GBR, AUS, NZL, IRL, NLD, DEU, CHE, DNK, SWE, NOR, FIN, LUX |
| healthy_food | 健康食品可负担性 | 0/19 | CHN, HKG, TWN, SGP, MYS, USA, CAN, GBR, AUS, NZL, IRL, NLD, DEU, CHE, DNK, SWE, NOR, FIN, LUX |
| homicide | 故意杀人率 | 18/19 | TWN |
| theft | 财产犯罪受害率 | 0/19 | CHN, HKG, TWN, SGP, MYS, USA, CAN, GBR, AUS, NZL, IRL, NLD, DEU, CHE, DNK, SWE, NOR, FIN, LUX |
| road_death | 道路交通死亡率 | 17/19 | HKG, TWN |
| night_safety | 夜间独行安全感 | 14/19 | CHN, HKG, TWN, SGP, MYS |
| hate | 仇恨犯罪与骚扰经历 | 0/19 | CHN, HKG, TWN, SGP, MYS, USA, CAN, GBR, AUS, NZL, IRL, NLD, DEU, CHE, DNK, SWE, NOR, FIN, LUX |
| language | 仅中英文生活及就业可行性 | 0/19 | CHN, HKG, TWN, SGP, MYS, USA, CAN, GBR, AUS, NZL, IRL, NLD, DEU, CHE, DNK, SWE, NOR, FIN, LUX |
| support | 缺乏社会支持比例 | 14/19 | CHN, HKG, TWN, SGP, MYS |
| loneliness | 孤独感比例 | 0/19 | CHN, HKG, TWN, SGP, MYS, USA, CAN, GBR, AUS, NZL, IRL, NLD, DEU, CHE, DNK, SWE, NOR, FIN, LUX |
| migrant_gap | 25–54岁本国出生与国外出生就业率差 | 14/19 | CHN, HKG, TWN, SGP, MYS |
| belonging | 社会归属与融入 | 0/19 | CHN, HKG, TWN, SGP, MYS, USA, CAN, GBR, AUS, NZL, IRL, NLD, DEU, CHE, DNK, SWE, NOR, FIN, LUX |
| privacy | 隐私及个人数据保护 | 0/19 | CHN, HKG, TWN, SGP, MYS, USA, CAN, GBR, AUS, NZL, IRL, NLD, DEU, CHE, DNK, SWE, NOR, FIN, LUX |
| rights | 基本权利保障 | 0/19 | CHN, HKG, TWN, SGP, MYS, USA, CAN, GBR, AUS, NZL, IRL, NLD, DEU, CHE, DNK, SWE, NOR, FIN, LUX |
| single | 单身生活社会压力 | 0/19 | CHN, HKG, TWN, SGP, MYS, USA, CAN, GBR, AUS, NZL, IRL, NLD, DEU, CHE, DNK, SWE, NOR, FIN, LUX |
| housing_choice | 租房而非购房的自主性 | 0/19 | CHN, HKG, TWN, SGP, MYS, USA, CAN, GBR, AUS, NZL, IRL, NLD, DEU, CHE, DNK, SWE, NOR, FIN, LUX |
| personal_choice | 生活方式选择自由 | 0/19 | CHN, HKG, TWN, SGP, MYS, USA, CAN, GBR, AUS, NZL, IRL, NLD, DEU, CHE, DNK, SWE, NOR, FIN, LUX |
| leisure | 可自由支配时间 | 0/19 | CHN, HKG, TWN, SGP, MYS, USA, CAN, GBR, AUS, NZL, IRL, NLD, DEU, CHE, DNK, SWE, NOR, FIN, LUX |
| culture | 文化娱乐设施可达性 | 0/19 | CHN, HKG, TWN, SGP, MYS, USA, CAN, GBR, AUS, NZL, IRL, NLD, DEU, CHE, DNK, SWE, NOR, FIN, LUX |
| travel | 国际旅行便利性 | 0/19 | CHN, HKG, TWN, SGP, MYS, USA, CAN, GBR, AUS, NZL, IRL, NLD, DEU, CHE, DNK, SWE, NOR, FIN, LUX |
| hobby | 兴趣社群与活动 | 0/19 | CHN, HKG, TWN, SGP, MYS, USA, CAN, GBR, AUS, NZL, IRL, NLD, DEU, CHE, DNK, SWE, NOR, FIN, LUX |
| life_satisfaction | 总体生活评价（Cantril阶梯） | 19/19 | — |
| pension_net | 平均工资男性净养老金替代率 | 15/19 | HKG, TWN, SGP, MYS |
| pension_age | 模型正常退休年龄（男性） | 15/19 | HKG, TWN, SGP, MYS |
| unemployment_benefit | 失业给付水平及期限 | 0/19 | CHN, HKG, TWN, SGP, MYS, USA, CAN, GBR, AUS, NZL, IRL, NLD, DEU, CHE, DNK, SWE, NOR, FIN, LUX |
| oldage_poverty | 老年相对贫困率 | 14/19 | CHN, HKG, TWN, SGP, MYS |
| longterm_care | 长期护理保障 | 0/19 | CHN, HKG, TWN, SGP, MYS, USA, CAN, GBR, AUS, NZL, IRL, NLD, DEU, CHE, DNK, SWE, NOR, FIN, LUX |
| family_support | 家庭支持与公共教育 | 0/19 | CHN, HKG, TWN, SGP, MYS, USA, CAN, GBR, AUS, NZL, IRL, NLD, DEU, CHE, DNK, SWE, NOR, FIN, LUX |
| rule_of_law | 法治指数 | 17/19 | TWN, CHE |
| governance | 政府效能与政治稳定（政府效能主值） | 18/19 | TWN |
| debt | 政府债务/GDP | 0/19 | CHN, HKG, TWN, SGP, MYS, USA, CAN, GBR, AUS, NZL, IRL, NLD, DEU, CHE, DNK, SWE, NOR, FIN, LUX |
| ageing | 65岁以上人口占比 | 19/19 | — |
| growth | 实际人均GDP增长 | 18/19 | TWN |
| residency | 长期身份路径可规划性 | 0/19 | CHN, HKG, TWN, SGP, MYS, USA, CAN, GBR, AUS, NZL, IRL, NLD, DEU, CHE, DNK, SWE, NOR, FIN, LUX |

## 抓取原始文件校验指纹

以下为本次处理时下载的文件 SHA-256（不再分发完整原始文件；以后源数据修订导致指纹变化是正常的）。手动引用的 OECD、WJP、Demographia 表格按记录中的报告链接和表号复核。

| 数据快照 | SHA-256 |
|---|---|
| ppp_private.raw | `a57ec2cde8899facb7d3025383e95fe495ecd8ba3a00e139900976cec2660218` |
| exchange.raw | `e59ed82eb6ffd04936f5761914399c6ee91c611ce19740686d075fd0b5936789` |
| wb_gov_effect.raw | `05544b2f7c4733c73b7edf22a3df43c610d118ca83c1eff93e745ab9045257b8` |
| wb_gov_stability.raw | `4317f7d5a5ca705f402963f0a522bdf21a6a52c8edf1ddd962db5326e94469c4` |
| wb_catastrophic.raw | `4234173a3aa5d260122b07071d6fb42a52e7a1081b55bbd1c898854e74dbf910` |
| who_hale_all.raw | `b3c63c4d828c6535928279ea8c14eff47174f5dd613f5075be26be7b2e66325d` |
| ilo_age_actual.raw | `528a91056351850954999d32f6e5422b0dd2e52acbfbc7432f8495eb0cf50e0e` |
| ilo_long_all.raw | `3390ba36af5f46206253ebe815a311ca084547cd54d059d90407db5ec4345745` |
| ilo_migrant_all.raw | `a803fa9b78865d3e1f5049d63a227c59f919111877563b1dc6bd2c06000af36f` |
| ilo_collective_all.raw | `4f6a1b40d04a2bd6ecd2bb9727e51ee631e6f7decd5258ac13afc17d6d2e4e19` |
| whreport.raw | `576e382655cec3ae704a0b41cd2c04465b87cd84b7f131a0c4fa26d41f6d8028` |
| wjp2026.raw | `1c7145fbd9f4851a6cab836172332c7f70e499956c6b647b956237e6604ec4ad` |
