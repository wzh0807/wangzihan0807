-- 作者：王子涵
-- 建立时间：2026-12-03
-- 使用模型：DeepSeek-V4.1-Flash
-- 功能名称：wzh_bubei 种子数据脚本
-- 功能简介：导入 11 本词书、165 个单词、demo/admin 两个账号、7 句每日一句，
--           以及 demo 账号的 5 条学习进度、2 条错题与 3 天打卡示例；
--           词书/单词部分由 backend/tools/wzh_export_seed.js 从 wzh_fullstack 导出生成。
-- 使用方式：先执行 wzh_bb_schema.sql，再执行本文件：
--           mysql -uroot -p < wzh_bb_seed.sql
-- 说明：demo 与 admin 的初始密码均为 123456（scrypt 加盐存储，登录后请自行修改）。

SET NAMES utf8mb4;

USE wzh_bubei;

-- ========================= 词书（自动生成） =========================
-- >>> WZH_BOOKS_START
-- 11 本词书：tag 与封面渐变为本项目自定义，total_words 取实际导入词数
INSERT INTO wzh_bb_book (id, name, level, tag, description, total_words, cover_start, cover_end, sort) VALUES
('business', '商务英语词汇', '职场', '职场', '商务邮件、会议、谈判高频词。', 15, '#a3e635', '#4d7c0f', 11),
('cet4', '四级核心词汇', 'CET-4', '考试', '覆盖四级考试核心 2200 词，按考频排序，附带 1000+ 真题例句。', 15, '#3ddc97', '#167a5b', 1),
('cet6', '六级高频词汇', 'CET-6', '考试', '聚焦六级高频 1800 词，搭配词根词缀联想记忆。', 15, '#5b8dff', '#2a3f9e', 2),
('daily', '日常口语 1000', '入门', '口语', '1000 个日常高频词，按生活场景分组。', 15, '#f9a8d4', '#b04a7a', 10),
('gaokao', '高考英语词汇', '高考', '考试', '高考大纲 1500 核心词，含真题例句与固定搭配。', 15, '#f5c451', '#c07a2a', 3),
('gre', 'GRE 核心词汇', 'GRE', '留学', 'GRE 高频学术词汇，覆盖填空与阅读常见考点。', 15, '#e879f9', '#8b2a9e', 9),
('ielts', '雅思核心词汇', 'IELTS 6.5+', '留学', '雅思听说读写四科高频词，按话题分组。', 15, '#4fd1c5', '#1f6f78', 7),
('kaoyan', '考研英语词汇', '考研', '考试', '考研 5500 词大全，附真题长难句解析。', 15, '#b47cff', '#5b2e9e', 4),
('tem4', '专四词汇', 'TEM-4', '考试', '英语专业四级核心词汇，侧重词根词缀与辨析。', 15, '#90caf9', '#3a5f8a', 6),
('toefl', '托福词汇 3500', 'TOEFL 90+', '留学', '托福 3500 学术核心词。', 15, '#6ea8fe', '#1e4fa3', 8),
('zhongkao', '中考英语词汇', '中考', '考试', '覆盖中考大纲核心 800 词，按考频排序，适合打基础。', 15, '#ff8a65', '#b3402a', 5);
-- >>> WZH_BOOKS_END

