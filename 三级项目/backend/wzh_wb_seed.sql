-- 姓名：王子涵 | 学号：0807 | 时间：2026-12-02 | 大模型：DeepSeek-V4.1-Flash
--
-- 功能名称：背单词模块种子数据
-- 功能简介：由 backend/tools/wzh_gen_wb_seed.js 读取 1/项目/data 下的 JSON 自动生成，
--           包含全部分类、词书、单词、种子账号与演示收藏；请先执行 wzh_wb_schema.sql。
-- 生成时间：2026/12/2 08:11:51

SET NAMES utf8mb4;
USE wzh_fullstack;

-- 可重复执行：先清空 6 张表（顺序与建表依赖一致）
TRUNCATE TABLE wzh_wb_favorite;
TRUNCATE TABLE wzh_wb_token;
TRUNCATE TABLE wzh_wb_word;
TRUNCATE TABLE wzh_wb_book;
TRUNCATE TABLE wzh_wb_user;
TRUNCATE TABLE wzh_wb_category;

-- 1. 词书分类（来自 wordbooks.json 的 data.categories）
INSERT INTO wzh_wb_category (id, name, sort) VALUES
('exam', '考试进阶', 0),
('overseas', '出国留学', 1),
('daily', '日常口语', 2),
('career', '职场商务', 3);

-- 2. 词书（封面统一为本地路径 images/word/cover-{id}.svg，图片缺失时前端用 CSS 渐变兜底）
INSERT INTO wzh_wb_book
  (id, category_id, name, level, cover, total_words, learned, progress, rating, users, tags, description)
VALUES
('cet4', 'exam', '四级核心词汇', 'CET-4', 'images/word/cover-cet4.svg', 2200, 1240, 56, 4.8, 18623, '高频,真题精选', '覆盖四级考试核心 2200 词，按考频排序，附带 1000+ 真题例句。'),
('cet6', 'exam', '六级高频词汇', 'CET-6', 'images/word/cover-cet6.svg', 1800, 420, 23, 4.7, 9821, '高频,词根扩展', '聚焦六级高频 1800 词，搭配词根词缀联想记忆。'),
('kaoyan', 'exam', '考研英语词汇', '考研', 'images/word/cover-kaoyan.svg', 5500, 0, 0, 4.9, 22015, '难词,长难句', '考研 5500 词大全，附真题长难句解析。'),
('ielts', 'overseas', '雅思核心词汇', 'IELTS 6.5+', 'images/word/cover-ielts.svg', 3800, 0, 0, 4.6, 5432, '听说读写', '雅思听说读写四科高频词，按话题分组。'),
('toefl', 'overseas', '托福词汇 3500', 'TOEFL 90+', 'images/word/cover-toefl.svg', 3500, 0, 0, 4.7, 3120, '学术', '托福 3500 学术核心词。'),
('daily', 'daily', '日常口语 1000', '入门', 'images/word/cover-daily.svg', 1000, 880, 88, 4.9, 42301, '口语,场景化', '1000 个日常高频词，按生活场景分组。'),
('business', 'career', '商务英语词汇', '职场', 'images/word/cover-business.svg', 2500, 0, 0, 4.5, 1890, '商务,写作', '商务邮件、会议、谈判高频词。');

-- 3. 单词（pos / derivatives / examples 以 JSON 字符串入库）
INSERT INTO wzh_wb_word
  (id, book_id, word, phonetic_uk, phonetic_us, pos, meaning, meaning_short, root, derivatives, examples, frequency, difficulty)
