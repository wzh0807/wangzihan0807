-- 姓名：王子涵 | 学号：0807 | 时间：2026-12-02 | 大模型：DeepSeek-V4.1-Flash
--
-- 功能名称：背单词模块扩充词库数据
-- 功能简介：由 backend/tools/wzh_gen_more_words.js 调用大模型生成并写入，
--           把 11 本词书各补到至少 15 个单词；
--           重建顺序为 wzh_wb_schema.sql -> wzh_wb_seed.sql -> 本文件。
-- 生成时间：2026/12/2 08:56:50

SET NAMES utf8mb4;
USE wzh_fullstack;

-- 扩充单词：共 104 条，pos / derivatives / examples 以 JSON 字符串入库
INSERT INTO wzh_wb_word
  (id, book_id, word, phonetic_uk, phonetic_us, pos, meaning, meaning_short, root, derivatives, examples, difficulty)
VALUES
('w2001', 'business', 'breakfast', 'ˈbrekfəst', 'ˈbrekfəst', '["n"]', '早餐；早饭', '早餐', 'break（打破）+ fast（禁食）→打破禁食', '["breakfasts 早餐（复数）","breakfasted 吃早餐（过去式）"]', '[{"en":"I usually have eggs for breakfast.","cn":"我早餐通常吃鸡蛋。"}]', 1),
('w2002', 'cet4', 'lunch', 'lʌntʃ', 'lʌntʃ', '["n"]', '午餐；午饭', '午餐', '源自古英语，意为“厚块食物”', '["lunches 午餐（复数）","lunched 吃午餐（过去式）"]', '[{"en":"We had a delicious lunch at the new restaurant.","cn":"我们在新餐厅吃了一顿美味的午餐。"}]', 1),
('w2003', 'cet6', 'dinner', 'ˈdɪnə', 'ˈdɪnər', '["n"]', '晚餐；正餐', '晚餐', '源自古法语 disner，意为“用餐”', '["dinners 晚餐（复数）","dining 用餐（动名词）"]', '[{"en":"My family has dinner together every evening.","cn":"我们家每晚一起用晚餐。"}]', 1),
('w2004', 'daily', 'water', 'ˈwɔːtə', 'ˈwɔːtər', '["n","v"]', '水；浇水；供水', '水', '源自原始日耳曼语 watar', '["watered 浇水的（过去式）","waterproof 防水的"]', '[{"en":"Drink plenty of water every day.","cn":"每天要喝足够的水。"}]', 1),
('w2005', 'gaokao', 'milk', 'mɪlk', 'mɪlk', '["n","v"]', '牛奶；挤奶', '牛奶', '源自古英语 meolc', '["milky 牛奶的；乳白的","milked 挤奶（过去式）"]', '[{"en":"She drinks a glass of milk before bed.","cn":"她睡前喝一杯牛奶。"}]', 1),
('w2006', 'gre', 'bread', 'bred', 'bred', '["n"]', '面包；食物', '面包', '源自古英语 brēad', '["breads 面包（复数）","breadcrumb 面包屑"]', '[{"en":"I bought a loaf of bread from the bakery.","cn":"我从面包店买了一条面包。"}]', 1),
('w2007', 'ielts', 'rice', 'raɪs', 'raɪs', '["n"]', '米饭；稻米', '米饭', '源自古法语 ris', '["rices 稻米（复数）","ricefield 稻田"]', '[{"en":"We eat rice almost every day.","cn":"我们几乎每天都吃米饭。"}]', 1),
('w2008', 'kaoyan', 'egg', 'eɡ', 'eɡ', '["n"]', '鸡蛋；卵', '鸡蛋', '源自古诺尔斯语 egg', '["eggs 鸡蛋（复数）","egghead 书呆子"]', '[{"en":"He fried two eggs for breakfast.","cn":"他煎了两个鸡蛋当早餐。"}]', 1),
('w2009', 'tem4', 'apple', 'ˈæpl', 'ˈæpl', '["n"]', '苹果', '苹果', '源自古英语 æppel', '["apples 苹果（复数）","apple juice 苹果汁"]', '[{"en":"An apple a day keeps the doctor away.","cn":"一天一苹果，医生远离我。"}]', 1),
('w2010', 'toefl', 'banana', 'bəˈnɑːnə', 'bəˈnænə', '["n"]', '香蕉', '香蕉', '源自葡萄牙语或西班牙语，来自非洲语言', '["bananas 香蕉（复数）","banana split 香蕉船（甜品）"]', '[{"en":"The monkey is eating a banana.","cn":"猴子正在吃香蕉。"}]', 1),
('w2011', 'zhongkao', 'orange', 'ˈɒrɪndʒ', 'ˈɔːrɪndʒ', '["n","adj"]', '橙子；橙色的', '橙子', '源自梵语 naranga', '["oranges 橙子（复数）","orangeade 橙汁饮料"]', '[{"en":"I like oranges better than apples.","cn":"比起苹果，我更喜欢橙子。"}]', 1),
('w2012', 'business', 'tea', 'tiː', 'tiː', '["n"]', '茶；茶叶', '茶', '源自汉语“茶”的音译', '["teapot 茶壶","teacup 茶杯"]', '[{"en":"Would you like a cup of tea?","cn":"你想来杯茶吗？"}]', 1),
('w2013', 'cet4', 'coffee', 'ˈkɒfi', 'ˈkɔːfi', '["n"]', '咖啡', '咖啡', '源自阿拉伯语 qahwa', '["coffees 咖啡（复数）","coffeehouse 咖啡馆"]', '[{"en":"I need a strong coffee to wake up.","cn":"我需要一杯浓咖啡来提神。"}]', 1),
('w2014', 'cet6', 'sugar', 'ˈʃʊɡə', 'ˈʃʊɡər', '["n"]', '糖；食糖', '糖', '源自梵语 sharkara', '["sugary 含糖的","sugar cane 甘蔗"]', '[{"en":"How much sugar do you want in your tea?","cn":"你的茶里要加多少糖？"}]', 1),
('w2015', 'daily', 'salt', 'sɔːlt', 'sɔːlt', '["n","v"]', '盐；加盐于', '盐', '源自古英语 sealt', '["salty 咸的","saltwater 盐水"]', '[{"en":"The soup needs more salt.","cn":"这汤需要多加点盐。"}]', 1),
('w2016', 'gaokao', 'meat', 'miːt', 'miːt', '["n"]', '肉；肉类', '肉', '源自古英语 mete，意为“食物”', '["meaty 肉多的","meatball 肉丸"]', '[{"en":"I don''t eat meat on Fridays.","cn":"我星期五不吃肉。"}]', 1),
('w2017', 'gre', 'vegetable', 'ˈvedʒtəbl', 'ˈvedʒtəbl', '["n"]', '蔬菜', '蔬菜', '源自拉丁语 vegetabilis，意为“有生命的”', '["vegetables 蔬菜（复数）","vegetarian 素食者"]', '[{"en":"You should eat more vegetables every day.","cn":"你每天应该多吃蔬菜。"}]', 1),
('w2018', 'ielts', 'fruit', 'fruːt', 'fruːt', '["n"]', '水果；果实', '水果', '源自拉丁语 fructus', '["fruits 水果（复数）","fruitful 富有成效的"]', '[{"en":"She buys fresh fruit from the market.","cn":"她从市场买新鲜水果。"}]', 1),
('w2019', 'kaoyan', 'juice', 'dʒuːs', 'dʒuːs', '["n"]', '果汁；果汁饮料', '果汁', '源自古法语 jus', '["juices 果汁（复数）","juicy 多汁的"]', '[{"en":"I prefer orange juice to apple juice.","cn":"比起苹果汁，我更喜欢橙汁。"}]', 1),
('w2020', 'tem4', 'candy', 'ˈkændi', 'ˈkændi', '["n"]', '糖果', '糖果', '源自阿拉伯语 qandi，意为“用糖蜜的”', '["candies 糖果（复数）","candy store 糖果店"]', '[{"en":"The kids love eating candy.","cn":"孩子们喜欢吃糖果。"}]', 1);