-- ========================= 单词（自动生成） =========================
-- >>> WZH_WORDS_START
-- 165 个单词：字段与源库对应，pos/derivatives/examples 为 JSON 文本
INSERT INTO wzh_bb_word (id, book_id, word, phonetic_uk, phonetic_us, pos, meaning, meaning_short, root, derivatives, examples, difficulty) VALUES
('w029', 'business', 'leverage', '/ˈliːvərɪdʒ/', '/ˈlevərɪdʒ/', '["n","v"]', '杠杆；影响力；利用', '杠杆', 'lever (杠杆)', '[]', '[{"en":"We can leverage our network to expand the business.","cn":"我们可以利用我们的网络来拓展业务。"}]', 3),
('w031', 'business', 'negotiate', '/nɪˈɡəʊʃieɪt/', '/nɪˈɡoʊʃieɪt/', '["v"]', '谈判，协商；达成协议', '谈判', 'neg (没有)', '["negotiation n. 谈判","negotiator n. 谈判代表"]', '[{"en":"We need to negotiate a better price with the supplier.","cn":"我们需要和供应商协商更好的价格。"}]', 2),
('w2001', 'business', 'breakfast', 'ˈbrekfəst', 'ˈbrekfəst', '["n"]', '早餐；早饭', '早餐', 'break（打破）+ fast（禁食）→打破禁食', '["breakfasts 早餐（复数）","breakfasted 吃早餐（过去式）"]', '[{"en":"I usually have eggs for breakfast.","cn":"我早餐通常吃鸡蛋。"}]', 1),
('w2012', 'business', 'tea', 'tiː', 'tiː', '["n"]', '茶；茶叶', '茶', '源自汉语“茶”的音译', '["teapot 茶壶","teacup 茶杯"]', '[{"en":"Would you like a cup of tea?","cn":"你想来杯茶吗？"}]', 1),
('w2023', 'business', 'knife', 'naɪf', 'naɪf', '["n"]', '刀；餐刀', '刀', '源自古英语 cnif', '["knives 刀（复数）","pocketknife 折叠小刀"]', '[{"en":"Cut the bread with a knife.","cn":"用刀切面包。"}]', 1),
('w2034', 'business', 'hungry', 'ˈhʌŋɡri', 'ˈhʌŋɡri', '["adj"]', '饥饿的；渴望的', '饥饿的', '源自古英语 hungrig', '["hungrier 更饿（比较级）","hungriest 最饿（最高级）"]', '[{"en":"I\'m so hungry that I could eat a horse.","cn":"我饿得能吃下一匹马。"}]', 1),
('w2045', 'business', 'house', 'haʊs', 'haʊs', '["n"]', '房子；住宅', '房子', '源自古英语 hūs', '["houses 房子（复数）","household 家庭"]', '[{"en":"They bought a new house near the park.","cn":"他们在公园附近买了一栋新房子。"}]', 1),
('w2055', 'business', 'book', 'bʊk', 'bʊk', '["n","v"]', '书；书籍；预订', '书', '源自古英语 bōc', '["books 书（复数）","bookstore 书店"]', '[{"en":"I\'m reading an interesting book.","cn":"我正在读一本有趣的书。"}]', 1),
('w2065', 'business', 'computer', '/kəmˈpjuːtə(r)/', '/kəmˈpjuːtər/', '["n"]', '计算机，电脑', '计算机', '来自compute（计算）+ -er（表物）', '["computerize 使计算机化","computation 计算"]', '[{"en":"I use a computer for work.","cn":"我使用电脑工作。"}]', 1),
('w2074', 'business', 'skill', '/skɪl/', '/skɪl/', '["n"]', '技能，技巧；本领', '技能', '古诺尔斯语skil，‘区分，知识’', '["skilled 熟练的","skillful 灵巧的"]', '[{"en":"He has excellent English skills.","cn":"他有出色的英语技能。"}]', 1),
('w2083', 'business', 'service', '/ˈsɜːvɪs/', '/ˈsɜːrvɪs/', '["n","v"]', '服务；维修；服役', '服务', '拉丁语servitium，‘奴隶状态’→服务', '["servant 仆人","serving 服务"]', '[{"en":"The service is excellent.","cn":"服务很好。"}]', 1),
('w2092', 'business', 'apply', '/əˈplaɪ/', '/əˈplaɪ/', '["v"]', '申请；应用；适用', '申请；应用', '拉丁语applicare，‘连接、依附’', '["application 申请；应用","applicant 申请人"]', '[{"en":"Please apply for the position.","cn":"请申请这个职位。"}]', 2),
('w2099', 'business', 'culture', '/ˈkʌltʃə(r)/', '/ˈkʌltʃər/', '["n"]', '文化；教养；种植', '文化', '拉丁语cultura，‘耕作、培养’', '["cultural 文化的","cultured 有教养的"]', '[{"en":"Chinese culture is rich.","cn":"中国文化很丰富。"}]', 2),
('w2102', 'business', 'finance', '/ˈfaɪnæns/', '/ˈfaɪnæns/', '["n","v"]', '金融；财政；为…提供资金', '金融；财政', '古法语finance，‘结束债务’', '["financial 金融的","financing 融资"]', '[{"en":"She works in finance.","cn":"她在金融行业工作。"}]', 2),
('w2104', 'business', 'profit', '/ˈprɒfɪt/', '/ˈprɑːfɪt/', '["n","v"]', '利润；收益；获利', '利润', '拉丁语profectus，‘进展、利益’', '["profitable 有利可图的","nonprofit 非盈利的"]', '[{"en":"The company made a big profit.","cn":"这家公司赚了大利润。"}]', 2),
('w003', 'cet4', 'candidate', '/ˈkændɪdət/', '/ˈkændɪdət/', '["n"]', '候选人；应试者', '候选人', 'cand (白，光亮)', '["candidacy n. 候选资格"]', '[{"en":"There are three candidates for the position.","cn":"这个职位有三名候选人。"}]', 2),
('w004', 'cet4', 'demand', '/dɪˈmɑːnd/', '/dɪˈmænd/', '["n","v"]', '需求；要求；命令', '需求', 'mand (命令)', '["demanding adj. 要求高的"]', '[{"en":"The market demand for new energy vehicles is growing.","cn":"新能源汽车的市场需求在增长。"}]', 1),
('w011', 'cet4', 'necessary', '/ˈnesəsəri/', '/ˈnesəseri/', '["adj"]', '必要的，必需的', '必要的', 'cess (走)', '["necessarily adv. 必然地","necessity n. 必需品"]', '[{"en":"It is necessary to wear a mask in crowded places.","cn":"在拥挤的地方有必要戴口罩。"}]', 2),
('w012', 'cet4', 'obvious', '/ˈɒbviəs/', '/ˈɑːbviəs/', '["adj"]', '明显的，显而易见的', '明显的', 'vi (路)', '["obviously adv. 明显地"]', '[{"en":"The answer is obvious to everyone.","cn":"答案对每个人来说都很明显。"}]', 1),
('w014', 'cet4', 'quality', '/ˈkwɒləti/', '/ˈkwɑːləti/', '["n","adj"]', '质量，品质；高质量的', '质量', 'qual (什么种类)', '["qualify v. 使合格","qualification n. 资格"]', '[{"en":"We prioritize quality over quantity.","cn":"我们优先考虑质量而不是数量。"}]', 1),
('w015', 'cet4', 'recognize', '/ˈrekəɡnaɪz/', '/ˈrekəɡnaɪz/', '["v"]', '认出；承认；表彰', '认出', 'cogn (知道)', '["recognition n. 识别，认可"]', '[{"en":"I didn\'t recognize her with short hair.","cn":"她剪了短发我都没认出她来。"}]', 2),
('w016', 'cet4', 'sufficient', '/səˈfɪʃnt/', '/səˈfɪʃnt/', '["adj"]', '足够的，充足的', '足够的', 'fic (做)', '["sufficiently adv. 足够地","insufficient adj. 不足的"]', '[{"en":"The food is sufficient for ten people.","cn":"食物足够十个人吃。"}]', 2),
('w017', 'cet4', 'tradition', '/trəˈdɪʃn/', '/trəˈdɪʃn/', '["n"]', '传统，惯例', '传统', 'trad (传递)', '["traditional adj. 传统的"]', '[{"en":"It is a tradition to eat dumplings during Spring Festival.","cn":"春节吃饺子是一项传统。"}]', 1),
('w019', 'cet4', 'valuable', '/ˈvæljuəbl/', '/ˈvæljuəbl/', '["adj"]', '有价值的；贵重的', '有价值的', 'val (价值)', '["value n./v. 价值；估价","invaluable adj. 无价的"]', '[{"en":"The internship provided valuable work experience.","cn":"这次实习提供了宝贵的工作经验。"}]', 1),
('w2002', 'cet4', 'lunch', 'lʌntʃ', 'lʌntʃ', '["n"]', '午餐；午饭', '午餐', '源自古英语，意为“厚块食物”', '["lunches 午餐（复数）","lunched 吃午餐（过去式）"]', '[{"en":"We had a delicious lunch at the new restaurant.","cn":"我们在新餐厅吃了一顿美味的午餐。"}]', 1),
('w2013', 'cet4', 'coffee', 'ˈkɒfi', 'ˈkɔːfi', '["n"]', '咖啡', '咖啡', '源自阿拉伯语 qahwa', '["coffees 咖啡（复数）","coffeehouse 咖啡馆"]', '[{"en":"I need a strong coffee to wake up.","cn":"我需要一杯浓咖啡来提神。"}]', 1),
('w2024', 'cet4', 'fork', 'fɔːk', 'fɔːrk', '["n"]', '叉子；餐叉', '叉子', '源自古英语 forca，源自拉丁语 furca', '["forks 叉子（复数）","forklift 叉车"]', '[{"en":"He eats with a fork and knife.","cn":"他用叉子和刀吃饭。"}]', 1),
('w2035', 'cet4', 'thirsty', 'ˈθɜːsti', 'ˈθɜːrsti', '["adj"]', '口渴的；渴望的', '口渴的', '源自古英语 thyrstig', '["thirstier 更渴（比较级）","thirstily 口渴地"]', '[{"en":"After running, I was very thirsty.","cn":"跑步之后我非常口渴。"}]', 1),
('w2046', 'cet4', 'room', 'ruːm', 'ruːm', '["n"]', '房间；空间', '房间', '源自古英语 rūm', '["rooms 房间（复数）","roommate 室友"]', '[{"en":"This room is very bright.","cn":"这个房间很明亮。"}]', 1),
('w2056', 'cet4', 'pen', 'pen', 'pen', '["n"]', '钢笔；笔', '钢笔', '源自拉丁语 penna，意为“羽毛”', '["pens 钢笔（复数）","penholder 笔架"]', '[{"en":"May I borrow your pen?","cn":"我可以借用你的钢笔吗？"}]', 1),
('w007', 'cet6', 'generate', '/ˈdʒenəreɪt/', '/ˈdʒenəreɪt/', '["v"]', '产生，引起；生成', '产生', 'gen (产生)', '["generation n. 一代，产生","generator n. 发电机"]', '[{"en":"The wind farm generates enough electricity for 10000 homes.","cn":"这座风力发电场能为 1 万户家庭供电。"}]', 2),
('w010', 'cet6', 'maintain', '/meɪnˈteɪn/', '/meɪnˈteɪn/', '["v"]', '维持；保养；主张', '维持', 'tain (拿住)', '["maintenance n. 维护"]', '[{"en":"It\'s important to maintain a healthy lifestyle.","cn":"保持健康的生活方式很重要。"}]', 2),
('w013', 'cet6', 'participate', '/pɑːˈtɪsɪpeɪt/', '/pɑːrˈtɪsɪpeɪt/', '["v"]', '参加，参与', '参与', 'part (部分)', '["participation n. 参与","participant n. 参与者"]', '[{"en":"All students are encouraged to participate in the after-school activities.","cn":"鼓励所有学生参加课外活动。"}]', 2),
('w018', 'cet6', 'unique', '/juˈniːk/', '/juˈniːk/', '["adj"]', '独特的，独一无二的', '独特的', 'uni (一)', '["uniqueness n. 独特性"]', '[{"en":"Every snowflake has a unique shape.","cn":"每一片雪花都有独特的形状。"}]', 2),
('w020', 'cet6', 'witness', '/ˈwɪtnəs/', '/ˈwɪtnəs/', '["n","v"]', '目击者，证人；目击', '目击者', 'wit (知道)', '["eyewitness n. 目击者"]', '[{"en":"She witnessed the accident from her window.","cn":"她从窗户目睹了那起事故。"}]', 2),
('w040', 'cet6', 'welfare', '/ˈwelfeə(r)/', '/ˈwelfer/', '["n"]', '福利；幸福；健康', '福利', 'wel (好) + fare (走)', '[]', '[{"en":"The government is committed to improving social welfare.","cn":"政府致力于改善社会福利。"}]', 2),
('w2003', 'cet6', 'dinner', 'ˈdɪnə', 'ˈdɪnər', '["n"]', '晚餐；正餐', '晚餐', '源自古法语 disner，意为“用餐”', '["dinners 晚餐（复数）","dining 用餐（动名词）"]', '[{"en":"My family has dinner together every evening.","cn":"我们家每晚一起用晚餐。"}]', 1),
('w2014', 'cet6', 'sugar', 'ˈʃʊɡə', 'ˈʃʊɡər', '["n"]', '糖；食糖', '糖', '源自梵语 sharkara', '["sugary 含糖的","sugar cane 甘蔗"]', '[{"en":"How much sugar do you want in your tea?","cn":"你的茶里要加多少糖？"}]', 1),
('w2025', 'cet6', 'spoon', 'spuːn', 'spuːn', '["n"]', '勺子；匙', '勺子', '源自古英语 spōn', '["spoons 勺子（复数）","spoonful 一匙的量"]', '[{"en":"Stir the soup with a spoon.","cn":"用勺子搅拌汤。"}]', 1),
('w2036', 'cet6', 'family', 'ˈfæməli', 'ˈfæməli', '["n"]', '家庭；家人', '家庭', '源自拉丁语 familia', '["families 家庭（复数）","family member 家庭成员"]', '[{"en":"My family lives in a small town.","cn":"我的家人住在一个小镇上。"}]', 1),
('w2047', 'cet6', 'kitchen', 'ˈkɪtʃɪn', 'ˈkɪtʃɪn', '["n"]', '厨房', '厨房', '源自拉丁语 coquina', '["kitchens 厨房（复数）","kitchenware 厨房用具"]', '[{"en":"My mother is in the kitchen cooking dinner.","cn":"我妈妈在厨房做晚饭。"}]', 1),
('w2057', 'cet6', 'pencil', 'ˈpensl', 'ˈpensl', '["n"]', '铅笔', '铅笔', '源自拉丁语 penicillus，意为“小刷子”', '["pencils 铅笔（复数）","pencil case 铅笔盒"]', '[{"en":"She wrote the notes with a pencil.","cn":"她用铅笔写笔记。"}]', 1),
('w2066', 'cet6', 'business', '/ˈbɪznəs/', '/ˈbɪznəs/', '["n"]', '商业，生意；企业；事务', '商业；生意', '古英语bisig（忙碌）+ -ness（名词后缀）', '["businessman 商人","busy 忙碌的"]', '[{"en":"She runs a small business.","cn":"她经营一家小企业。"}]', 1),
('w2075', 'cet6', 'education', '/ˌedʒuˈkeɪʃn/', '/ˌedʒuˈkeɪʃn/', '["n"]', '教育；培养；教育学', '教育', '拉丁语educare，‘引出、培养’', '["educate 教育","educational 教育的"]', '[{"en":"Education is important for everyone.","cn":"教育对每个人都很重要。"}]', 1),
('w2084', 'cet6', 'customer', '/ˈkʌstəmə(r)/', '/ˈkʌstəmər/', '["n"]', '顾客，客户', '顾客', 'custom（习惯）+ -er，按习惯购买的人', '["custom 习俗","customize 定制"]', '[{"en":"The customer is always right.","cn":"顾客总是对的。"}]', 1),
('w001', 'daily', 'accept', '/əkˈsept/', '/əkˈsept/', '["v"]', '接受，同意；承认', '接受', 'cap/cept (拿，取)', '["acceptance n. 接受","acceptable adj. 可接受的"]', '[{"en":"She accepted the job offer without hesitation.","cn":"她毫不犹豫地接受了这份工作邀请。"}]', 1),
('w002', 'daily', 'benefit', '/ˈbenɪfɪt/', '/ˈbenɪfɪt/', '["n","v"]', '利益，好处；有益于', '好处', 'bene (好)', '["beneficial adj. 有益的"]', '[{"en":"Regular exercise benefits both body and mind.","cn":"经常锻炼有益于身心。"}]', 1),
('w005', 'daily', 'essential', '/ɪˈsenʃl/', '/ɪˈsenʃl/', '["adj","n"]', '必要的；本质的；必需品', '必要的', 'ess (存在)', '["essence n. 本质"]', '[{"en":"Water is essential for all living things.","cn":"水对所有生物都是必不可少的。"}]', 2),
('w009', 'daily', 'knowledge', '/ˈnɒlɪdʒ/', '/ˈnɑːlɪdʒ/', '["n"]', '知识，学问；了解', '知识', 'gn/know (知道)', '["knowledgeable adj. 博学的"]', '[{"en":"Knowledge is power.","cn":"知识就是力量。"}]', 1),
('w2004', 'daily', 'water', 'ˈwɔːtə', 'ˈwɔːtər', '["n","v"]', '水；浇水；供水', '水', '源自原始日耳曼语 watar', '["watered 浇水的（过去式）","waterproof 防水的"]', '[{"en":"Drink plenty of water every day.","cn":"每天要喝足够的水。"}]', 1),
('w2015', 'daily', 'salt', 'sɔːlt', 'sɔːlt', '["n","v"]', '盐；加盐于', '盐', '源自古英语 sealt', '["salty 咸的","saltwater 盐水"]', '[{"en":"The soup needs more salt.","cn":"这汤需要多加点盐。"}]', 1),
('w2026', 'daily', 'plate', 'pleɪt', 'pleɪt', '["n"]', '盘子；碟子', '盘子', '源自古法语 plate，意为“金属板”', '["plates 盘子（复数）","plateful 一盘之量"]', '[{"en":"The waiter put the food on a plate.","cn":"服务员把食物放在盘子里。"}]', 1),
('w2037', 'daily', 'mother', 'ˈmʌðə', 'ˈmʌðər', '["n"]', '母亲；妈妈', '母亲', '源自古英语 mōdor', '["motherhood 母性","motherly 慈母般的"]', '[{"en":"My mother cooks very well.","cn":"我妈妈做饭很好。"}]', 1),
('w2048', 'daily', 'bedroom', 'ˈbedruːm', 'ˈbedruːm', '["n"]', '卧室', '卧室', 'bed（床）+ room（房间）', '["bedrooms 卧室（复数）","bedroom furniture 卧室家具"]', '[{"en":"I sleep in my bedroom at night.","cn":"我晚上在卧室睡觉。"}]', 1),
('w2058', 'daily', 'desk', 'desk', 'desk', '["n"]', '书桌；课桌', '书桌', '源自中世纪拉丁语 desca', '["desks 书桌（复数）","desk lamp 台灯"]', '[{"en":"There is a computer on the desk.","cn":"桌上有一台电脑。"}]', 1),
('w2067', 'daily', 'project', '/ˈprɒdʒekt/', '/ˈprɑːdʒekt/', '["n","v"]', '项目，工程；计划；投射', '项目；计划', '拉丁语proicere，‘向前抛出’，引申为计划', '["projection 投影；预测","projector 投影仪"]', '[{"en":"We are working on a new project.","cn":"我们正在做一个新项目。"}]', 2),
('w2076', 'daily', 'university', '/ˌjuːnɪˈvɜːsəti/', '/ˌjuːnɪˈvɜːrsəti/', '["n"]', '大学；综合性大学', '大学', '拉丁语universitas，‘全体、社团’', '["universal 普遍的","university student 大学生"]', '[{"en":"She studies at a university.","cn":"她在大学学习。"}]', 1),
('w2085', 'daily', 'design', '/dɪˈzaɪn/', '/dɪˈzaɪn/', '["n","v"]', '设计；图案；构思', '设计', '拉丁语designare，‘标记、指定’', '["designer 设计师","designing 设计"]', '[{"en":"She designed a new logo.","cn":"她设计了一个新标志。"}]', 1),
('w2093', 'daily', 'internship', '/ˈɪntɜːnʃɪp/', '/ˈɪntɜːrnʃɪp/', '["n"]', '实习；实习期', '实习', 'intern（实习生）+ -ship（身份）', '["intern 实习生","external 外部的"]', '[{"en":"He did an internship at a startup.","cn":"他在一家创业公司实习。"}]', 2),
('w2100', 'daily', 'society', '/səˈsaɪəti/', '/səˈsaɪəti/', '["n"]', '社会；社团；交往', '社会', '拉丁语societas，‘伙伴关系’', '["social 社会的","sociology 社会学"]', '[{"en":"We live in a modern society.","cn":"我们生活在现代社会。"}]', 2),
('gk001', 'gaokao', 'accept', '/əkˈsept/', '/əkˈsept/', '["v"]', '接受，同意；承认', '接受', 'cap/cept (拿，取)', '["acceptance n. 接受","acceptable adj. 可接受的"]', '[{"en":"She accepted the job offer without hesitation.","cn":"她毫不犹豫地接受了这份工作邀请。"}]', 1),
('gk002', 'gaokao', 'benefit', '/ˈbenɪfɪt/', '/ˈbenɪfɪt/', '["n","v"]', '利益，好处；有益于', '好处', 'bene (好)', '["beneficial adj. 有益的"]', '[{"en":"Regular exercise benefits both body and mind.","cn":"经常锻炼有益于身心。"}]', 1),
('gk003', 'gaokao', 'candidate', '/ˈkændɪdət/', '/ˈkændɪdət/', '["n"]', '候选人；应试者', '候选人', 'cand (白，光亮)', '["candidacy n. 候选资格"]', '[{"en":"There are three candidates for the position.","cn":"这个职位有三名候选人。"}]', 2),
('gk005', 'gaokao', 'essential', '/ɪˈsenʃl/', '/ɪˈsenʃl/', '["adj","n"]', '必要的；本质的；必需品', '必要的', 'ess (存在)', '["essence n. 本质"]', '[{"en":"Water is essential for all living things.","cn":"水对所有生物都是必不可少的。"}]', 2),
('gk009', 'gaokao', 'knowledge', '/ˈnɒlɪdʒ/', '/ˈnɑːlɪdʒ/', '["n"]', '知识，学问；了解', '知识', 'gn/know (知道)', '["knowledgeable adj. 博学的"]', '[{"en":"Knowledge is power.","cn":"知识就是力量。"}]', 1),
('w2005', 'gaokao', 'milk', 'mɪlk', 'mɪlk', '["n","v"]', '牛奶；挤奶', '牛奶', '源自古英语 meolc', '["milky 牛奶的；乳白的","milked 挤奶（过去式）"]', '[{"en":"She drinks a glass of milk before bed.","cn":"她睡前喝一杯牛奶。"}]', 1),
('w2016', 'gaokao', 'meat', 'miːt', 'miːt', '["n"]', '肉；肉类', '肉', '源自古英语 mete，意为“食物”', '["meaty 肉多的","meatball 肉丸"]', '[{"en":"I don\'t eat meat on Fridays.","cn":"我星期五不吃肉。"}]', 1),
('w2027', 'gaokao', 'bowl', 'bəʊl', 'boʊl', '["n"]', '碗；钵', '碗', '源自古英语 bolla', '["bowls 碗（复数）","bowlful 一碗之量"]', '[{"en":"He ate a bowl of rice.","cn":"他吃了一碗米饭。"}]', 1),
('w2038', 'gaokao', 'father', 'ˈfɑːðə', 'ˈfɑːðər', '["n"]', '父亲；爸爸', '父亲', '源自古英语 fæder', '["fatherhood 父性","fatherly 慈父般的"]', '[{"en":"His father works in a bank.","cn":"他父亲在一家银行工作。"}]', 1),
('w2049', 'gaokao', 'bathroom', 'ˈbɑːθruːm', 'ˈbæθruːm', '["n"]', '浴室；卫生间', '卫生间', 'bath（浴）+ room（房间）', '["bathrooms 卫生间（复数）","bathroom mirror 浴室镜子"]', '[{"en":"He is in the bathroom taking a shower.","cn":"他在浴室洗澡。"}]', 1),
('w2059', 'gaokao', 'chair', 'tʃeə', 'tʃer', '["n"]', '椅子', '椅子', '源自拉丁语 cathedra', '["chairs 椅子（复数）","armchair 扶手椅"]', '[{"en":"Please sit on the chair.","cn":"请坐在椅子上。"}]', 1),
('w2068', 'gaokao', 'team', '/tiːm/', '/tiːm/', '["n","v"]', '团队，队伍；合作', '团队', '古英语team，‘一组拉车的牲畜’，后指一组人', '["teammate 队友","teamwork 团队合作"]', '[{"en":"Our team won the match.","cn":"我们队赢了比赛。"}]', 1),
('w2077', 'gaokao', 'exam', '/ɪɡˈzæm/', '/ɪɡˈzæm/', '["n"]', '考试；检查', '考试', 'examination的缩写，源自拉丁语examinare', '["examine 检查","examination 考试"]', '[{"en":"I have an exam tomorrow.","cn":"我明天有考试。"}]', 1),
('w2086', 'gaokao', 'engineer', '/ˌendʒɪˈnɪə(r)/', '/ˌendʒɪˈnɪr/', '["n","v"]', '工程师；设计，建造', '工程师', '拉丁语ingenium，‘才智、创造’', '["engineering 工程学","engine 发动机"]', '[{"en":"He is a software engineer.","cn":"他是一名软件工程师。"}]', 2),
('w2094', 'gaokao', 'training', '/ˈtreɪnɪŋ/', '/ˈtreɪnɪŋ/', '["n"]', '训练；培训', '培训', 'train（训练）+ -ing', '["train 训练；火车","trainer 教练"]', '[{"en":"The training lasts three days.","cn":"培训持续三天。"}]', 1),
('gre003', 'gre', 'candidate', '/ˈkændɪdət/', '/ˈkændɪdət/', '["n"]', '候选人；应试者', '候选人', 'cand (白，光亮)', '["candidacy n. 候选资格"]', '[{"en":"There are three candidates for the position.","cn":"这个职位有三名候选人。"}]', 2),
('gre006', 'gre', 'fundamental', '/ˌfʌndəˈmentl/', '/ˌfʌndəˈmentl/', '["adj","n"]', '基本的，根本的；基本原则', '根本的', 'fund (底，基础)', '["fundamentally adv. 根本地"]', '[{"en":"There is a fundamental difference between the two theories.","cn":"这两种理论之间存在根本差异。"}]', 3),
('gre008', 'gre', 'implement', '/ˈɪmplɪment/', '/ˈɪmplɪment/', '["v","n"]', '实施，执行；工具', '实施', 'ple (满)', '["implementation n. 实施"]', '[{"en":"The company will implement new policies next month.","cn":"公司下个月将实施新政策。"}]', 3),
('gre021', 'gre', 'abstract', '/ˈæbstrækt/', '/ˈæbstrækt/', '["adj","n","v"]', '抽象的；摘要；提取', '抽象的', 'tract (拉)', '["abstraction n. 抽象"]', '[{"en":"The concept is too abstract for children to understand.","cn":"这个概念太抽象，孩子们无法理解。"}]', 3),
('gre023', 'gre', 'compile', '/kəmˈpaɪl/', '/kəmˈpaɪl/', '["v"]', '汇编，编纂；编译', '汇编', 'pile (堆)', '["compilation n. 汇编","compiler n. 编译器"]', '[{"en":"Scientists compiled data from over 100 studies.","cn":"科学家汇编了 100 多项研究的数据。"}]', 3),
('w2006', 'gre', 'bread', 'bred', 'bred', '["n"]', '面包；食物', '面包', '源自古英语 brēad', '["breads 面包（复数）","breadcrumb 面包屑"]', '[{"en":"I bought a loaf of bread from the bakery.","cn":"我从面包店买了一条面包。"}]', 1),
('w2017', 'gre', 'vegetable', 'ˈvedʒtəbl', 'ˈvedʒtəbl', '["n"]', '蔬菜', '蔬菜', '源自拉丁语 vegetabilis，意为“有生命的”', '["vegetables 蔬菜（复数）","vegetarian 素食者"]', '[{"en":"You should eat more vegetables every day.","cn":"你每天应该多吃蔬菜。"}]', 1),
('w2028', 'gre', 'cup', 'kʌp', 'kʌp', '["n"]', '杯子；茶杯', '杯子', '源自古英语 cuppe', '["cups 杯子（复数）","cupful 一杯之量"]', '[{"en":"May I have a cup of coffee?","cn":"我可以来一杯咖啡吗？"}]', 1),
('w2039', 'gre', 'parent', 'ˈpeərənt', 'ˈperənt', '["n"]', '父/母；家长', '父母', '源自拉丁语 parēns，意为“生育者”', '["parents 父母（复数）","parental 父母的"]', '[{"en":"Both my parents are teachers.","cn":"我父母都是教师。"}]', 1),
('w2050', 'gre', 'school', 'skuːl', 'skuːl', '["n"]', '学校；上学', '学校', '源自希腊语 skholē，意为“闲暇”', '["schools 学校（复数）","schoolbag 书包"]', '[{"en":"The children go to school by bus.","cn":"孩子们坐公交车上学。"}]', 1),
('w2060', 'gre', 'blackboard', 'ˈblækbɔːd', 'ˈblækbɔːrd', '["n"]', '黑板', '黑板', 'black（黑色）+ board（板）', '["blackboards 黑板（复数）","blackboard eraser 黑板擦"]', '[{"en":"The teacher wrote on the blackboard.","cn":"老师写在黑板上。"}]', 1),
('w2069', 'gre', 'meeting', '/ˈmiːtɪŋ/', '/ˈmiːtɪŋ/', '["n"]', '会议，集会；会面', '会议', '来自meet（遇见）+ -ing', '["meet 遇见","meeting room 会议室"]', '[{"en":"We have a meeting at 10 o\'clock.","cn":"我们十点开会。"}]', 1),
('w2078', 'gre', 'career', '/kəˈrɪə(r)/', '/kəˈrɪr/', '["n"]', '职业，生涯；事业', '职业；生涯', '法语carrière，‘道路’，引申为职业生涯', '["careerist 野心家","career-oriented 以事业为导向的"]', '[{"en":"She has a successful career in law.","cn":"她在法律界有成功的事业。"}]', 2),
('w2087', 'gre', 'research', '/rɪˈsɜːtʃ/', '/rɪˈsɜːrtʃ/', '["n","v"]', '研究，调查', '研究', '古法语recercher，‘再寻找’', '["researcher 研究员","researchable 可研究的"]', '[{"en":"She is doing research on climate.","cn":"她正在做气候研究。"}]', 2),
('w2095', 'gre', 'language', '/ˈlæŋɡwɪdʒ/', '/ˈlæŋɡwɪdʒ/', '["n"]', '语言；单词；措辞', '语言', '拉丁语lingua，‘舌头、语言’', '["linguistic 语言的","language learner 语言学习者"]', '[{"en":"English is a global language.","cn":"英语是一种全球语言。"}]', 1),
('w022', 'ielts', 'benchmark', '/ˈbentʃmɑːk/', '/ˈbentʃmɑːrk/', '["n","v"]', '基准，标杆；以...为基准', '基准', 'bench + mark', '[]', '[{"en":"This product sets a new benchmark for quality.","cn":"这款产品树立了新的质量标杆。"}]', 3),
('w024', 'ielts', 'database', '/ˈdeɪtəbeɪs/', '/ˈdeɪtəbeɪs/', '["n"]', '数据库', '数据库', 'data + base', '[]', '[{"en":"All user information is stored in a secure database.","cn":"所有用户信息都存储在安全的数据库中。"}]', 2),
('w028', 'ielts', 'incentive', '/ɪnˈsentɪv/', '/ɪnˈsentɪv/', '["n"]', '激励，刺激；诱因', '激励', 'cent (唱)', '[]', '[{"en":"The company offers bonuses as an incentive to work harder.","cn":"公司提供奖金作为努力工作的激励。"}]', 3),
('w032', 'ielts', 'optimize', '/ˈɒptɪmaɪz/', '/ˈɑːptɪmaɪz/', '["v"]', '优化；使最优化', '优化', 'opt (最好)', '["optimization n. 优化","optimal adj. 最优的"]', '[{"en":"We need to optimize our website for mobile users.","cn":"我们需要为移动用户优化我们的网站。"}]', 2),
('w034', 'ielts', 'query', '/ˈkwɪəri/', '/ˈkwɪri/', '["n","v"]', '查询；疑问；询问', '查询', 'quer (询问)', '[]', '[{"en":"Users can query the database in real time.","cn":"用户可以实时查询数据库。"}]', 2),
('w037', 'ielts', 'transition', '/trænˈzɪʃn/', '/trænˈzɪʃn/', '["n","v"]', '过渡；转变', '过渡', 'trans (穿过)', '["transitional adj. 过渡的"]', '[{"en":"The transition from school to work can be challenging.","cn":"从学校到职场的过渡可能很有挑战性。"}]', 3),
('w2007', 'ielts', 'rice', 'raɪs', 'raɪs', '["n"]', '米饭；稻米', '米饭', '源自古法语 ris', '["rices 稻米（复数）","ricefield 稻田"]', '[{"en":"We eat rice almost every day.","cn":"我们几乎每天都吃米饭。"}]', 1),
('w2018', 'ielts', 'fruit', 'fruːt', 'fruːt', '["n"]', '水果；果实', '水果', '源自拉丁语 fructus', '["fruits 水果（复数）","fruitful 富有成效的"]', '[{"en":"She buys fresh fruit from the market.","cn":"她从市场买新鲜水果。"}]', 1),
('w2029', 'ielts', 'glass', 'ɡlɑːs', 'ɡlæs', '["n"]', '玻璃；玻璃杯', '玻璃杯', '源自古英语 glæs', '["glasses 玻璃杯；眼镜","glass bottle 玻璃瓶"]', '[{"en":"She drank a glass of water.","cn":"她喝了一杯水。"}]', 1),
('w2040', 'ielts', 'brother', 'ˈbrʌðə', 'ˈbrʌðər', '["n"]', '兄弟；哥哥；弟弟', '兄弟', '源自古英语 brōthor', '["brothers 兄弟（复数）","brotherhood 兄弟情谊"]', '[{"en":"I have two brothers and one sister.","cn":"我有两个兄弟和一个姐妹。"}]', 1),
('w2051', 'ielts', 'teacher', 'ˈtiːtʃə', 'ˈtiːtʃər', '["n"]', '教师；老师', '老师', 'teach（教）+ -er（表人）', '["teachers 教师（复数）","teacher\'s desk 讲台"]', '[{"en":"Our English teacher is very kind.","cn":"我们的英语老师非常和蔼。"}]', 1),
('w2061', 'ielts', 'study', '/ˈstʌdi/', '/ˈstʌdi/', '["v","n"]', '学习，研究；书房', '学习；研究', '源自拉丁语studium，意为‘热忱、钻研’', '["student 学生","studious 好学的"]', '[{"en":"She studies English every day.","cn":"她每天学习英语。"}]', 1),
('w2070', 'ielts', 'email', '/ˈiːmeɪl/', '/ˈiːmeɪl/', '["n","v"]', '电子邮件；给…发电子邮件', '电子邮件', 'electronic（电子）+ mail（邮件）的缩写', '["e-mail 电子邮件","mail 邮件"]', '[{"en":"Please send me an email.","cn":"请给我发一封电子邮件。"}]', 1),
('w2079', 'ielts', 'manager', '/ˈmænɪdʒə(r)/', '/ˈmænɪdʒər/', '["n"]', '经理；管理人员；经纪人', '经理', 'manage（管理）+ -er（人）', '["management 管理","manageable 可管理的"]', '[{"en":"The manager is in a meeting.","cn":"经理正在开会。"}]', 1),
('w2088', 'ielts', 'report', '/rɪˈpɔːt/', '/rɪˈpɔːrt/', '["n","v"]', '报告；报道；汇报', '报告', '拉丁语reportare，‘带回’', '["reporter 记者","reportedly 据报道"]', '[{"en":"Please write a report on sales.","cn":"请写一份销售报告。"}]', 1),
('w023', 'kaoyan', 'compile', '/kəmˈpaɪl/', '/kəmˈpaɪl/', '["v"]', '汇编，编纂；编译', '汇编', 'pile (堆)', '["compilation n. 汇编","compiler n. 编译器"]', '[{"en":"Scientists compiled data from over 100 studies.","cn":"科学家汇编了 100 多项研究的数据。"}]', 3),
('w025', 'kaoyan', 'explicit', '/ɪkˈsplɪsɪt/', '/ɪkˈsplɪsɪt/', '["adj"]', '明确的，清楚的；直言的', '明确的', 'plic (折叠)', '["explicitly adv. 明确地","implicit adj. 含蓄的"]', '[{"en":"The instructions were not explicit enough.","cn":"说明不够明确。"}]', 3),
('w026', 'kaoyan', 'framework', '/ˈfreɪmwɜːk/', '/ˈfreɪmwɜːrk/', '["n"]', '框架，结构；基准体系', '框架', 'frame + work', '[]', '[{"en":"We need to establish a legal framework for data protection.","cn":"我们需要建立数据保护的法律框架。"}]', 3),
('w027', 'kaoyan', 'genuine', '/ˈdʒenjuɪn/', '/ˈdʒenjuɪn/', '["adj"]', '真正的，真诚的；非伪造的', '真正的', 'gen (产生)', '["genuinely adv. 真诚地"]', '[{"en":"She showed genuine concern for her students.","cn":"她对学生表现出真诚的关心。"}]', 2),
('w030', 'kaoyan', 'methodology', '/ˌmeθəˈdɒlədʒi/', '/ˌmeθəˈdɑːlədʒi/', '["n"]', '方法论；研究方法', '方法论', 'method + logy', '["methodological adj. 方法论的"]', '[{"en":"The methodology used in this study is sound.","cn":"这项研究使用的方法论是可靠的。"}]', 4),
('w033', 'kaoyan', 'paradigm', '/ˈpærədaɪm/', '/ˈpærədaɪm/', '["n"]', '范式，典范；思维模式', '范式', 'para (旁边) + digm (显示)', '["paradigmatic adj. 范式的"]', '[{"en":"The discovery led to a paradigm shift in physics.","cn":"这一发现导致了物理学的范式转变。"}]', 4),
('w035', 'kaoyan', 'rigorous', '/ˈrɪɡərəs/', '/ˈrɪɡərəs/', '["adj"]', '严格的，严谨的；严密的', '严谨的', 'rig (直)', '["rigor n. 严格","rigorously adv. 严格地"]', '[{"en":"Scientists follow rigorous methods to ensure accuracy.","cn":"科学家遵循严谨的方法以确保准确性。"}]', 3),
('w036', 'kaoyan', 'synthesize', '/ˈsɪnθəsaɪz/', '/ˈsɪnθəsaɪz/', '["v"]', '合成；综合', '合成', 'syn (一起) + thes (放置)', '["synthesis n. 合成","synthetic adj. 合成的"]', '[{"en":"The chemist synthesized a new compound.","cn":"化学家合成了一种新化合物。"}]', 4),
('w038', 'kaoyan', 'undertake', '/ˌʌndəˈteɪk/', '/ˌʌndərˈteɪk/', '["v"]', '承担；从事；承诺', '承担', 'under + take', '["undertaking n. 事业，承诺"]', '[{"en":"He undertook the responsibility of leading the team.","cn":"他承担了带领团队的责任。"}]', 3),
('w039', 'kaoyan', 'validate', '/ˈvælɪdeɪt/', '/ˈvælɪdeɪt/', '["v"]', '验证；使有效；认可', '验证', 'val (价值)', '["validation n. 验证","invalid adj. 无效的"]', '[{"en":"Experiments are needed to validate the hypothesis.","cn":"需要实验来验证这一假设。"}]', 3),
('w041', 'kaoyan', 'yield', '/jiːld/', '/jiːld/', '["v","n"]', '产生；屈服；产量', '产生', 'yield (支付)', '[]', '[{"en":"The investment yielded a high return.","cn":"这项投资产生了高回报。"}]', 2),
('w2008', 'kaoyan', 'egg', 'eɡ', 'eɡ', '["n"]', '鸡蛋；卵', '鸡蛋', '源自古诺尔斯语 egg', '["eggs 鸡蛋（复数）","egghead 书呆子"]', '[{"en":"He fried two eggs for breakfast.","cn":"他煎了两个鸡蛋当早餐。"}]', 1),
('w2019', 'kaoyan', 'juice', 'dʒuːs', 'dʒuːs', '["n"]', '果汁；果汁饮料', '果汁', '源自古法语 jus', '["juices 果汁（复数）","juicy 多汁的"]', '[{"en":"I prefer orange juice to apple juice.","cn":"比起苹果汁，我更喜欢橙汁。"}]', 1),
('w2030', 'kaoyan', 'bottle', 'ˈbɒtl', 'ˈbɑːtl', '["n"]', '瓶子', '瓶子', '源自拉丁语 butticula', '["bottles 瓶子（复数）","bottled 瓶装的"]', '[{"en":"This bottle is full of milk.","cn":"这个瓶子装满了牛奶。"}]', 1),
('w2041', 'kaoyan', 'sister', 'ˈsɪstə', 'ˈsɪstər', '["n"]', '姐妹；姐姐；妹妹', '姐妹', '源自古英语 sweostor', '["sisters 姐妹（复数）","sisterhood 姐妹情谊"]', '[{"en":"My sister is younger than me.","cn":"我妹妹比我小。"}]', 1),
('t4003', 'tem4', 'candidate', '/ˈkændɪdət/', '/ˈkændɪdət/', '["n"]', '候选人；应试者', '候选人', 'cand (白，光亮)', '["candidacy n. 候选资格"]', '[{"en":"There are three candidates for the position.","cn":"这个职位有三名候选人。"}]', 2),
('t4006', 'tem4', 'fundamental', '/ˌfʌndəˈmentl/', '/ˌfʌndəˈmentl/', '["adj","n"]', '基本的，根本的；基本原则', '根本的', 'fund (底，基础)', '["fundamentally adv. 根本地"]', '[{"en":"There is a fundamental difference between the two theories.","cn":"这两种理论之间存在根本差异。"}]', 3),
('t4008', 'tem4', 'implement', '/ˈɪmplɪment/', '/ˈɪmplɪment/', '["v","n"]', '实施，执行；工具', '实施', 'ple (满)', '["implementation n. 实施"]', '[{"en":"The company will implement new policies next month.","cn":"公司下个月将实施新政策。"}]', 3),
('t4021', 'tem4', 'abstract', '/ˈæbstrækt/', '/ˈæbstrækt/', '["adj","n","v"]', '抽象的；摘要；提取', '抽象的', 'tract (拉)', '["abstraction n. 抽象"]', '[{"en":"The concept is too abstract for children to understand.","cn":"这个概念太抽象，孩子们无法理解。"}]', 3),
('t4023', 'tem4', 'compile', '/kəmˈpaɪl/', '/kəmˈpaɪl/', '["v"]', '汇编，编纂；编译', '汇编', 'pile (堆)', '["compilation n. 汇编","compiler n. 编译器"]', '[{"en":"Scientists compiled data from over 100 studies.","cn":"科学家汇编了 100 多项研究的数据。"}]', 3),
('w2009', 'tem4', 'apple', 'ˈæpl', 'ˈæpl', '["n"]', '苹果', '苹果', '源自古英语 æppel', '["apples 苹果（复数）","apple juice 苹果汁"]', '[{"en":"An apple a day keeps the doctor away.","cn":"一天一苹果，医生远离我。"}]', 1),
('w2020', 'tem4', 'candy', 'ˈkændi', 'ˈkændi', '["n"]', '糖果', '糖果', '源自阿拉伯语 qandi，意为“用糖蜜的”', '["candies 糖果（复数）","candy store 糖果店"]', '[{"en":"The kids love eating candy.","cn":"孩子们喜欢吃糖果。"}]', 1),
('w2031', 'tem4', 'restaurant', 'ˈrestrɒnt', 'ˈrestərɑːnt', '["n"]', '餐馆；饭店', '餐馆', '源自法语 restaurant，原意为“恢复体力的食物”', '["restaurants 餐馆（复数）","restaurateur 餐馆老板"]', '[{"en":"We had dinner at a Chinese restaurant.","cn":"我们在一家中国餐馆吃了晚餐。"}]', 1),
('w2042', 'tem4', 'baby', 'ˈbeɪbi', 'ˈbeɪbi', '["n"]', '婴儿；宝贝', '婴儿', '可能源自 babys，模仿婴儿发音', '["babies 婴儿（复数）","babyhood 婴儿期"]', '[{"en":"The baby is crying.","cn":"婴儿在哭。"}]', 1),
('w2052', 'tem4', 'student', 'ˈstjuːdnt', 'ˈstuːdnt', '["n"]', '学生；学员', '学生', '源自拉丁语 studēre，意为“学习”', '["students 学生（复数）","student body 全体学生"]', '[{"en":"She is a diligent student.","cn":"她是一个勤奋的学生。"}]', 1),
('w2062', 'tem4', 'learn', '/lɜːn/', '/lɜːrn/', '["v"]', '学习，学会；得知', '学习；得知', '古英语leornian，与‘足迹’相关，引申为通过学习获取知识', '["learner 学习者","learning 学习"]', '[{"en":"We learn from our mistakes.","cn":"我们从错误中学习。"}]', 1),
('w2071', 'tem4', 'technology', '/tekˈnɒlədʒi/', '/tekˈnɑːlədʒi/', '["n"]', '技术，科技；工艺', '技术；科技', '希腊语techne（技艺）+ logia（学问）', '["technological 技术的","technologist 技术专家"]', '[{"en":"Technology changes our lives.","cn":"科技改变了我们的生活。"}]', 1),
('w2080', 'tem4', 'company', '/ˈkʌmpəni/', '/ˈkʌmpəni/', '["n"]', '公司；陪伴；同伴', '公司', '拉丁语com-（一起）+ panis（面包），‘共食者’', '["companion 同伴","accompany 陪伴"]', '[{"en":"He works for a big company.","cn":"他在一家大公司工作。"}]', 1),
('w2089', 'tem4', 'presentation', '/ˌpreznˈteɪʃn/', '/ˌpriːzenˈteɪʃn/', '["n"]', '展示，演示；陈述；赠送', '演示；展示', '拉丁语praesentare，‘呈现’', '["present 展示；礼物","presenter 主持人"]', '[{"en":"I have a presentation today.","cn":"我今天有一个演示。"}]', 2),
('w2096', 'tem4', 'science', '/ˈsaɪəns/', '/ˈsaɪəns/', '["n"]', '科学；学科', '科学', '拉丁语scientia，‘知识’', '["scientist 科学家","scientific 科学的"]', '[{"en":"Science is changing the world.","cn":"科学正在改变世界。"}]', 1),
('w006', 'toefl', 'fundamental', '/ˌfʌndəˈmentl/', '/ˌfʌndəˈmentl/', '["adj","n"]', '基本的，根本的；基本原则', '根本的', 'fund (底，基础)', '["fundamentally adv. 根本地"]', '[{"en":"There is a fundamental difference between the two theories.","cn":"这两种理论之间存在根本差异。"}]', 3),
('w008', 'toefl', 'implement', '/ˈɪmplɪment/', '/ˈɪmplɪment/', '["v","n"]', '实施，执行；工具', '实施', 'ple (满)', '["implementation n. 实施"]', '[{"en":"The company will implement new policies next month.","cn":"公司下个月将实施新政策。"}]', 3),
('w021', 'toefl', 'abstract', '/ˈæbstrækt/', '/ˈæbstrækt/', '["adj","n","v"]', '抽象的；摘要；提取', '抽象的', 'tract (拉)', '["abstraction n. 抽象"]', '[{"en":"The concept is too abstract for children to understand.","cn":"这个概念太抽象，孩子们无法理解。"}]', 3),
('w2010', 'toefl', 'banana', 'bəˈnɑːnə', 'bəˈnænə', '["n"]', '香蕉', '香蕉', '源自葡萄牙语或西班牙语，来自非洲语言', '["bananas 香蕉（复数）","banana split 香蕉船（甜品）"]', '[{"en":"The monkey is eating a banana.","cn":"猴子正在吃香蕉。"}]', 1),
('w2021', 'toefl', 'cookie', 'ˈkʊki', 'ˈkʊki', '["n"]', '饼干；曲奇', '饼干', '源自荷兰语 koekje，意为“小蛋糕”', '["cookies 饼干（复数）","cookie jar 饼干罐"]', '[{"en":"Would you like a chocolate chip cookie?","cn":"你想吃一块巧克力碎片饼干吗？"}]', 1),
('w2032', 'toefl', 'cook', 'kʊk', 'kʊk', '["v","n"]', '烹饪；做饭；厨师', '烹饪/厨师', '源自古英语 cōc，源自拉丁语 coquus', '["cooked 烹饪过的（过去式）","cooker 炊具"]', '[{"en":"My father cooks dinner every Sunday.","cn":"我父亲每个星期天做晚餐。"}]', 1),
('w2043', 'toefl', 'child', 'tʃaɪld', 'tʃaɪld', '["n"]', '孩子；儿童', '孩子', '源自古英语 cild', '["children 孩子（复数）","childhood 童年"]', '[{"en":"Every child needs love and care.","cn":"每个孩子都需要爱和关怀。"}]', 1),
('w2053', 'toefl', 'class', 'klɑːs', 'klæs', '["n"]', '班级；课堂；课', '班级/课', '源自拉丁语 classis', '["classes 班级（复数）","classroom 教室"]', '[{"en":"We have math class at nine.","cn":"我们九点钟上数学课。"}]', 1),
('w2063', 'toefl', 'work', '/wɜːk/', '/wɜːrk/', '["v","n"]', '工作，劳动；作品，著作', '工作；作品', '古英语weorc，意为‘做体力或脑力劳动’', '["worker 工人","workable 可行的"]', '[{"en":"He works in a bank.","cn":"他在银行工作。"}]', 1),
('w2072', 'toefl', 'data', '/ˈdeɪtə/', '/ˈdeɪtə/', '["n"]', '数据，资料', '数据', '拉丁语datum（给）的复数形式', '["database 数据库","data processing 数据处理"]', '[{"en":"We need more data for analysis.","cn":"我们需要更多数据进行分析。"}]', 1),
('w2081', 'toefl', 'market', '/ˈmɑːkɪt/', '/ˈmɑːrkɪt/', '["n","v"]', '市场；集市；推销', '市场', '拉丁语mercatus，‘交易’', '["marketing 营销","marketable 有市场的"]', '[{"en":"The market is crowded today.","cn":"今天市场很拥挤。"}]', 1),
('w2090', 'toefl', 'interview', '/ˈɪntəvjuː/', '/ˈɪntərvjuː/', '["n","v"]', '面试；采访；接见', '面试；采访', 'inter-（互相）+ view（看）', '["interviewer 面试官","interviewee 被面试者"]', '[{"en":"She has a job interview tomorrow.","cn":"她明天有个工作面试。"}]', 2),
('w2097', 'toefl', 'math', '/mæθ/', '/mæθ/', '["n"]', '数学（等于mathematics）', '数学', '缩写自mathematics，源自希腊语mathema', '["mathematics 数学","mathematical 数学的"]', '[{"en":"I like math and physics.","cn":"我喜欢数学和物理。"}]', 1),
('w2101', 'toefl', 'economy', '/ɪˈkɒnəmi/', '/ɪˈkɑːnəmi/', '["n"]', '经济；节约；经济制度', '经济', '希腊语oikonomia，‘家庭管理’', '["economic 经济的","economist 经济学家"]', '[{"en":"The economy is growing.","cn":"经济正在增长。"}]', 2),
('w2103', 'toefl', 'account', '/əˈkaʊnt/', '/əˈkaʊnt/', '["n","v"]', '账户；解释；账目；视为', '账户；解释', '拉丁语computare，‘计算’有前缀ad-', '["accountant 会计师","accounting 会计"]', '[{"en":"I have a bank account.","cn":"我有一个银行账户。"}]', 2),
('w2011', 'zhongkao', 'orange', 'ˈɒrɪndʒ', 'ˈɔːrɪndʒ', '["n","adj"]', '橙子；橙色的', '橙子', '源自梵语 naranga', '["oranges 橙子（复数）","orangeade 橙汁饮料"]', '[{"en":"I like oranges better than apples.","cn":"比起苹果，我更喜欢橙子。"}]', 1),
('w2022', 'zhongkao', 'cake', 'keɪk', 'keɪk', '["n"]', '蛋糕；饼', '蛋糕', '源自古诺尔斯语 kaka', '["cakes 蛋糕（复数）","cupcake 纸杯蛋糕"]', '[{"en":"We had a birthday cake for her.","cn":"我们为她准备了一个生日蛋糕。"}]', 1),
('w2033', 'zhongkao', 'food', 'fuːd', 'fuːd', '["n"]', '食物；食品', '食物', '源自古英语 fōda', '["foods 食物（复数）","foodie 美食家"]', '[{"en":"This restaurant serves delicious food.","cn":"这家餐馆供应美味的食物。"}]', 1),
('w2044', 'zhongkao', 'home', 'həʊm', 'hoʊm', '["n","adv"]', '家；家庭；家乡；在家', '家', '源自古英语 hām', '["homeless 无家可归的","homelike 像家一样的"]', '[{"en":"I want to go home now.","cn":"我现在想回家。"}]', 1),
('w2054', 'zhongkao', 'classroom', 'ˈklɑːsruːm', 'ˈklæsruːm', '["n"]', '教室', '教室', 'class（班级）+ room（房间）', '["classrooms 教室（复数）","classroom activity 课堂活动"]', '[{"en":"The classroom is clean and bright.","cn":"教室干净又明亮。"}]', 1),
('w2064', 'zhongkao', 'office', '/ˈɒfɪs/', '/ˈɔːfɪs/', '["n"]', '办公室；职务；办事处', '办公室；职务', '源自拉丁语officium，‘职务、职责’', '["officer 官员","official 官方的"]', '[{"en":"My office is on the fifth floor.","cn":"我的办公室在五楼。"}]', 1),
('w2073', 'zhongkao', 'network', '/ˈnetwɜːk/', '/ˈnetwɜːrk/', '["n"]', '网络；人际网；广播网', '网络', 'net（网）+ work（工作）', '["networking 人际关系","netizen 网民"]', '[{"en":"The computer network is down.","cn":"计算机网络宕机了。"}]', 1),
('w2082', 'zhongkao', 'product', '/ˈprɒdʌkt/', '/ˈprɑːdʌkt/', '["n"]', '产品；产物；结果', '产品', '拉丁语producere，‘生产’', '["production 生产","productive 多产的"]', '[{"en":"This product is popular.","cn":"这个产品很受欢迎。"}]', 2),
('w2091', 'zhongkao', 'salary', '/ˈsæləri/', '/ˈsæləri/', '["n"]', '薪水，工资', '工资', '拉丁语salarium，‘买盐的钱’', '["salaried 领取薪水的","wage 工资"]', '[{"en":"His salary is high.","cn":"他的薪水很高。"}]', 2),
('w2098', 'zhongkao', 'history', '/ˈhɪstri/', '/ˈhɪstəri/', '["n"]', '历史；历史学；来历', '历史', '希腊语historia，‘探究、故事’', '["historical 历史的","historian 历史学家"]', '[{"en":"We study history at school.","cn":"我们在学校学习历史。"}]', 1),
('zk002', 'zhongkao', 'benefit', '/ˈbenɪfɪt/', '/ˈbenɪfɪt/', '["n","v"]', '利益，好处；有益于', '好处', 'bene (好)', '["beneficial adj. 有益的"]', '[{"en":"Regular exercise benefits both body and mind.","cn":"经常锻炼有益于身心。"}]', 1),
('zk004', 'zhongkao', 'demand', '/dɪˈmɑːnd/', '/dɪˈmænd/', '["n","v"]', '需求；要求；命令', '需求', 'mand (命令)', '["demanding adj. 要求高的"]', '[{"en":"The market demand for new energy vehicles is growing.","cn":"新能源汽车的市场需求在增长。"}]', 1),
('zk005', 'zhongkao', 'essential', '/ɪˈsenʃl/', '/ɪˈsenʃl/', '["adj","n"]', '必要的；本质的；必需品', '必要的', 'ess (存在)', '["essence n. 本质"]', '[{"en":"Water is essential for all living things.","cn":"水对所有生物都是必不可少的。"}]', 2),
('zk009', 'zhongkao', 'knowledge', '/ˈnɒlɪdʒ/', '/ˈnɑːlɪdʒ/', '["n"]', '知识，学问；了解', '知识', 'gn/know (知道)', '["knowledgeable adj. 博学的"]', '[{"en":"Knowledge is power.","cn":"知识就是力量。"}]', 1),
('zk021', 'zhongkao', 'abstract', '/ˈæbstrækt/', '/ˈæbstrækt/', '["adj","n","v"]', '抽象的；摘要；提取', '抽象的', 'tract (拉)', '["abstraction n. 抽象"]', '[{"en":"The concept is too abstract for children to understand.","cn":"这个概念太抽象，孩子们无法理解。"}]', 3);
-- >>> WZH_WORDS_END