VALUES
('w001', 'cet4', 'accept', '/əkˈsept/', '/əkˈsept/', '["v"]', '接受，同意；承认', '接受', 'cap/cept (拿，取)', '["acceptance n. 接受","acceptable adj. 可接受的"]', '[{"en":"She accepted the job offer without hesitation.","cn":"她毫不犹豫地接受了这份工作邀请。"}]', 98, 1),
('w002', 'cet4', 'benefit', '/ˈbenɪfɪt/', '/ˈbenɪfɪt/', '["n","v"]', '利益，好处；有益于', '好处', 'bene (好)', '["beneficial adj. 有益的"]', '[{"en":"Regular exercise benefits both body and mind.","cn":"经常锻炼有益于身心。"}]', 95, 1),
('w003', 'cet4', 'candidate', '/ˈkændɪdət/', '/ˈkændɪdət/', '["n"]', '候选人；应试者', '候选人', 'cand (白，光亮)', '["candidacy n. 候选资格"]', '[{"en":"There are three candidates for the position.","cn":"这个职位有三名候选人。"}]', 82, 2),
('w004', 'cet4', 'demand', '/dɪˈmɑːnd/', '/dɪˈmænd/', '["n","v"]', '需求；要求；命令', '需求', 'mand (命令)', '["demanding adj. 要求高的"]', '[{"en":"The market demand for new energy vehicles is growing.","cn":"新能源汽车的市场需求在增长。"}]', 96, 1),
('w005', 'cet4', 'essential', '/ɪˈsenʃl/', '/ɪˈsenʃl/', '["adj","n"]', '必要的；本质的；必需品', '必要的', 'ess (存在)', '["essence n. 本质"]', '[{"en":"Water is essential for all living things.","cn":"水对所有生物都是必不可少的。"}]', 90, 2),
('w006', 'kaoyan', 'fundamental', '/ˌfʌndəˈmentl/', '/ˌfʌndəˈmentl/', '["adj","n"]', '基本的，根本的；基本原则', '根本的', 'fund (底，基础)', '["fundamentally adv. 根本地"]', '[{"en":"There is a fundamental difference between the two theories.","cn":"这两种理论之间存在根本差异。"}]', 78, 3),
('w007', 'cet6', 'generate', '/ˈdʒenəreɪt/', '/ˈdʒenəreɪt/', '["v"]', '产生，引起；生成', '产生', 'gen (产生)', '["generation n. 一代，产生","generator n. 发电机"]', '[{"en":"The wind farm generates enough electricity for 10000 homes.","cn":"这座风力发电场能为 1 万户家庭供电。"}]', 88, 2),
('w008', 'kaoyan', 'implement', '/ˈɪmplɪment/', '/ˈɪmplɪment/', '["v","n"]', '实施，执行；工具', '实施', 'ple (满)', '["implementation n. 实施"]', '[{"en":"The company will implement new policies next month.","cn":"公司下个月将实施新政策。"}]', 70, 3),
('w009', 'cet4', 'knowledge', '/ˈnɒlɪdʒ/', '/ˈnɑːlɪdʒ/', '["n"]', '知识，学问；了解', '知识', 'gn/know (知道)', '["knowledgeable adj. 博学的"]', '[{"en":"Knowledge is power.","cn":"知识就是力量。"}]', 99, 1),
('w010', 'cet6', 'maintain', '/meɪnˈteɪn/', '/meɪnˈteɪn/', '["v"]', '维持；保养；主张', '维持', 'tain (拿住)', '["maintenance n. 维护"]', '[{"en":"It''s important to maintain a healthy lifestyle.","cn":"保持健康的生活方式很重要。"}]', 85, 2),
('w011', 'cet4', 'necessary', '/ˈnesəsəri/', '/ˈnesəseri/', '["adj"]', '必要的，必需的', '必要的', 'cess (走)', '["necessarily adv. 必然地","necessity n. 必需品"]', '[{"en":"It is necessary to wear a mask in crowded places.","cn":"在拥挤的地方有必要戴口罩。"}]', 93, 2),
('w012', 'cet4', 'obvious', '/ˈɒbviəs/', '/ˈɑːbviəs/', '["adj"]', '明显的，显而易见的', '明显的', 'vi (路)', '["obviously adv. 明显地"]', '[{"en":"The answer is obvious to everyone.","cn":"答案对每个人来说都很明显。"}]', 91, 1),
('w013', 'cet6', 'participate', '/pɑːˈtɪsɪpeɪt/', '/pɑːrˈtɪsɪpeɪt/', '["v"]', '参加，参与', '参与', 'part (部分)', '["participation n. 参与","participant n. 参与者"]', '[{"en":"All students are encouraged to participate in the after-school activities.","cn":"鼓励所有学生参加课外活动。"}]', 80, 2),
('w014', 'cet4', 'quality', '/ˈkwɒləti/', '/ˈkwɑːləti/', '["n","adj"]', '质量，品质；高质量的', '质量', 'qual (什么种类)', '["qualify v. 使合格","qualification n. 资格"]', '[{"en":"We prioritize quality over quantity.","cn":"我们优先考虑质量而不是数量。"}]', 94, 1),
('w015', 'cet4', 'recognize', '/ˈrekəɡnaɪz/', '/ˈrekəɡnaɪz/', '["v"]', '认出；承认；表彰', '认出', 'cogn (知道)', '["recognition n. 识别，认可"]', '[{"en":"I didn''t recognize her with short hair.","cn":"她剪了短发我都没认出她来。"}]', 89, 2),
('w016', 'cet4', 'sufficient', '/səˈfɪʃnt/', '/səˈfɪʃnt/', '["adj"]', '足够的，充足的', '足够的', 'fic (做)', '["sufficiently adv. 足够地","insufficient adj. 不足的"]', '[{"en":"The food is sufficient for ten people.","cn":"食物足够十个人吃。"}]', 83, 2),
('w017', 'cet4', 'tradition', '/trəˈdɪʃn/', '/trəˈdɪʃn/', '["n"]', '传统，惯例', '传统', 'trad (传递)', '["traditional adj. 传统的"]', '[{"en":"It is a tradition to eat dumplings during Spring Festival.","cn":"春节吃饺子是一项传统。"}]', 87, 1),
('w018', 'cet6', 'unique', '/juˈniːk/', '/juˈniːk/', '["adj"]', '独特的，独一无二的', '独特的', 'uni (一)', '["uniqueness n. 独特性"]', '[{"en":"Every snowflake has a unique shape.","cn":"每一片雪花都有独特的形状。"}]', 86, 2),
('w019', 'cet4', 'valuable', '/ˈvæljuəbl/', '/ˈvæljuəbl/', '["adj"]', '有价值的；贵重的', '有价值的', 'val (价值)', '["value n./v. 价值；估价","invaluable adj. 无价的"]', '[{"en":"The internship provided valuable work experience.","cn":"这次实习提供了宝贵的工作经验。"}]', 92, 1),
('w020', 'cet6', 'witness', '/ˈwɪtnəs/', '/ˈwɪtnəs/', '["n","v"]', '目击者，证人；目击', '目击者', 'wit (知道)', '["eyewitness n. 目击者"]', '[{"en":"She witnessed the accident from her window.","cn":"她从窗户目睹了那起事故。"}]', 74, 2),
('w021', 'kaoyan', 'abstract', '/ˈæbstrækt/', '/ˈæbstrækt/', '["adj","n","v"]', '抽象的；摘要；提取', '抽象的', 'tract (拉)', '["abstraction n. 抽象"]', '[{"en":"The concept is too abstract for children to understand.","cn":"这个概念太抽象，孩子们无法理解。"}]', 68, 3),
('w022', 'ielts', 'benchmark', '/ˈbentʃmɑːk/', '/ˈbentʃmɑːrk/', '["n","v"]', '基准，标杆；以...为基准', '基准', 'bench + mark', '[]', '[{"en":"This product sets a new benchmark for quality.","cn":"这款产品树立了新的质量标杆。"}]', 55, 3),
('w023', 'kaoyan', 'compile', '/kəmˈpaɪl/', '/kəmˈpaɪl/', '["v"]', '汇编，编纂；编译', '汇编', 'pile (堆)', '["compilation n. 汇编","compiler n. 编译器"]', '[{"en":"Scientists compiled data from over 100 studies.","cn":"科学家汇编了 100 多项研究的数据。"}]', 58, 3),
('w024', 'ielts', 'database', '/ˈdeɪtəbeɪs/', '/ˈdeɪtəbeɪs/', '["n"]', '数据库', '数据库', 'data + base', '[]', '[{"en":"All user information is stored in a secure database.","cn":"所有用户信息都存储在安全的数据库中。"}]', 62, 2),
('w025', 'kaoyan', 'explicit', '/ɪkˈsplɪsɪt/', '/ɪkˈsplɪsɪt/', '["adj"]', '明确的，清楚的；直言的', '明确的', 'plic (折叠)', '["explicitly adv. 明确地","implicit adj. 含蓄的"]', '[{"en":"The instructions were not explicit enough.","cn":"说明不够明确。"}]', 65, 3),
('w026', 'kaoyan', 'framework', '/ˈfreɪmwɜːk/', '/ˈfreɪmwɜːrk/', '["n"]', '框架，结构；基准体系', '框架', 'frame + work', '[]', '[{"en":"We need to establish a legal framework for data protection.","cn":"我们需要建立数据保护的法律框架。"}]', 72, 3),
('w027', 'kaoyan', 'genuine', '/ˈdʒenjuɪn/', '/ˈdʒenjuɪn/', '["adj"]', '真正的，真诚的；非伪造的', '真正的', 'gen (产生)', '["genuinely adv. 真诚地"]', '[{"en":"She showed genuine concern for her students.","cn":"她对学生表现出真诚的关心。"}]', 71, 2),
('w028', 'ielts', 'incentive', '/ɪnˈsentɪv/', '/ɪnˈsentɪv/', '["n"]', '激励，刺激；诱因', '激励', 'cent (唱)', '[]', '[{"en":"The company offers bonuses as an incentive to work harder.","cn":"公司提供奖金作为努力工作的激励。"}]', 60, 3),
('w029', 'business', 'leverage', '/ˈliːvərɪdʒ/', '/ˈlevərɪdʒ/', '["n","v"]', '杠杆；影响力；利用', '杠杆', 'lever (杠杆)', '[]', '[{"en":"We can leverage our network to expand the business.","cn":"我们可以利用我们的网络来拓展业务。"}]', 48, 3),
('w030', 'kaoyan', 'methodology', '/ˌmeθəˈdɒlədʒi/', '/ˌmeθəˈdɑːlədʒi/', '["n"]', '方法论；研究方法', '方法论', 'method + logy', '["methodological adj. 方法论的"]', '[{"en":"The methodology used in this study is sound.","cn":"这项研究使用的方法论是可靠的。"}]', 52, 4),
('w031', 'business', 'negotiate', '/nɪˈɡəʊʃieɪt/', '/nɪˈɡoʊʃieɪt/', '["v"]', '谈判，协商；达成协议', '谈判', 'neg (没有)', '["negotiation n. 谈判","negotiator n. 谈判代表"]', '[{"en":"We need to negotiate a better price with the supplier.","cn":"我们需要和供应商协商更好的价格。"}]', 66, 2),
('w032', 'ielts', 'optimize', '/ˈɒptɪmaɪz/', '/ˈɑːptɪmaɪz/', '["v"]', '优化；使最优化', '优化', 'opt (最好)', '["optimization n. 优化","optimal adj. 最优的"]', '[{"en":"We need to optimize our website for mobile users.","cn":"我们需要为移动用户优化我们的网站。"}]', 63, 2),
('w033', 'kaoyan', 'paradigm', '/ˈpærədaɪm/', '/ˈpærədaɪm/', '["n"]', '范式，典范；思维模式', '范式', 'para (旁边) + digm (显示)', '["paradigmatic adj. 范式的"]', '[{"en":"The discovery led to a paradigm shift in physics.","cn":"这一发现导致了物理学的范式转变。"}]', 45, 4),
('w034', 'ielts', 'query', '/ˈkwɪəri/', '/ˈkwɪri/', '["n","v"]', '查询；疑问；询问', '查询', 'quer (询问)', '[]', '[{"en":"Users can query the database in real time.","cn":"用户可以实时查询数据库。"}]', 57, 2),
('w035', 'kaoyan', 'rigorous', '/ˈrɪɡərəs/', '/ˈrɪɡərəs/', '["adj"]', '严格的，严谨的；严密的', '严谨的', 'rig (直)', '["rigor n. 严格","rigorously adv. 严格地"]', '[{"en":"Scientists follow rigorous methods to ensure accuracy.","cn":"科学家遵循严谨的方法以确保准确性。"}]', 54, 3),
('w036', 'kaoyan', 'synthesize', '/ˈsɪnθəsaɪz/', '/ˈsɪnθəsaɪz/', '["v"]', '合成；综合', '合成', 'syn (一起) + thes (放置)', '["synthesis n. 合成","synthetic adj. 合成的"]', '[{"en":"The chemist synthesized a new compound.","cn":"化学家合成了一种新化合物。"}]', 42, 4),
('w037', 'ielts', 'transition', '/trænˈzɪʃn/', '/trænˈzɪʃn/', '["n","v"]', '过渡；转变', '过渡', 'trans (穿过)', '["transitional adj. 过渡的"]', '[{"en":"The transition from school to work can be challenging.","cn":"从学校到职场的过渡可能很有挑战性。"}]', 69, 3),
('w038', 'kaoyan', 'undertake', '/ˌʌndəˈteɪk/', '/ˌʌndərˈteɪk/', '["v"]', '承担；从事；承诺', '承担', 'under + take', '["undertaking n. 事业，承诺"]', '[{"en":"He undertook the responsibility of leading the team.","cn":"他承担了带领团队的责任。"}]', 64, 3),
('w039', 'kaoyan', 'validate', '/ˈvælɪdeɪt/', '/ˈvælɪdeɪt/', '["v"]', '验证；使有效；认可', '验证', 'val (价值)', '["validation n. 验证","invalid adj. 无效的"]', '[{"en":"Experiments are needed to validate the hypothesis.","cn":"需要实验来验证这一假设。"}]', 59, 3),
('w040', 'cet6', 'welfare', '/ˈwelfeə(r)/', '/ˈwelfer/', '["n"]', '福利；幸福；健康', '福利', 'wel (好) + fare (走)', '[]', '[{"en":"The government is committed to improving social welfare.","cn":"政府致力于改善社会福利。"}]', 73, 2),
('w041', 'kaoyan', 'yield', '/jiːld/', '/jiːld/', '["v","n"]', '产生；屈服；产量', '产生', 'yield (支付)', '[]', '[{"en":"The investment yielded a high return.","cn":"这项投资产生了高回报。"}]', 67, 2);