INSERT INTO wzh_wb_word
  (id, book_id, word, phonetic_uk, phonetic_us, pos, meaning, meaning_short, root, derivatives, examples, difficulty)
VALUES
('w2021', 'toefl', 'cookie', 'ˈkʊki', 'ˈkʊki', '["n"]', '饼干；曲奇', '饼干', '源自荷兰语 koekje，意为“小蛋糕”', '["cookies 饼干（复数）","cookie jar 饼干罐"]', '[{"en":"Would you like a chocolate chip cookie?","cn":"你想吃一块巧克力碎片饼干吗？"}]', 1),
('w2022', 'zhongkao', 'cake', 'keɪk', 'keɪk', '["n"]', '蛋糕；饼', '蛋糕', '源自古诺尔斯语 kaka', '["cakes 蛋糕（复数）","cupcake 纸杯蛋糕"]', '[{"en":"We had a birthday cake for her.","cn":"我们为她准备了一个生日蛋糕。"}]', 1),
('w2023', 'business', 'knife', 'naɪf', 'naɪf', '["n"]', '刀；餐刀', '刀', '源自古英语 cnif', '["knives 刀（复数）","pocketknife 折叠小刀"]', '[{"en":"Cut the bread with a knife.","cn":"用刀切面包。"}]', 1),
('w2024', 'cet4', 'fork', 'fɔːk', 'fɔːrk', '["n"]', '叉子；餐叉', '叉子', '源自古英语 forca，源自拉丁语 furca', '["forks 叉子（复数）","forklift 叉车"]', '[{"en":"He eats with a fork and knife.","cn":"他用叉子和刀吃饭。"}]', 1),
('w2025', 'cet6', 'spoon', 'spuːn', 'spuːn', '["n"]', '勺子；匙', '勺子', '源自古英语 spōn', '["spoons 勺子（复数）","spoonful 一匙的量"]', '[{"en":"Stir the soup with a spoon.","cn":"用勺子搅拌汤。"}]', 1),
('w2026', 'daily', 'plate', 'pleɪt', 'pleɪt', '["n"]', '盘子；碟子', '盘子', '源自古法语 plate，意为“金属板”', '["plates 盘子（复数）","plateful 一盘之量"]', '[{"en":"The waiter put the food on a plate.","cn":"服务员把食物放在盘子里。"}]', 1),
('w2027', 'gaokao', 'bowl', 'bəʊl', 'boʊl', '["n"]', '碗；钵', '碗', '源自古英语 bolla', '["bowls 碗（复数）","bowlful 一碗之量"]', '[{"en":"He ate a bowl of rice.","cn":"他吃了一碗米饭。"}]', 1),
('w2028', 'gre', 'cup', 'kʌp', 'kʌp', '["n"]', '杯子；茶杯', '杯子', '源自古英语 cuppe', '["cups 杯子（复数）","cupful 一杯之量"]', '[{"en":"May I have a cup of coffee?","cn":"我可以来一杯咖啡吗？"}]', 1),
('w2029', 'ielts', 'glass', 'ɡlɑːs', 'ɡlæs', '["n"]', '玻璃；玻璃杯', '玻璃杯', '源自古英语 glæs', '["glasses 玻璃杯；眼镜","glass bottle 玻璃瓶"]', '[{"en":"She drank a glass of water.","cn":"她喝了一杯水。"}]', 1),
('w2030', 'kaoyan', 'bottle', 'ˈbɒtl', 'ˈbɑːtl', '["n"]', '瓶子', '瓶子', '源自拉丁语 butticula', '["bottles 瓶子（复数）","bottled 瓶装的"]', '[{"en":"This bottle is full of milk.","cn":"这个瓶子装满了牛奶。"}]', 1),
('w2031', 'tem4', 'restaurant', 'ˈrestrɒnt', 'ˈrestərɑːnt', '["n"]', '餐馆；饭店', '餐馆', '源自法语 restaurant，原意为“恢复体力的食物”', '["restaurants 餐馆（复数）","restaurateur 餐馆老板"]', '[{"en":"We had dinner at a Chinese restaurant.","cn":"我们在一家中国餐馆吃了晚餐。"}]', 1),
('w2032', 'toefl', 'cook', 'kʊk', 'kʊk', '["v","n"]', '烹饪；做饭；厨师', '烹饪/厨师', '源自古英语 cōc，源自拉丁语 coquus', '["cooked 烹饪过的（过去式）","cooker 炊具"]', '[{"en":"My father cooks dinner every Sunday.","cn":"我父亲每个星期天做晚餐。"}]', 1),
('w2033', 'zhongkao', 'food', 'fuːd', 'fuːd', '["n"]', '食物；食品', '食物', '源自古英语 fōda', '["foods 食物（复数）","foodie 美食家"]', '[{"en":"This restaurant serves delicious food.","cn":"这家餐馆供应美味的食物。"}]', 1),
('w2034', 'business', 'hungry', 'ˈhʌŋɡri', 'ˈhʌŋɡri', '["adj"]', '饥饿的；渴望的', '饥饿的', '源自古英语 hungrig', '["hungrier 更饿（比较级）","hungriest 最饿（最高级）"]', '[{"en":"I''m so hungry that I could eat a horse.","cn":"我饿得能吃下一匹马。"}]', 1),
('w2035', 'cet4', 'thirsty', 'ˈθɜːsti', 'ˈθɜːrsti', '["adj"]', '口渴的；渴望的', '口渴的', '源自古英语 thyrstig', '["thirstier 更渴（比较级）","thirstily 口渴地"]', '[{"en":"After running, I was very thirsty.","cn":"跑步之后我非常口渴。"}]', 1),
('w2036', 'cet6', 'family', 'ˈfæməli', 'ˈfæməli', '["n"]', '家庭；家人', '家庭', '源自拉丁语 familia', '["families 家庭（复数）","family member 家庭成员"]', '[{"en":"My family lives in a small town.","cn":"我的家人住在一个小镇上。"}]', 1),
('w2037', 'daily', 'mother', 'ˈmʌðə', 'ˈmʌðər', '["n"]', '母亲；妈妈', '母亲', '源自古英语 mōdor', '["motherhood 母性","motherly 慈母般的"]', '[{"en":"My mother cooks very well.","cn":"我妈妈做饭很好。"}]', 1),
('w2038', 'gaokao', 'father', 'ˈfɑːðə', 'ˈfɑːðər', '["n"]', '父亲；爸爸', '父亲', '源自古英语 fæder', '["fatherhood 父性","fatherly 慈父般的"]', '[{"en":"His father works in a bank.","cn":"他父亲在一家银行工作。"}]', 1),
('w2039', 'gre', 'parent', 'ˈpeərənt', 'ˈperənt', '["n"]', '父/母；家长', '父母', '源自拉丁语 parēns，意为“生育者”', '["parents 父母（复数）","parental 父母的"]', '[{"en":"Both my parents are teachers.","cn":"我父母都是教师。"}]', 1),
('w2040', 'ielts', 'brother', 'ˈbrʌðə', 'ˈbrʌðər', '["n"]', '兄弟；哥哥；弟弟', '兄弟', '源自古英语 brōthor', '["brothers 兄弟（复数）","brotherhood 兄弟情谊"]', '[{"en":"I have two brothers and one sister.","cn":"我有两个兄弟和一个姐妹。"}]', 1);