-- ========================= 演示账号 =========================
INSERT INTO wzh_bb_user (username, password_hash, nickname, avatar_color) VALUES
('demo', 'da3c6a22e5223369db41e3d9653723bf:8384b60e73efa62fff8613950bc4d5bff81e7795b8e3234c38677e742895b5eceebe1a6c9c2242d7a601faa8b7a0e79caf560ed04d3882bc6c1e40f72974adea', '单词旅人', '#3ddc97'),
('admin', 'da3c6a22e5223369db41e3d9653723bf:8384b60e73efa62fff8613950bc4d5bff81e7795b8e3234c38677e742895b5eceebe1a6c9c2242d7a601faa8b7a0e79caf560ed04d3882bc6c1e40f72974adea', '后台管理员', '#f5c451');

-- ========================= 学习进度示例（demo 账号） =========================
-- w001/w002/w003 已到期，用于验证「今日队列」中的复习词；w004 已掌握、w005 未到期
INSERT INTO wzh_bb_progress
  (user_id, word_id, stage, interval_days, due_date, status, correct_count, wrong_count, last_result, updated_at)
SELECT id, 'w001', 2, 4, CURDATE(), 'review', 2, 0, 'known', DATE_SUB(NOW(), INTERVAL 3 DAY)
  FROM wzh_bb_user WHERE username = 'demo';