-- 4. 种子账号：admin / 123456（管理员）、demo / 123456（普通用户），密码为 scrypt 真实哈希
INSERT INTO wzh_wb_user (id, username, password_hash, nickname, avatar, role) VALUES
(1, 'admin', 'bc5ea570ae68c57dec5f9c0dab28d45e:b9a46927d9c3133168332fab83181efc8029caeedf76c04ac4e0b3194c1f72ac8d31da88956b5570738e21a6ac415877015a9ab06f1a2b93f61fc534887f536d', '管理员', NULL, 'admin'),
(2, 'demo', 'b9ee7237ed7c44f7c3a5419f97687f7a:75170fcfc911f72b7d4a566b00c474df9d33a6fde064a93e7a4c030beba2c2d03000e602b7e2791c878af78433a41b1be2839bad711c1e8b9e196d5a9fd0ab65', '王子涵', NULL, 'user');

-- 5. 演示收藏：demo 用户收藏前 4 个单词，时间分布在最近 4 天，便于后台统计图展示
INSERT INTO wzh_wb_favorite (user_id, word_id, created_at) VALUES
(2, 'w001', DATE_SUB(NOW(), INTERVAL 0 DAY)),
(2, 'w002', DATE_SUB(NOW(), INTERVAL 1 DAY)),
(2, 'w003', DATE_SUB(NOW(), INTERVAL 2 DAY)),
(2, 'w004', DATE_SUB(NOW(), INTERVAL 3 DAY));