INSERT INTO wzh_wb_word
  (id, book_id, word, phonetic_uk, phonetic_us, pos, meaning, meaning_short, root, derivatives, examples, difficulty)
VALUES
('w2041', 'kaoyan', 'sister', 'ˈsɪstə', 'ˈsɪstər', '["n"]', '姐妹；姐姐；妹妹', '姐妹', '源自古英语 sweostor', '["sisters 姐妹（复数）","sisterhood 姐妹情谊"]', '[{"en":"My sister is younger than me.","cn":"我妹妹比我小。"}]', 1),
('w2042', 'tem4', 'baby', 'ˈbeɪbi', 'ˈbeɪbi', '["n"]', '婴儿；宝贝', '婴儿', '可能源自 babys，模仿婴儿发音', '["babies 婴儿（复数）","babyhood 婴儿期"]', '[{"en":"The baby is crying.","cn":"婴儿在哭。"}]', 1),
('w2043', 'toefl', 'child', 'tʃaɪld', 'tʃaɪld', '["n"]', '孩子；儿童', '孩子', '源自古英语 cild', '["children 孩子（复数）","childhood 童年"]', '[{"en":"Every child needs love and care.","cn":"每个孩子都需要爱和关怀。"}]', 1),
('w2044', 'zhongkao', 'home', 'həʊm', 'hoʊm', '["n","adv"]', '家；家庭；家乡；在家', '家', '源自古英语 hām', '["homeless 无家可归的","homelike 像家一样的"]', '[{"en":"I want to go home now.","cn":"我现在想回家。"}]', 1),
('w2045', 'business', 'house', 'haʊs', 'haʊs', '["n"]', '房子；住宅', '房子', '源自古英语 hūs', '["houses 房子（复数）","household 家庭"]', '[{"en":"They bought a new house near the park.","cn":"他们在公园附近买了一栋新房子。"}]', 1),
('w2046', 'cet4', 'room', 'ruːm', 'ruːm', '["n"]', '房间；空间', '房间', '源自古英语 rūm', '["rooms 房间（复数）","roommate 室友"]', '[{"en":"This room is very bright.","cn":"这个房间很明亮。"}]', 1),
('w2047', 'cet6', 'kitchen', 'ˈkɪtʃɪn', 'ˈkɪtʃɪn', '["n"]', '厨房', '厨房', '源自拉丁语 coquina', '["kitchens 厨房（复数）","kitchenware 厨房用具"]', '[{"en":"My mother is in the kitchen cooking dinner.","cn":"我妈妈在厨房做晚饭。"}]', 1),
('w2048', 'daily', 'bedroom', 'ˈbedruːm', 'ˈbedruːm', '["n"]', '卧室', '卧室', 'bed（床）+ room（房间）', '["bedrooms 卧室（复数）","bedroom furniture 卧室家具"]', '[{"en":"I sleep in my bedroom at night.","cn":"我晚上在卧室睡觉。"}]', 1),
('w2049', 'gaokao', 'bathroom', 'ˈbɑːθruːm', 'ˈbæθruːm', '["n"]', '浴室；卫生间', '卫生间', 'bath（浴）+ room（房间）', '["bathrooms 卫生间（复数）","bathroom mirror 浴室镜子"]', '[{"en":"He is in the bathroom taking a shower.","cn":"他在浴室洗澡。"}]', 1),
('w2050', 'gre', 'school', 'skuːl', 'skuːl', '["n"]', '学校；上学', '学校', '源自希腊语 skholē，意为“闲暇”', '["schools 学校（复数）","schoolbag 书包"]', '[{"en":"The children go to school by bus.","cn":"孩子们坐公交车上学。"}]', 1),
('w2051', 'ielts', 'teacher', 'ˈtiːtʃə', 'ˈtiːtʃər', '["n"]', '教师；老师', '老师', 'teach（教）+ -er（表人）', '["teachers 教师（复数）","teacher''s desk 讲台"]', '[{"en":"Our English teacher is very kind.","cn":"我们的英语老师非常和蔼。"}]', 1),
('w2052', 'tem4', 'student', 'ˈstjuːdnt', 'ˈstuːdnt', '["n"]', '学生；学员', '学生', '源自拉丁语 studēre，意为“学习”', '["students 学生（复数）","student body 全体学生"]', '[{"en":"She is a diligent student.","cn":"她是一个勤奋的学生。"}]', 1),
('w2053', 'toefl', 'class', 'klɑːs', 'klæs', '["n"]', '班级；课堂；课', '班级/课', '源自拉丁语 classis', '["classes 班级（复数）","classroom 教室"]', '[{"en":"We have math class at nine.","cn":"我们九点钟上数学课。"}]', 1),
('w2054', 'zhongkao', 'classroom', 'ˈklɑːsruːm', 'ˈklæsruːm', '["n"]', '教室', '教室', 'class（班级）+ room（房间）', '["classrooms 教室（复数）","classroom activity 课堂活动"]', '[{"en":"The classroom is clean and bright.","cn":"教室干净又明亮。"}]', 1),
('w2055', 'business', 'book', 'bʊk', 'bʊk', '["n","v"]', '书；书籍；预订', '书', '源自古英语 bōc', '["books 书（复数）","bookstore 书店"]', '[{"en":"I''m reading an interesting book.","cn":"我正在读一本有趣的书。"}]', 1),
('w2056', 'cet4', 'pen', 'pen', 'pen', '["n"]', '钢笔；笔', '钢笔', '源自拉丁语 penna，意为“羽毛”', '["pens 钢笔（复数）","penholder 笔架"]', '[{"en":"May I borrow your pen?","cn":"我可以借用你的钢笔吗？"}]', 1),
('w2057', 'cet6', 'pencil', 'ˈpensl', 'ˈpensl', '["n"]', '铅笔', '铅笔', '源自拉丁语 penicillus，意为“小刷子”', '["pencils 铅笔（复数）","pencil case 铅笔盒"]', '[{"en":"She wrote the notes with a pencil.","cn":"她用铅笔写笔记。"}]', 1),
('w2058', 'daily', 'desk', 'desk', 'desk', '["n"]', '书桌；课桌', '书桌', '源自中世纪拉丁语 desca', '["desks 书桌（复数）","desk lamp 台灯"]', '[{"en":"There is a computer on the desk.","cn":"桌上有一台电脑。"}]', 1),
('w2059', 'gaokao', 'chair', 'tʃeə', 'tʃer', '["n"]', '椅子', '椅子', '源自拉丁语 cathedra', '["chairs 椅子（复数）","armchair 扶手椅"]', '[{"en":"Please sit on the chair.","cn":"请坐在椅子上。"}]', 1),
('w2060', 'gre', 'blackboard', 'ˈblækbɔːd', 'ˈblækbɔːrd', '["n"]', '黑板', '黑板', 'black（黑色）+ board（板）', '["blackboards 黑板（复数）","blackboard eraser 黑板擦"]', '[{"en":"The teacher wrote on the blackboard.","cn":"老师写在黑板上。"}]', 1);