INSERT INTO wzh_bb_progress
  (user_id, word_id, stage, interval_days, due_date, status, correct_count, wrong_count, last_result, updated_at)
SELECT id, 'w002', 1, 2, DATE_SUB(CURDATE(), INTERVAL 1 DAY), 'review', 3, 0, 'known', DATE_SUB(NOW(), INTERVAL 2 DAY)
  FROM wzh_bb_user WHERE username = 'demo';
INSERT INTO wzh_bb_progress
  (user_id, word_id, stage, interval_days, due_date, status, correct_count, wrong_count, last_result, updated_at)
SELECT id, 'w003', 0, 1, CURDATE(), 'learning', 0, 1, 'unknown', DATE_SUB(NOW(), INTERVAL 1 DAY)
  FROM wzh_bb_user WHERE username = 'demo';
INSERT INTO wzh_bb_progress
  (user_id, word_id, stage, interval_days, due_date, status, correct_count, wrong_count, last_result, updated_at)
SELECT id, 'w004', 5, 30, DATE_ADD(CURDATE(), INTERVAL 25 DAY), 'mastered', 6, 0, 'known', DATE_SUB(NOW(), INTERVAL 10 DAY)
  FROM wzh_bb_user WHERE username = 'demo';
INSERT INTO wzh_bb_progress
  (user_id, word_id, stage, interval_days, due_date, status, correct_count, wrong_count, last_result, updated_at)