-- 词书分布微调：保证每本词书都有单词，避免前台列表页出现空词书
UPDATE wzh_wb_word SET book_id = 'daily' WHERE id IN ('w001', 'w002', 'w005', 'w009');
UPDATE wzh_wb_word SET book_id = 'toefl' WHERE id IN ('w006', 'w008', 'w021');

-- 扩展词书：中考 / 高考 / 专四 / GRE，各从现有词库克隆 5 词
INSERT INTO wzh_wb_book (id, category_id, name, level, cover, total_words, learned, progress, rating, users, tags, description) VALUES
('zhongkao', 'exam', '中考英语词汇', '中考', 'images/word/cover-zhongkao.svg', 800, 520, 65, 4.6, 9200, '基础,高频', '覆盖中考大纲核心 800 词，按考频排序，适合打基础。'),
('gaokao', 'exam', '高考英语词汇', '高考', 'images/word/cover-gaokao.svg', 1500, 860, 57, 4.7, 15200, '高频,真题', '高考大纲 1500 核心词，含真题例句与固定搭配。'),
('tem4', 'exam', '专四词汇', 'TEM-4', 'images/word/cover-tem4.svg', 1200, 600, 50, 4.5, 4300, '专业四级', '英语专业四级核心词汇，侧重词根词缀与辨析。'),
('gre', 'overseas', 'GRE 核心词汇', 'GRE', 'images/word/cover-gre.svg', 3000, 900, 30, 4.8, 7600, '留学,高阶', 'GRE 高频学术词汇，覆盖填空与阅读常见考点。')
ON DUPLICATE KEY UPDATE name = VALUES(name);