INSERT INTO wzh_wb_word
  (id, book_id, word, phonetic_uk, phonetic_us, pos, meaning, meaning_short, root, derivatives, examples, difficulty)
VALUES
('w2061', 'ielts', 'study', '/ˈstʌdi/', '/ˈstʌdi/', '["v","n"]', '学习，研究；书房', '学习；研究', '源自拉丁语studium，意为‘热忱、钻研’', '["student 学生","studious 好学的"]', '[{"en":"She studies English every day.","cn":"她每天学习英语。"}]', 1),
('w2062', 'tem4', 'learn', '/lɜːn/', '/lɜːrn/', '["v"]', '学习，学会；得知', '学习；得知', '古英语leornian，与‘足迹’相关，引申为通过学习获取知识', '["learner 学习者","learning 学习"]', '[{"en":"We learn from our mistakes.","cn":"我们从错误中学习。"}]', 1),
('w2063', 'toefl', 'work', '/wɜːk/', '/wɜːrk/', '["v","n"]', '工作，劳动；作品，著作', '工作；作品', '古英语weorc，意为‘做体力或脑力劳动’', '["worker 工人","workable 可行的"]', '[{"en":"He works in a bank.","cn":"他在银行工作。"}]', 1),
('w2064', 'zhongkao', 'office', '/ˈɒfɪs/', '/ˈɔːfɪs/', '["n"]', '办公室；职务；办事处', '办公室；职务', '源自拉丁语officium，‘职务、职责’', '["officer 官员","official 官方的"]', '[{"en":"My office is on the fifth floor.","cn":"我的办公室在五楼。"}]', 1),
('w2065', 'business', 'computer', '/kəmˈpjuːtə(r)/', '/kəmˈpjuːtər/', '["n"]', '计算机，电脑', '计算机', '来自compute（计算）+ -er（表物）', '["computerize 使计算机化","computation 计算"]', '[{"en":"I use a computer for work.","cn":"我使用电脑工作。"}]', 1),
('w2066', 'cet6', 'business', '/ˈbɪznəs/', '/ˈbɪznəs/', '["n"]', '商业，生意；企业；事务', '商业；生意', '古英语bisig（忙碌）+ -ness（名词后缀）', '["businessman 商人","busy 忙碌的"]', '[{"en":"She runs a small business.","cn":"她经营一家小企业。"}]', 1),
('w2067', 'daily', 'project', '/ˈprɒdʒekt/', '/ˈprɑːdʒekt/', '["n","v"]', '项目，工程；计划；投射', '项目；计划', '拉丁语proicere，‘向前抛出’，引申为计划', '["projection 投影；预测","projector 投影仪"]', '[{"en":"We are working on a new project.","cn":"我们正在做一个新项目。"}]', 2),
('w2068', 'gaokao', 'team', '/tiːm/', '/tiːm/', '["n","v"]', '团队，队伍；合作', '团队', '古英语team，‘一组拉车的牲畜’，后指一组人', '["teammate 队友","teamwork 团队合作"]', '[{"en":"Our team won the match.","cn":"我们队赢了比赛。"}]', 1),
('w2069', 'gre', 'meeting', '/ˈmiːtɪŋ/', '/ˈmiːtɪŋ/', '["n"]', '会议，集会；会面', '会议', '来自meet（遇见）+ -ing', '["meet 遇见","meeting room 会议室"]', '[{"en":"We have a meeting at 10 o''clock.","cn":"我们十点开会。"}]', 1),
('w2070', 'ielts', 'email', '/ˈiːmeɪl/', '/ˈiːmeɪl/', '["n","v"]', '电子邮件；给…发电子邮件', '电子邮件', 'electronic（电子）+ mail（邮件）的缩写', '["e-mail 电子邮件","mail 邮件"]', '[{"en":"Please send me an email.","cn":"请给我发一封电子邮件。"}]', 1),
('w2071', 'tem4', 'technology', '/tekˈnɒlədʒi/', '/tekˈnɑːlədʒi/', '["n"]', '技术，科技；工艺', '技术；科技', '希腊语techne（技艺）+ logia（学问）', '["technological 技术的","technologist 技术专家"]', '[{"en":"Technology changes our lives.","cn":"科技改变了我们的生活。"}]', 1),
('w2072', 'toefl', 'data', '/ˈdeɪtə/', '/ˈdeɪtə/', '["n"]', '数据，资料', '数据', '拉丁语datum（给）的复数形式', '["database 数据库","data processing 数据处理"]', '[{"en":"We need more data for analysis.","cn":"我们需要更多数据进行分析。"}]', 1),
('w2073', 'zhongkao', 'network', '/ˈnetwɜːk/', '/ˈnetwɜːrk/', '["n"]', '网络；人际网；广播网', '网络', 'net（网）+ work（工作）', '["networking 人际关系","netizen 网民"]', '[{"en":"The computer network is down.","cn":"计算机网络宕机了。"}]', 1),
('w2074', 'business', 'skill', '/skɪl/', '/skɪl/', '["n"]', '技能，技巧；本领', '技能', '古诺尔斯语skil，‘区分，知识’', '["skilled 熟练的","skillful 灵巧的"]', '[{"en":"He has excellent English skills.","cn":"他有出色的英语技能。"}]', 1),
('w2075', 'cet6', 'education', '/ˌedʒuˈkeɪʃn/', '/ˌedʒuˈkeɪʃn/', '["n"]', '教育；培养；教育学', '教育', '拉丁语educare，‘引出、培养’', '["educate 教育","educational 教育的"]', '[{"en":"Education is important for everyone.","cn":"教育对每个人都很重要。"}]', 1),
('w2076', 'daily', 'university', '/ˌjuːnɪˈvɜːsəti/', '/ˌjuːnɪˈvɜːrsəti/', '["n"]', '大学；综合性大学', '大学', '拉丁语universitas，‘全体、社团’', '["universal 普遍的","university student 大学生"]', '[{"en":"She studies at a university.","cn":"她在大学学习。"}]', 1),
('w2077', 'gaokao', 'exam', '/ɪɡˈzæm/', '/ɪɡˈzæm/', '["n"]', '考试；检查', '考试', 'examination的缩写，源自拉丁语examinare', '["examine 检查","examination 考试"]', '[{"en":"I have an exam tomorrow.","cn":"我明天有考试。"}]', 1),
('w2078', 'gre', 'career', '/kəˈrɪə(r)/', '/kəˈrɪr/', '["n"]', '职业，生涯；事业', '职业；生涯', '法语carrière，‘道路’，引申为职业生涯', '["careerist 野心家","career-oriented 以事业为导向的"]', '[{"en":"She has a successful career in law.","cn":"她在法律界有成功的事业。"}]', 2),
('w2079', 'ielts', 'manager', '/ˈmænɪdʒə(r)/', '/ˈmænɪdʒər/', '["n"]', '经理；管理人员；经纪人', '经理', 'manage（管理）+ -er（人）', '["management 管理","manageable 可管理的"]', '[{"en":"The manager is in a meeting.","cn":"经理正在开会。"}]', 1),
('w2080', 'tem4', 'company', '/ˈkʌmpəni/', '/ˈkʌmpəni/', '["n"]', '公司；陪伴；同伴', '公司', '拉丁语com-（一起）+ panis（面包），‘共食者’', '["companion 同伴","accompany 陪伴"]', '[{"en":"He works for a big company.","cn":"他在一家大公司工作。"}]', 1);