SELECT id, 'w005', 3, 7, DATE_ADD(CURDATE(), INTERVAL 5 DAY), 'review', 4, 1, 'known', DATE_SUB(NOW(), INTERVAL 4 DAY)
  FROM wzh_bb_user WHERE username = 'demo';

-- ========================= 错题示例（demo 账号） =========================
INSERT INTO wzh_bb_wrong (user_id, word_id, wrong_count, last_wrong_at)
SELECT id, 'w003', 2, DATE_SUB(NOW(), INTERVAL 1 DAY) FROM wzh_bb_user WHERE username = 'demo';
INSERT INTO wzh_bb_wrong (user_id, word_id, wrong_count, last_wrong_at)
SELECT id, 'w005', 1, DATE_SUB(NOW(), INTERVAL 4 DAY) FROM wzh_bb_user WHERE username = 'demo';

-- ========================= 打卡示例（demo 账号，昨天/前天/四天前） =========================
INSERT INTO wzh_bb_checkin (user_id, checkin_date, new_count, review_count)
SELECT id, DATE_SUB(CURDATE(), INTERVAL 1 DAY), 8, 5 FROM wzh_bb_user WHERE username = 'demo';
INSERT INTO wzh_bb_checkin (user_id, checkin_date, new_count, review_count)
SELECT id, DATE_SUB(CURDATE(), INTERVAL 2 DAY), 10, 3 FROM wzh_bb_user WHERE username = 'demo';
INSERT INTO wzh_bb_checkin (user_id, checkin_date, new_count, review_count)
SELECT id, DATE_SUB(CURDATE(), INTERVAL 4 DAY), 6, 7 FROM wzh_bb_user WHERE username = 'demo';

-- ========================= 每日一句 =========================
INSERT INTO wzh_bb_sentence (en, cn, author, sort) VALUES
('The best way to predict the future is to invent it.', '预测未来最好的方式就是创造未来。', 'Alan Kay', 1),
('Learning never exhausts the mind.', '学习永远不会使头脑疲惫。', 'Leonardo da Vinci', 2),
('A journey of a thousand miles begins with a single step.', '千里之行，始于足下。', 'Lao Tzu', 3),
('The limits of my language mean the limits of my world.', '我的语言的界限，意味着我的世界的界限。', 'Ludwig Wittgenstein', 4),
('Success is the sum of small efforts repeated day in and day out.', '成功是日复一日小小努力的总和。', 'Robert Collier', 5),
('Words are our most inexhaustible source of magic.', '言语是我们取之不尽的魔法之源。', 'J. K. Rowling', 6),
('It always seems impossible until it is done.', '事情在完成之前，看起来总是不可能。', 'Nelson Mandela', 7);