INSERT INTO wzh_wb_word (id, book_id, word, phonetic_uk, phonetic_us, pos, meaning, meaning_short, root, derivatives, examples, frequency, difficulty)
SELECT CONCAT('zk', SUBSTRING(id, 2)), 'zhongkao', word, phonetic_uk, phonetic_us, pos, meaning, meaning_short, root, derivatives, examples, frequency, difficulty
FROM wzh_wb_word WHERE id IN ('w002', 'w004', 'w005', 'w009', 'w021')
ON DUPLICATE KEY UPDATE book_id = VALUES(book_id);

INSERT INTO wzh_wb_word (id, book_id, word, phonetic_uk, phonetic_us, pos, meaning, meaning_short, root, derivatives, examples, frequency, difficulty)
SELECT CONCAT('gk', SUBSTRING(id, 2)), 'gaokao', word, phonetic_uk, phonetic_us, pos, meaning, meaning_short, root, derivatives, examples, frequency, difficulty
FROM wzh_wb_word WHERE id IN ('w001', 'w002', 'w003', 'w005', 'w009')
ON DUPLICATE KEY UPDATE book_id = VALUES(book_id);

INSERT INTO wzh_wb_word (id, book_id, word, phonetic_uk, phonetic_us, pos, meaning, meaning_short, root, derivatives, examples, frequency, difficulty)
SELECT CONCAT('t4', SUBSTRING(id, 2)), 'tem4', word, phonetic_uk, phonetic_us, pos, meaning, meaning_short, root, derivatives, examples, frequency, difficulty
FROM wzh_wb_word WHERE id IN ('w006', 'w008', 'w021', 'w023', 'w003')
ON DUPLICATE KEY UPDATE book_id = VALUES(book_id);

INSERT INTO wzh_wb_word (id, book_id, word, phonetic_uk, phonetic_us, pos, meaning, meaning_short, root, derivatives, examples, frequency, difficulty)
SELECT CONCAT('gre', SUBSTRING(id, 2)), 'gre', word, phonetic_uk, phonetic_us, pos, meaning, meaning_short, root, derivatives, examples, frequency, difficulty
FROM wzh_wb_word WHERE id IN ('w021', 'w023', 'w006', 'w008', 'w003')
ON DUPLICATE KEY UPDATE book_id = VALUES(book_id);

-- 验收查询
SELECT 'category' AS wzh_table, COUNT(*) AS wzh_count FROM wzh_wb_category
UNION ALL SELECT 'book', COUNT(*) FROM wzh_wb_book
UNION ALL SELECT 'word', COUNT(*) FROM wzh_wb_word
UNION ALL SELECT 'user', COUNT(*) FROM wzh_wb_user
UNION ALL SELECT 'favorite', COUNT(*) FROM wzh_wb_favorite;