INSERT INTO wzh_wb_word
  (id, book_id, word, phonetic_uk, phonetic_us, pos, meaning, meaning_short, root, derivatives, examples, difficulty)
VALUES
('w2081', 'toefl', 'market', '/ˈmɑːkɪt/', '/ˈmɑːrkɪt/', '["n","v"]', '市场；集市；推销', '市场', '拉丁语mercatus，‘交易’', '["marketing 营销","marketable 有市场的"]', '[{"en":"The market is crowded today.","cn":"今天市场很拥挤。"}]', 1),
('w2082', 'zhongkao', 'product', '/ˈprɒdʌkt/', '/ˈprɑːdʌkt/', '["n"]', '产品；产物；结果', '产品', '拉丁语producere，‘生产’', '["production 生产","productive 多产的"]', '[{"en":"This product is popular.","cn":"这个产品很受欢迎。"}]', 2),
('w2083', 'business', 'service', '/ˈsɜːvɪs/', '/ˈsɜːrvɪs/', '["n","v"]', '服务；维修；服役', '服务', '拉丁语servitium，‘奴隶状态’→服务', '["servant 仆人","serving 服务"]', '[{"en":"The service is excellent.","cn":"服务很好。"}]', 1),
('w2084', 'cet6', 'customer', '/ˈkʌstəmə(r)/', '/ˈkʌstəmər/', '["n"]', '顾客，客户', '顾客', 'custom（习惯）+ -er，按习惯购买的人', '["custom 习俗","customize 定制"]', '[{"en":"The customer is always right.","cn":"顾客总是对的。"}]', 1),
('w2085', 'daily', 'design', '/dɪˈzaɪn/', '/dɪˈzaɪn/', '["n","v"]', '设计；图案；构思', '设计', '拉丁语designare，‘标记、指定’', '["designer 设计师","designing 设计"]', '[{"en":"She designed a new logo.","cn":"她设计了一个新标志。"}]', 1),
('w2086', 'gaokao', 'engineer', '/ˌendʒɪˈnɪə(r)/', '/ˌendʒɪˈnɪr/', '["n","v"]', '工程师；设计，建造', '工程师', '拉丁语ingenium，‘才智、创造’', '["engineering 工程学","engine 发动机"]', '[{"en":"He is a software engineer.","cn":"他是一名软件工程师。"}]', 2),
('w2087', 'gre', 'research', '/rɪˈsɜːtʃ/', '/rɪˈsɜːrtʃ/', '["n","v"]', '研究，调查', '研究', '古法语recercher，‘再寻找’', '["researcher 研究员","researchable 可研究的"]', '[{"en":"She is doing research on climate.","cn":"她正在做气候研究。"}]', 2),
('w2088', 'ielts', 'report', '/rɪˈpɔːt/', '/rɪˈpɔːrt/', '["n","v"]', '报告；报道；汇报', '报告', '拉丁语reportare，‘带回’', '["reporter 记者","reportedly 据报道"]', '[{"en":"Please write a report on sales.","cn":"请写一份销售报告。"}]', 1),
('w2089', 'tem4', 'presentation', '/ˌpreznˈteɪʃn/', '/ˌpriːzenˈteɪʃn/', '["n"]', '展示，演示；陈述；赠送', '演示；展示', '拉丁语praesentare，‘呈现’', '["present 展示；礼物","presenter 主持人"]', '[{"en":"I have a presentation today.","cn":"我今天有一个演示。"}]', 2),
('w2090', 'toefl', 'interview', '/ˈɪntəvjuː/', '/ˈɪntərvjuː/', '["n","v"]', '面试；采访；接见', '面试；采访', 'inter-（互相）+ view（看）', '["interviewer 面试官","interviewee 被面试者"]', '[{"en":"She has a job interview tomorrow.","cn":"她明天有个工作面试。"}]', 2),
('w2091', 'zhongkao', 'salary', '/ˈsæləri/', '/ˈsæləri/', '["n"]', '薪水，工资', '工资', '拉丁语salarium，‘买盐的钱’', '["salaried 领取薪水的","wage 工资"]', '[{"en":"His salary is high.","cn":"他的薪水很高。"}]', 2),
('w2092', 'business', 'apply', '/əˈplaɪ/', '/əˈplaɪ/', '["v"]', '申请；应用；适用', '申请；应用', '拉丁语applicare，‘连接、依附’', '["application 申请；应用","applicant 申请人"]', '[{"en":"Please apply for the position.","cn":"请申请这个职位。"}]', 2),
('w2093', 'daily', 'internship', '/ˈɪntɜːnʃɪp/', '/ˈɪntɜːrnʃɪp/', '["n"]', '实习；实习期', '实习', 'intern（实习生）+ -ship（身份）', '["intern 实习生","external 外部的"]', '[{"en":"He did an internship at a startup.","cn":"他在一家创业公司实习。"}]', 2),
('w2094', 'gaokao', 'training', '/ˈtreɪnɪŋ/', '/ˈtreɪnɪŋ/', '["n"]', '训练；培训', '培训', 'train（训练）+ -ing', '["train 训练；火车","trainer 教练"]', '[{"en":"The training lasts three days.","cn":"培训持续三天。"}]', 1),
('w2095', 'gre', 'language', '/ˈlæŋɡwɪdʒ/', '/ˈlæŋɡwɪdʒ/', '["n"]', '语言；单词；措辞', '语言', '拉丁语lingua，‘舌头、语言’', '["linguistic 语言的","language learner 语言学习者"]', '[{"en":"English is a global language.","cn":"英语是一种全球语言。"}]', 1),
('w2096', 'tem4', 'science', '/ˈsaɪəns/', '/ˈsaɪəns/', '["n"]', '科学；学科', '科学', '拉丁语scientia，‘知识’', '["scientist 科学家","scientific 科学的"]', '[{"en":"Science is changing the world.","cn":"科学正在改变世界。"}]', 1),
('w2097', 'toefl', 'math', '/mæθ/', '/mæθ/', '["n"]', '数学（等于mathematics）', '数学', '缩写自mathematics，源自希腊语mathema', '["mathematics 数学","mathematical 数学的"]', '[{"en":"I like math and physics.","cn":"我喜欢数学和物理。"}]', 1),
('w2098', 'zhongkao', 'history', '/ˈhɪstri/', '/ˈhɪstəri/', '["n"]', '历史；历史学；来历', '历史', '希腊语historia，‘探究、故事’', '["historical 历史的","historian 历史学家"]', '[{"en":"We study history at school.","cn":"我们在学校学习历史。"}]', 1),
('w2099', 'business', 'culture', '/ˈkʌltʃə(r)/', '/ˈkʌltʃər/', '["n"]', '文化；教养；种植', '文化', '拉丁语cultura，‘耕作、培养’', '["cultural 文化的","cultured 有教养的"]', '[{"en":"Chinese culture is rich.","cn":"中国文化很丰富。"}]', 2),
('w2100', 'daily', 'society', '/səˈsaɪəti/', '/səˈsaɪəti/', '["n"]', '社会；社团；交往', '社会', '拉丁语societas，‘伙伴关系’', '["social 社会的","sociology 社会学"]', '[{"en":"We live in a modern society.","cn":"我们生活在现代社会。"}]', 2);

INSERT INTO wzh_wb_word
  (id, book_id, word, phonetic_uk, phonetic_us, pos, meaning, meaning_short, root, derivatives, examples, difficulty)
VALUES
('w2101', 'toefl', 'economy', '/ɪˈkɒnəmi/', '/ɪˈkɑːnəmi/', '["n"]', '经济；节约；经济制度', '经济', '希腊语oikonomia，‘家庭管理’', '["economic 经济的","economist 经济学家"]', '[{"en":"The economy is growing.","cn":"经济正在增长。"}]', 2),
('w2102', 'business', 'finance', '/ˈfaɪnæns/', '/ˈfaɪnæns/', '["n","v"]', '金融；财政；为…提供资金', '金融；财政', '古法语finance，‘结束债务’', '["financial 金融的","financing 融资"]', '[{"en":"She works in finance.","cn":"她在金融行业工作。"}]', 2),
('w2103', 'toefl', 'account', '/əˈkaʊnt/', '/əˈkaʊnt/', '["n","v"]', '账户；解释；账目；视为', '账户；解释', '拉丁语computare，‘计算’有前缀ad-', '["accountant 会计师","accounting 会计"]', '[{"en":"I have a bank account.","cn":"我有一个银行账户。"}]', 2),
('w2104', 'business', 'profit', '/ˈprɒfɪt/', '/ˈprɑːfɪt/', '["n","v"]', '利润；收益；获利', '利润', '拉丁语profectus，‘进展、利益’', '["profitable 有利可图的","nonprofit 非盈利的"]', '[{"en":"The company made a big profit.","cn":"这家公司赚了大利润。"}]', 2);

-- 验收查询
SELECT book_id, COUNT(*) AS wzh_count FROM wzh_wb_word GROUP BY book_id ORDER BY book_id;
