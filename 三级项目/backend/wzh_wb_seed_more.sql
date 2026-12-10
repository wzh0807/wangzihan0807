-- 姓名：王子涵 | 学号：0807 | 时间：2026-12-02 | 大模型：DeepSeek-V4.1-Flash
--
-- 功能名称：背单词模块扩充词库数据
-- 功能简介：由 backend/tools/wzh_gen_more_words.js 调用大模型生成并写入，
--           把 11 本词书各补到至少 40 个单词；
--           重建顺序为 wzh_wb_schema.sql -> wzh_wb_seed.sql -> 本文件。
-- 生成时间：2026/12/10 15:24:23

SET NAMES utf8mb4;
USE wzh_fullstack;

-- 扩充单词：共 272 条，pos / derivatives / examples 以 JSON 字符串入库
INSERT INTO wzh_wb_word
  (id, book_id, word, phonetic_uk, phonetic_us, pos, meaning, meaning_short, root, derivatives, examples, difficulty)
VALUES
('w2108', 'business', 'butter', 'ˈbʌtə(r)', 'ˈbʌtər', '["n","v"]', '黄油；涂黄油于', '黄油', '源自拉丁语 butyrum，来自希腊语。', '["butterfly 蝴蝶","buttery 涂黄油的面包"]', '[{"en":"Spread butter on the toast.","cn":"在吐司上抹黄油。"}]', 1),
('w2109', 'cet4', 'cheese', 'tʃiːz', 'tʃiːz', '["n"]', '奶酪；干酪', '奶酪', '源自拉丁语 caseus，经古英语演变。', '["cheeseburger 芝士汉堡","cheesy 俗气的；干酪味的"]', '[{"en":"I like cheese on my pizza.","cn":"我喜欢披萨上的奶酪。"}]', 1),
('w2110', 'cet6', 'chicken', 'ˈtʃɪkɪn', 'ˈtʃɪkɪn', '["n","adj"]', '鸡；鸡肉；胆小的', '鸡；鸡肉', '古英语 cicen，指幼鸟。', '["chickenpox 水痘","chickenhearted 胆小的"]', '[{"en":"We had fried chicken for dinner.","cn":"晚餐我们吃了炸鸡。"}]', 1),
('w2111', 'daily', 'fish', 'fɪʃ', 'fɪʃ', '["n","v"]', '鱼；鱼肉；钓鱼', '鱼；钓鱼', '古英语 fisc，源自原始日耳曼语。', '["fisherman 渔夫","fishing 钓鱼"]', '[{"en":"They went fishing in the lake.","cn":"他们去湖里钓鱼。"}]', 1),
('w2112', 'gaokao', 'meal', 'miːl', 'miːl', '["n"]', '一餐；膳食；粗粉', '一餐', '古英语 mæl，意为用餐时间。', '["meal ticket 饭票","mealtime 进餐时间"]', '[{"en":"We enjoy a big meal on weekends.","cn":"周末我们享用大餐。"}]', 1),
('w2113', 'gre', 'pizza', 'ˈpiːtsə', 'ˈpiːtsə', '["n"]', '披萨；比萨饼', '披萨', '源自意大利语 pizza，可能来自拉丁语。', '["pizza dough 披萨面团","pizza parlor 披萨店"]', '[{"en":"We ordered a pizza for dinner.","cn":"我们晚餐点了一份披萨。"}]', 1),
('w2114', 'ielts', 'sandwich', 'ˈsænwɪtʃ', 'ˈsænwɪtʃ', '["n","v"]', '三明治；夹在其中', '三明治', '以 Sandwich 伯爵命名。', '["sandwich bar 三明治店","sandwiched 夹在中间的"]', '[{"en":"He made a ham sandwich.","cn":"他做了一个火腿三明治。"}]', 1),
('w2115', 'kaoyan', 'homework', 'ˈhəʊmwɜːk', 'ˈhoʊmwɜːrk', '["n"]', '家庭作业', '作业', 'home 家 + work 工作。', '["homework help 作业帮助","homework assignment 作业任务"]', '[{"en":"I do my homework after dinner.","cn":"晚饭后我做作业。"}]', 1),
('w2116', 'tem4', 'ruler', 'ˈruːlə(r)', 'ˈruːlər', '["n"]', '尺子；统治者', '尺子', 'rule 统治/测量 + -er。', '["ruler of state 国家统治者","ruler measurement 尺子量度"]', '[{"en":"Use a ruler to draw a line.","cn":"用尺子画直线。"}]', 1),
('w2117', 'toefl', 'bag', 'bæɡ', 'bæɡ', '["n","v"]', '包；袋子；捕捉', '包', '古英语 bæg，可能源自斯堪的纳维亚语。', '["handbag 手提包","schoolbag 书包"]', '[{"en":"I carry my bag to school.","cn":"我背着书包去上学。"}]', 1),
('w2118', 'zhongkao', 'friend', 'frend', 'frend', '["n","v"]', '朋友；友人', '朋友', '古英语 freond，意为爱者。', '["friendly 友好的","friendship 友谊"]', '[{"en":"She is my best friend.","cn":"她是我最好的朋友。"}]', 1),
('w2119', 'business', 'bed', 'bed', 'bed', '["n","v"]', '床；河床；安置', '床', '古英语 bedd，源自原始日耳曼语。', '["bedroom 卧室","bedtime 就寝时间"]', '[{"en":"I like sleeping in my bed.","cn":"我喜欢在我的床上睡觉。"}]', 1),
('w2120', 'cet4', 'livingroom', 'ˈlɪvɪŋ ruːm', 'ˈlɪvɪŋ ruːm', '["n"]', '客厅；起居室', '客厅', 'living 生活 + room 房间。', '["living space 居住空间","living area 生活区"]', '[{"en":"We watch TV in the living room.","cn":"我们在客厅看电视。"}]', 1),
('w2121', 'cet6', 'window', 'ˈwɪndəʊ', 'ˈwɪndoʊ', '["n"]', '窗户；窗口', '窗户', '古英语 windeage，意为风之眼。', '["windowpane 窗玻璃","windowsill 窗台"]', '[{"en":"Open the window, please.","cn":"请打开窗户。"}]', 1),
('w2122', 'daily', 'door', 'dɔː(r)', 'dɔːr', '["n"]', '门；门口；途径', '门', '古英语 duru，源自原始日耳曼语。', '["doorbell 门铃","doorknob 门把手"]', '[{"en":"Please close the door.","cn":"请关门。"}]', 1),
('w2123', 'gaokao', 'garden', 'ˈɡɑːdn', 'ˈɡɑːrdn', '["n","v"]', '花园；菜园；从事园艺', '花园', '源自日耳曼语 gart，意为围篱。', '["gardener 园丁","gardening 园艺"]', '[{"en":"My mother has a rose garden.","cn":"我妈妈有一个玫瑰园。"}]', 1),
('w2124', 'gre', 'campus', 'ˈkæmpəs', 'ˈkæmpəs', '["n"]', '校园；大学校区', '校园', '源自拉丁语 campus，意为田野。', '["campus life 校园生活","campus tour 校园参观"]', '[{"en":"The campus is beautiful in autumn.","cn":"秋天的校园很美。"}]', 1),
('w2125', 'ielts', 'leader', '/ˈliːdə/', '/ˈliːdər/', '["n"]', '领导者；领袖；首领', '领导者', '由 lead + -er 构成', '["lead v. 领导","leadership n. 领导力"]', '[{"en":"She is a natural leader.","cn":"她天生是个领导者。"}]', 1),
('w2126', 'kaoyan', 'employee', '/ɪmˈplɔɪiː/', '/ɪmˈplɔɪiː/', '["n"]', '雇员；员工', '员工', '由 employ + -ee 构成', '["employ v. 雇用","employer n. 雇主"]', '[{"en":"The company has 500 employees.","cn":"这家公司有500名员工。"}]', 2),
('w2127', 'tem4', 'software', '/ˈsɒftweə/', '/ˈsɔːftwer/', '["n"]', '软件', '软件', 'soft + ware，与 hardware 相对', '["hardware n. 硬件","software engineer 软件工程师"]', '[{"en":"We need to install new software.","cn":"我们需要安装新软件。"}]', 2);

INSERT INTO wzh_wb_word
  (id, book_id, word, phonetic_uk, phonetic_us, pos, meaning, meaning_short, root, derivatives, examples, difficulty)
VALUES
('w2128', 'toefl', 'hardware', '/ˈhɑːdweə/', '/ˈhɑːrdwer/', '["n"]', '硬件；五金器具', '硬件', 'hard + ware', '["software n. 软件","hardware store 五金店"]', '[{"en":"The hardware is outdated.","cn":"硬件过时了。"}]', 2),
('w2129', 'zhongkao', 'internet', '/ˈɪntənet/', '/ˈɪntərnet/', '["n"]', '互联网；因特网', '互联网', 'international network 的缩写', '["intranet n. 内网","internet access 互联网接入"]', '[{"en":"The internet connects people worldwide.","cn":"互联网连接了世界各地的人们。"}]', 1),
('w2130', 'business', 'degree', '/dɪˈɡriː/', '/dɪˈɡriː/', '["n"]', '学位；程度；度数', '学位', '源自拉丁语 gradus “步骤”', '["graduate n. 毕业生","postgraduate adj. 研究生的"]', '[{"en":"He earned a bachelor''s degree.","cn":"他获得了学士学位。"}]', 2),
('w2131', 'cet4', 'develop', '/dɪˈveləp/', '/dɪˈveləp/', '["v"]', '开发；发展；研制；成长', '开发', '源自法语 développer “展开”', '["development n. 发展","developer n. 开发者"]', '[{"en":"We need to develop new products.","cn":"我们需要开发新产品。"}]', 2),
('w2132', 'cet6', 'program', '/ˈprəʊɡræm/', '/ˈproʊɡræm/', '["n","v"]', '程序；项目；节目；编程', '程序；项目', '源自希腊语 programma “书写公告”', '["programmer n. 程序员","programming n. 编程"]', '[{"en":"He wrote a computer program.","cn":"他写了一个计算机程序。"}]', 2),
('w2133', 'daily', 'code', '/kəʊd/', '/koʊd/', '["n","v"]', '代码；密码；编码', '代码', '源自拉丁语 codex “书”', '["decode v. 解码","encode v. 编码"]', '[{"en":"The code contains a bug.","cn":"代码中有一个错误。"}]', 2),
('w2134', 'gaokao', 'system', '/ˈsɪstəm/', '/ˈsɪstəm/', '["n"]', '系统；体系；制度', '系统', '源自希腊语 systema “组合”', '["systematic adj. 系统的","ecosystem n. 生态系统"]', '[{"en":"The new system is efficient.","cn":"新系统效率很高。"}]', 2),
('w2135', 'gre', 'process', '/ˈprəʊses/', '/ˈprɑːses/', '["n","v"]', '过程；流程；处理', '过程', '源自拉丁语 processus “前进”', '["processing n. 处理","procession n. 行列"]', '[{"en":"The data is processed daily.","cn":"数据每天处理。"}]', 2),
('w2136', 'ielts', 'management', '/ˈmænɪdʒmənt/', '/ˈmænɪdʒmənt/', '["n"]', '管理；经营；管理层', '管理', '由 manage + -ment', '["manage v. 管理","manager n. 经理"]', '[{"en":"Good management is vital.","cn":"良好的管理至关重要。"}]', 2),
('w2137', 'kaoyan', 'strategy', '/ˈstrætədʒi/', '/ˈstrætədʒi/', '["n"]', '战略；策略；计谋', '策略', '源自希腊语 strategia “将军之艺”', '["strategic adj. 战略的","strategist n. 战略家"]', '[{"en":"They developed a marketing strategy.","cn":"他们制定了一项营销策略。"}]', 2),
('w2138', 'tem4', 'client', '/ˈklaɪənt/', '/ˈklaɪənt/', '["n"]', '客户；委托人；当事人', '客户', '源自拉丁语 cliens “追随者”', '["clientele n. 客户群","client-server 客户端-服务器"]', '[{"en":"Our client approved the proposal.","cn":"我们的客户批准了提案。"}]', 2),
('w2139', 'toefl', 'economic', '/ˌiːkəˈnɒmɪk/', '/ˌiːkəˈnɑːmɪk/', '["adj"]', '经济的；经济学的；合算的', '经济的', '源自希腊语 oikonomia “家庭管理”', '["economy n. 经济","economist n. 经济学家"]', '[{"en":"Economic growth is slowing.","cn":"经济增长正在放缓。"}]', 2),
('w2140', 'zhongkao', 'budget', '/ˈbʌdʒɪt/', '/ˈbʌdʒɪt/', '["n","v"]', '预算；安排预算', '预算', '源自法语 bougette “小袋子”', '["budgetary adj. 预算的","budgeting n. 编制预算"]', '[{"en":"We have a limited budget.","cn":"我们预算有限。"}]', 2),
('w2141', 'business', 'investment', '/ɪnˈvestmənt/', '/ɪnˈvestmənt/', '["n"]', '投资；投入', '投资', '由 invest + -ment', '["invest v. 投资","investor n. 投资者"]', '[{"en":"Education is a good investment.","cn":"教育是良好的投资。"}]', 2),
('w2142', 'cet4', 'bonus', '/ˈbəʊnəs/', '/ˈboʊnəs/', '["n"]', '奖金；红利；额外津贴', '奖金', '源自拉丁语 bonus “好的”', '["bonus payment 奖金支付","bonus card 积分卡"]', '[{"en":"She received a big bonus.","cn":"她得到了一笔大奖金。"}]', 2),
('w2143', 'cet6', 'goal', '/ɡəʊl/', '/ɡoʊl/', '["n"]', '目标；球门；得分', '目标', '源自古英语 gol “边界”', '["goalie n. 守门员","goal-oriented 目标导向的"]', '[{"en":"Set realistic goals.","cn":"设定现实的目标。"}]', 1),
('w2144', 'daily', 'task', '/tɑːsk/', '/tæsk/', '["n","v"]', '任务；工作；分派任务', '任务', '源自中世纪拉丁语 tasca “税、任务”', '["task force 特别工作组","taskmaster n. 监工"]', '[{"en":"Complete the task on time.","cn":"按时完成任务。"}]', 1),
('w2145', 'gaokao', 'deadline', '/ˈdedlaɪn/', '/ˈdedlaɪn/', '["n"]', '截止日期；最后期限', '截止日期', 'dead + line，原指囚犯越线即死', '["deadline-driven 以截止日期为导向的","miss deadline 错过截止日期"]', '[{"en":"The deadline is tomorrow.","cn":"截止日期是明天。"}]', 2),
('w2146', 'gre', 'schedule', '/ˈʃedjuːl/', '/ˈskedʒuːl/', '["n","v"]', '时间表；日程；安排', '日程', '源自拉丁语 schedula “小纸片”', '["scheduled adj. 预定的","scheduling n. 调度"]', '[{"en":"Let''s check the schedule.","cn":"让我们看看日程安排。"}]', 2),
('w2147', 'ielts', 'efficient', '/ɪˈfɪʃnt/', '/ɪˈfɪʃnt/', '["adj"]', '高效的；有效率的', '高效', '源自拉丁语 efficere “完成”', '["efficiency n. 效率","inefficient adj. 低效的"]', '[{"en":"This method is efficient.","cn":"这个方法很高效。"}]', 2);

INSERT INTO wzh_wb_word
  (id, book_id, word, phonetic_uk, phonetic_us, pos, meaning, meaning_short, root, derivatives, examples, difficulty)
VALUES
('w2148', 'kaoyan', 'productive', '/prəˈdʌktɪv/', '/prəˈdʌktɪv/', '["adj"]', '多产的；富有成效的', '多产', '源自拉丁语 productivus', '["productivity n. 生产力","unproductive adj. 非生产性的"]', '[{"en":"The meeting was productive.","cn":"会议富有成效。"}]', 2),
('w2149', 'tem4', 'intelligence', '/ɪnˈtelɪdʒəns/', '/ɪnˈtelɪdʒəns/', '["n"]', '智力；情报；智能', '智力', '源自拉丁语 intellegentia “理解”', '["intelligent adj. 聪明的","artificial intelligence 人工智能"]', '[{"en":"Artificial intelligence is advancing.","cn":"人工智能正在进步。"}]', 2),
('w2150', 'toefl', 'innovation', '/ˌɪnəˈveɪʃn/', '/ˌɪnəˈveɪʃn/', '["n"]', '创新；革新；新方法', '创新', '源自拉丁语 innovatio “更新”', '["innovate v. 创新","innovative adj. 创新的"]', '[{"en":"Innovation drives growth.","cn":"创新推动增长。"}]', 2),
('w2151', 'zhongkao', 'startup', '/ˈstɑːtʌp/', '/ˈstɑːrtʌp/', '["n"]', '初创公司；启动', '初创公司', '由 start + up 构成', '["startup culture 创业文化","startup company 创业公司"]', '[{"en":"The startup raised millions.","cn":"这家初创公司筹集了数百万。"}]', 2),
('w2152', 'business', 'recruit', '/rɪˈkruːt/', '/rɪˈkruːt/', '["v","n"]', '招聘；招募；新成员', '招聘', '源自法语 recrute “新兵”', '["recruitment n. 招聘","recruiter n. 招聘者"]', '[{"en":"We need to recruit more engineers.","cn":"我们需要招募更多工程师。"}]', 2),
('w2153', 'cet4', 'promote', '/prəˈməʊt/', '/prəˈmoʊt/', '["v"]', '促进；提升；推销', '促进', '源自拉丁语 promovere “向前移动”', '["promotion n. 晋升；促销","promotional adj. 促销的"]', '[{"en":"They plan to promote the product.","cn":"他们计划推销这个产品。"}]', 2),
('w2154', 'cet6', 'collaborate', '/kəˈlæbəreɪt/', '/kəˈlæbəreɪt/', '["v"]', '合作；协作', '合作', '源自拉丁语 collaborare “共同工作”', '["collaboration n. 合作","collaborative adj. 协作的"]', '[{"en":"The teams will collaborate on the project.","cn":"各团队将合作完成该项目。"}]', 2),
('w2155', 'daily', 'communicate', '/kəˈmjuːnɪkeɪt/', '/kəˈmjuːnɪkeɪt/', '["v"]', '沟通；交流；传达', '沟通', '源自拉丁语 communicare “分享”', '["communication n. 交流","communicative adj. 健谈的"]', '[{"en":"Good leaders communicate clearly.","cn":"好的领导者沟通清晰。"}]', 2),
('w2156', 'gaokao', 'nature', '/ˈneɪtʃə(r)/', '/ˈneɪtʃər/', '["n"]', '自然；自然界；天性；本性', '自然、天性', 'nat-（出生、产生）+ -ure（名词后缀）', '["natural 自然的","naturally 自然地"]', '[{"en":"We should protect nature for future generations.","cn":"我们应该为后代保护自然。"}]', 1),
('w2157', 'gre', 'environment', '/ɪnˈvaɪrənmənt/', '/ɪnˈvaɪrənmənt/', '["n"]', '环境；周围状况；自然环境', '环境', 'environ（环绕）+ -ment（名词后缀）', '["environmental 环境的","environmentally 环境上地"]', '[{"en":"Pollution is damaging the environment.","cn":"污染正在破坏环境。"}]', 1),
('w2158', 'ielts', 'community', '/kəˈmjuːnəti/', '/kəˈmjuːnəti/', '["n"]', '社区；社会；团体；共同体', '社区、团体', 'commun-（共同的）+ -ity（名词后缀）', '["communal 公共的","community-based 以社区为基础的"]', '[{"en":"The community came together to clean the park.","cn":"社区居民一起清理公园。"}]', 1),
('w2159', 'kaoyan', 'modern', '/ˈmɒdn/', '/ˈmɑːdərn/', '["adj"]', '现代的；近代的；新式的', '现代的、新式', 'mod-（方式、模式）+ -ern（形容词后缀）', '["modernize 使现代化","modernity 现代性"]', '[{"en":"Modern technology has changed our lives.","cn":"现代技术改变了我们的生活。"}]', 1),
('w2160', 'tem4', 'ancient', '/ˈeɪnʃənt/', '/ˈeɪnʃənt/', '["adj","n"]', '古代的；古老的；年老的', '古代的、古老', 'anci-（古老）+ -ent（形容词后缀）', '["anciently 在古代","ancientry 古风"]', '[{"en":"There are many ancient ruins in this country.","cn":"这个国家有许多古代遗迹。"}]', 1),
('w2161', 'toefl', 'government', '/ˈɡʌvənmənt/', '/ˈɡʌvərnmənt/', '["n"]', '政府；政体；治理', '政府、治理', 'govern（统治）+ -ment（名词后缀）', '["governmental 政府的","govern 统治"]', '[{"en":"The government is implementing new policies.","cn":"政府正在实施新政策。"}]', 1),
('w2162', 'zhongkao', 'politics', '/ˈpɒlətɪks/', '/ˈpɑːlətɪks/', '["n"]', '政治；政治学；政见', '政治、政见', 'polit-（城市、公民）+ -ics（学科后缀）', '["political 政治的","politician 政治家"]', '[{"en":"She is interested in international politics.","cn":"她对国际政治感兴趣。"}]', 1),
('w2163', 'business', 'religion', '/rɪˈlɪdʒən/', '/rɪˈlɪdʒən/', '["n"]', '宗教；宗教信仰；教派', '宗教', 'relig-（约束、崇拜）+ -ion（名词后缀）', '["religious 宗教的","religiously 虔诚地"]', '[{"en":"Freedom of religion is a basic right.","cn":"宗教自由是一项基本权利。"}]', 1),
('w2164', 'cet4', 'festival', '/ˈfestɪvl/', '/ˈfestɪvl/', '["n","adj"]', '节日；节庆；喜庆', '节日、节庆', 'fest-（庆祝）+ -ival（名词后缀）', '["festive 节日的","festivity 欢庆"]', '[{"en":"The Spring Festival is the most important holiday in China.","cn":"春节是中国最重要的节日。"}]', 1),
('w2165', 'cet6', 'art', '/ɑːt/', '/ɑːrt/', '["n"]', '艺术；美术；技艺', '艺术、美术', 'art-（技能、艺术）', '["artistic 艺术的","artist 艺术家"]', '[{"en":"She appreciates modern art.","cn":"她欣赏现代艺术。"}]', 1),
('w2166', 'daily', 'music', '/ˈmjuːzɪk/', '/ˈmjuːzɪk/', '["n"]', '音乐；乐曲；美妙的声音', '音乐', 'mus-（缪斯）+ -ic（名词后缀）', '["musical 音乐的","musician 音乐家"]', '[{"en":"Music can soothe the soul.","cn":"音乐能抚慰灵魂。"}]', 1),
('w2167', 'gaokao', 'literature', '/ˈlɪtrətʃə(r)/', '/ˈlɪtərətʃər/', '["n"]', '文学；文献；著作', '文学、文献', 'liter-（字母、文字）+ -ature（名词后缀）', '["literary 文学的","literate 有文化的"]', '[{"en":"He studied English literature at university.","cn":"他在大学学习英国文学。"}]', 1);

INSERT INTO wzh_wb_word
  (id, book_id, word, phonetic_uk, phonetic_us, pos, meaning, meaning_short, root, derivatives, examples, difficulty)
VALUES
('w2168', 'gre', 'climate', '/ˈklaɪmət/', '/ˈklaɪmət/', '["n"]', '气候；风气；潮流', '气候、风气', 'clim-（倾斜、地区）+ -ate（名词后缀）', '["climatic 气候的","climatology 气候学"]', '[{"en":"Climate change is a global challenge.","cn":"气候变化是一项全球性挑战。"}]', 1),
('w2169', 'ielts', 'pollution', '/pəˈluːʃn/', '/pəˈluːʃn/', '["n"]', '污染；污染物；玷污', '污染', 'pollut-（弄脏）+ -ion（名词后缀）', '["pollute 污染","pollutant 污染物"]', '[{"en":"Air pollution harms our health.","cn":"空气污染危害我们的健康。"}]', 1),
('w2170', 'kaoyan', 'protect', '/prəˈtekt/', '/prəˈtekt/', '["v"]', '保护；防护；维护', '保护', 'pro-（在前）+ tect-（遮盖）', '["protection 保护","protective 保护的"]', '[{"en":"We must protect endangered species.","cn":"我们必须保护濒危物种。"}]', 1),
('w2171', 'tem4', 'resource', '/rɪˈsɔːs/', '/ˈriːsɔːrs/', '["n"]', '资源；财力；办法', '资源、办法', 're-（再）+ source（来源）', '["resourceful 足智多谋的","resource-based 基于资源的"]', '[{"en":"Water is a precious natural resource.","cn":"水是宝贵的自然资源。"}]', 1),
('w2172', 'toefl', 'energy', '/ˈenədʒi/', '/ˈenərdʒi/', '["n"]', '能量；能源；活力', '能量、活力', 'en-（在内）+ erg-（工作）+ -y（名词后缀）', '["energetic 精力充沛的","energy-efficient 节能的"]', '[{"en":"Solar energy is clean and renewable.","cn":"太阳能是清洁且可再生的。"}]', 1),
('w2173', 'zhongkao', 'sustain', '/səˈsteɪn/', '/səˈsteɪn/', '["v"]', '维持；支撑；供养', '维持、支撑', 'sus-（在下）+ tain-（保持）', '["sustainable 可持续的","sustainability 可持续性"]', '[{"en":"We need to sustain the environment for future generations.","cn":"我们需要为子孙后代维持环境。"}]', 1),
('w2174', 'business', 'global', '/ˈɡləʊbl/', '/ˈɡloʊbl/', '["adj"]', '全球的；全局的；总体的', '全球的', 'glob-（球）+ -al（形容词后缀）', '["globalize 使全球化","globalization 全球化"]', '[{"en":"Global warming is a serious issue.","cn":"全球变暖是一个严重问题。"}]', 1),
('w2175', 'cet4', 'local', '/ˈləʊkl/', '/ˈloʊkl/', '["adj","n"]', '当地的；本地的；局部', '当地的、局部', 'loc-（地方）+ -al（形容词后缀）', '["location 位置","localize 使本地化"]', '[{"en":"Support local businesses whenever possible.","cn":"尽可能支持本地企业。"}]', 1),
('w2176', 'cet6', 'urban', '/ˈɜːbən/', '/ˈɜːrbən/', '["adj"]', '城市的；都市的', '城市的', 'urb-（城市）+ -an（形容词后缀）', '["urbanize 城市化","urbanism 都市化"]', '[{"en":"Urban life can be fast-paced.","cn":"都市生活可能节奏快。"}]', 1),
('w2177', 'daily', 'rural', '/ˈrʊərəl/', '/ˈrʊrəl/', '["adj"]', '乡村的；农村的；田园的', '乡村的', 'rur-（乡村）+ -al（形容词后缀）', '["rurality 乡村性","ruralize 农村化"]', '[{"en":"They moved from the city to a rural area.","cn":"他们从城市搬到了农村地区。"}]', 1),
('w2178', 'gaokao', 'population', '/ˌpɒpjuˈleɪʃn/', '/ˌpɑːpjuˈleɪʃn/', '["n"]', '人口；种群；全体居民', '人口', 'popul-（人民）+ -ation（名词后缀）', '["populate 居住于","popular 受欢迎的"]', '[{"en":"The population of the city is growing fast.","cn":"这个城市的人口增长很快。"}]', 1),
('w2179', 'gre', 'diversity', '/daɪˈvɜːsəti/', '/daɪˈvɜːrsəti/', '["n"]', '多样性；差异；不同', '多样性', 'di-（分开）+ vers-（转）+ -ity（名词后缀）', '["diverse 多样的","diversify 使多样化"]', '[{"en":"Cultural diversity enriches our society.","cn":"文化多样性丰富了我们的社会。"}]', 1),
('w2180', 'ielts', 'equality', '/iˈkwɒləti/', '/iˈkwɑːləti/', '["n"]', '平等；相等；均等', '平等', 'equ-（相等）+ -ality（名词后缀）', '["equal 平等的","egalitarian 平等主义"]', '[{"en":"Equality of opportunity is important.","cn":"机会平等很重要。"}]', 1),
('w2181', 'kaoyan', 'justice', '/ˈdʒʌstɪs/', '/ˈdʒʌstɪs/', '["n"]', '正义；公正；司法', '正义、公正', 'just-（正义）+ -ice（名词后缀）', '["just 公正的","justify 证明正当"]', '[{"en":"The court seeks to deliver justice.","cn":"法院力求伸张正义。"}]', 1),
('w2182', 'tem4', 'freedom', '/ˈfriːdəm/', '/ˈfriːdəm/', '["n"]', '自由；自主；免除', '自由', 'free（自由）+ -dom（名词后缀）', '["free 自由的","freely 自由地"]', '[{"en":"Freedom of speech is a fundamental right.","cn":"言论自由是一项基本权利。"}]', 1),
('w2183', 'toefl', 'peace', '/piːs/', '/piːs/', '["n"]', '和平；安宁；平静', '和平、安宁', 'pac-（和平）+ -e（词尾）', '["peaceful 和平的","peaceably 和平地"]', '[{"en":"We all long for peace in the world.","cn":"我们都渴望世界和平。"}]', 1),
('w2184', 'zhongkao', 'conflict', '/ˈkɒnflɪkt/', '/ˈkɑːnflɪkt/', '["n","v"]', '冲突；矛盾；斗争', '冲突、矛盾', 'con-（一起）+ flict-（打击）', '["conflicting 矛盾的","conflictual 冲突的"]', '[{"en":"The conflict between the two nations lasted decades.","cn":"两国之间的冲突持续了数十年。"}]', 1),
('w2185', 'business', 'cooperation', '/kəʊˌɒpəˈreɪʃn/', '/koʊˌɑːpəˈreɪʃn/', '["n"]', '合作；协作；配合', '合作、协作', 'co-（共同）+ oper-（工作）+ -ation（名词后缀）', '["cooperate 合作","cooperative 合作的"]', '[{"en":"International cooperation is vital for climate action.","cn":"国际合作对气候行动至关重要。"}]', 1),
('w2186', 'cet4', 'social', '/ˈsəʊʃl/', '/ˈsoʊʃl/', '["adj"]', '社会的；社交的；群居的', '社会的、社交', 'soci-（同伴）+ -al（形容词后缀）', '["socialize 社交","society 社会"]', '[{"en":"Social media connects people worldwide.","cn":"社交媒体连接世界各地的人。"}]', 1),
('w2187', 'cet6', 'cultural', '/ˈkʌltʃərəl/', '/ˈkʌltʃərəl/', '["adj"]', '文化的；教养的', '文化的', 'cult-（培养）+ -ural（形容词后缀）', '["culturally 文化上","culture 文化"]', '[{"en":"Cultural exchange promotes understanding.","cn":"文化交流促进理解。"}]', 1);

INSERT INTO wzh_wb_word
  (id, book_id, word, phonetic_uk, phonetic_us, pos, meaning, meaning_short, root, derivatives, examples, difficulty)
VALUES
('w2188', 'daily', 'natural', '/ˈnætʃrəl/', '/ˈnætʃərəl/', '["adj"]', '自然的；天然的；天生的', '自然的、天然', 'nat-（出生）+ -ural（形容词后缀）', '["naturally 自然地","naturalize 使入籍"]', '[{"en":"This is a natural phenomenon.","cn":"这是一种自然现象。"}]', 1),
('w2189', 'gaokao', 'environmental', '/ɪnˌvaɪrənˈmentl/', '/ɪnˌvaɪrənˈmentl/', '["adj"]', '环境的；有关环境的', '环境的', 'environ（环绕）+ -mental（形容词后缀）', '["environmentally 环境上","environment 环境"]', '[{"en":"We face serious environmental problems.","cn":"我们面临严重的环境问题。"}]', 1),
('w2190', 'gre', 'sustainable', '/səˈsteɪnəbl/', '/səˈsteɪnəbl/', '["adj"]', '可持续的；合理利用的', '可持续的', 'sustain（维持）+ -able（可……的）', '["sustainability 可持续性","sustainably 可持续地"]', '[{"en":"Sustainable development is a global goal.","cn":"可持续发展是一项全球目标。"}]', 1),
('w2191', 'ielts', 'renewable', '/rɪˈnjuːəbl/', '/rɪˈnuːəbl/', '["adj"]', '可再生的；可更新的', '可再生的', 're-（重新）+ new（新的）+ -able（可）', '["renew 更新","renewably 可再生地"]', '[{"en":"Renewable energy includes solar and wind power.","cn":"可再生能源包括太阳能和风能。"}]', 1),
('w2192', 'kaoyan', 'waste', '/weɪst/', '/weɪst/', '["n","v","adj"]', '浪费；废物；废弃的', '浪费、废物', 'wast-（浪费）', '["wasteful 浪费的","wastage 浪费量"]', '[{"en":"We should reduce household waste.","cn":"我们应该减少家庭垃圾。"}]', 1),
('w2193', 'tem4', 'recycle', '/ˌriːˈsaɪkl/', '/ˌriːˈsaɪkl/', '["v"]', '回收利用；再循环', '回收利用', 're-（再次）+ cycle（循环）', '["recycling 回收利用","recyclable 可回收的"]', '[{"en":"Please recycle your plastic bottles.","cn":"请回收利用你的塑料瓶。"}]', 1),
('w2194', 'toefl', 'conservation', '/ˌkɒnsəˈveɪʃn/', '/ˌkɑːnsərˈveɪʃn/', '["n"]', '保护；保存；节约', '保护、节约', 'con-（完全）+ serv-（保持）+ -ation（名词后缀）', '["conserve 保护","conservationist 环保主义者"]', '[{"en":"Wildlife conservation is crucial.","cn":"野生动物保护至关重要。"}]', 1),
('w2195', 'zhongkao', 'wildlife', '/ˈwaɪldlaɪf/', '/ˈwaɪldlaɪf/', '["n"]', '野生动物；野生动植物', '野生动物', 'wild（野生的）+ life（生命）', '["wild 野生的","lifespan 寿命"]', '[{"en":"The national park protects wildlife.","cn":"国家公园保护野生动物。"}]', 1),
('w2196', 'business', 'forest', '/ˈfɒrɪst/', '/ˈfɔːrɪst/', '["n"]', '森林；林区', '森林', 'forest-（森林）', '["forestry 林业","forester 林务员"]', '[{"en":"The Amazon forest is vital for the planet.","cn":"亚马逊森林对地球至关重要。"}]', 1),
('w2197', 'cet4', 'ocean', '/ˈəʊʃn/', '/ˈoʊʃn/', '["n"]', '海洋；大海；大量', '海洋', 'ocean-（海洋）', '["oceanic 海洋的","oceanography 海洋学"]', '[{"en":"The ocean covers most of Earth''s surface.","cn":"海洋覆盖了地球大部分表面。"}]', 1),
('w2198', 'cet6', 'mountain', '/ˈmaʊntən/', '/ˈmaʊntən/', '["n"]', '山；山脉；大量', '山、山脉', 'mount-（上升）+ -ain（名词后缀）', '["mountainous 多山的","mountaineer 登山者"]', '[{"en":"The mountain is covered with snow.","cn":"这座山被雪覆盖。"}]', 1),
('w2199', 'daily', 'river', '/ˈrɪvə(r)/', '/ˈrɪvər/', '["n"]', '河流；江；水道', '河流', 'riv-（河岸）+ -er（名词后缀）', '["riverine 河边的","riverside 河畔"]', '[{"en":"The river flows through the city.","cn":"这条河流经城市。"}]', 1),
('w2200', 'gaokao', 'biodiversity', '/ˌbaɪəʊdaɪˈvɜːsəti/', '/ˌbaɪoʊdaɪˈvɜːrsəti/', '["n"]', '生物多样性', '生物多样性', 'bio-（生命）+ diversity（多样性）', '["biodiverse 生物多样化的","biodiversity-rich 生物多样性丰富的"]', '[{"en":"Biodiversity is essential for ecosystem health.","cn":"生物多样性对生态系统健康至关重要。"}]', 1),
('w2201', 'gre', 'ecosystem', '/ˈiːkəʊsɪstəm/', '/ˈiːkoʊsɪstəm/', '["n"]', '生态系统', '生态系统', 'eco-（生态）+ system（系统）', '["ecological 生态的","ecologically 生态上"]', '[{"en":"Coral reefs are a fragile ecosystem.","cn":"珊瑚礁是一个脆弱的生态系统。"}]', 1),
('w2202', 'ielts', 'carbon', '/ˈkɑːbən/', '/ˈkɑːrbən/', '["n"]', '碳；炭；复写纸', '碳', 'carbon-（碳）', '["carbonate 碳酸盐","carboniferous 含碳的"]', '[{"en":"We need to cut carbon emissions.","cn":"我们需要减少碳排放。"}]', 1),
('w2203', 'kaoyan', 'emission', '/ɪˈmɪʃn/', '/ɪˈmɪʃn/', '["n"]', '排放；排放物；发射', '排放、排放物', 'e-（出）+ miss-（发送）+ -ion（名词后缀）', '["emit 排放","emissive 发射的"]', '[{"en":"Carbon emissions contribute to global warming.","cn":"碳排放导致全球变暖。"}]', 1),
('w2204', 'tem4', 'greenhouse', '/ˈɡriːnhaʊs/', '/ˈɡriːnhaʊs/', '["n"]', '温室；暖房', '温室', 'green（绿色）+ house（房子）', '["greenhouse effect 温室效应","greenhousing 温室栽培"]', '[{"en":"The greenhouse effect is caused by gases.","cn":"温室效应由气体引起。"}]', 1),
('w2205', 'toefl', 'fossil', '/ˈfɒsl/', '/ˈfɑːsl/', '["n","adj"]', '化石；僵化的；化石的', '化石', 'foss-（挖掘）+ -il（名词后缀）', '["fossilize 使成化石","fossil-fuel 化石燃料"]', '[{"en":"Burning fossil fuels releases carbon dioxide.","cn":"燃烧化石燃料释放二氧化碳。"}]', 1),
('w2206', 'zhongkao', 'species', '/ˈspiːʃiːz/', '/ˈspiːʃiːz/', '["n"]', '物种；种类', '物种', 'speci-（种类）+ -es（复数后缀）', '["speciate 物种形成","speciation 物种形成"]', '[{"en":"Many species are threatened by habitat loss.","cn":"许多物种受到栖息地丧失的威胁。"}]', 1),
('w2207', 'business', 'habitat', '/ˈhæbɪtæt/', '/ˈhæbɪtæt/', '["n"]', '栖息地；住处', '栖息地', 'habit-（居住）+ -at（名词后缀）', '["habitation 居住","habitant 居民"]', '[{"en":"Protecting the habitat is essential for survival.","cn":"保护栖息地对生存至关重要。"}]', 1);

INSERT INTO wzh_wb_word
  (id, book_id, word, phonetic_uk, phonetic_us, pos, meaning, meaning_short, root, derivatives, examples, difficulty)
VALUES
('w2208', 'cet4', 'bus', '/bʌs/', '/bʌs/', '["n"]', '公交车；公共汽车', '公交车', '源自拉丁语 omnibus，‘为所有人’。', '["bus stop 公交站","busing 用公交车运送"]', '[{"en":"I take the bus to work every day.","cn":"我每天坐公交车上班。"}]', 1),
('w2209', 'cet6', 'car', '/kɑː/', '/kɑːr/', '["n"]', '汽车；小轿车', '汽车', '源自拉丁语 carrum，意为‘四轮车’。', '["car park 停车场","carwash 洗车"]', '[{"en":"She bought a new car last week.","cn":"她上周买了辆新车。"}]', 1),
('w2210', 'daily', 'train', '/treɪn/', '/treɪn/', '["n","v"]', '火车；训练', '火车；训练', '源自拉丁语 trahere，‘拉、拖’；引申为‘一系列’。', '["training 训练","trainer 教练"]', '[{"en":"The train to London leaves at six.","cn":"去伦敦的火车六点出发。"}]', 1),
('w2211', 'gaokao', 'airplane', '/ˈeəpleɪn/', '/ˈerpleɪn/', '["n"]', '飞机', '飞机', 'air-（空气）+plane（平面，机翼），指飞行器。', '["airport 机场","airline 航空公司"]', '[{"en":"The airplane landed safely.","cn":"飞机安全着陆了。"}]', 1),
('w2212', 'gre', 'taxi', '/ˈtæksi/', '/ˈtæksi/', '["n"]', '出租车；计程车', '出租车', '源于 taximeter（计程表）的简写。', '["taxicab 出租汽车","taximeter 计程器"]', '[{"en":"Let''s take a taxi to the hotel.","cn":"我们打车去酒店吧。"}]', 1),
('w2213', 'ielts', 'subway', '/ˈsʌbweɪ/', '/ˈsʌbweɪ/', '["n"]', '地铁；地下通道', '地铁', 'sub-（下）+way（路），地下之路。', '["subway station 地铁站","subway line 地铁线路"]', '[{"en":"The subway is crowded during rush hour.","cn":"高峰时段地铁很拥挤。"}]', 1),
('w2214', 'kaoyan', 'bicycle', '/ˈbaɪsɪkl/', '/ˈbaɪsɪkl/', '["n"]', '自行车；脚踏车', '自行车', 'bi-（二）+cycle（轮子），两个轮子的车。', '["cyclist 骑自行车的人","bike path 自行车道"]', '[{"en":"He rides his bicycle to school.","cn":"他骑自行车上学。"}]', 1),
('w2215', 'tem4', 'hospital', '/ˈhɒspɪtl/', '/ˈhɑːspɪtl/', '["n"]', '医院', '医院', '源自拉丁语 hospes‘客人’；原指接待旅人的场所。', '["hospitalize 送医","hospitality 好客"]', '[{"en":"She works at the city hospital.","cn":"她在市医院工作。"}]', 1),
('w2216', 'toefl', 'doctor', '/ˈdɒktə/', '/ˈdɑːktər/', '["n","v"]', '医生；博士；医治', '医生', '源自拉丁语 docere‘教学’，指‘有学问的人’。', '["doctorate 博士学位","doctoring 行医"]', '[{"en":"You should see a doctor.","cn":"你应该去看医生。"}]', 1),
('w2217', 'zhongkao', 'nurse', '/nɜːs/', '/nɜːrs/', '["n","v"]', '护士；看护', '护士', '源自拉丁语 nutricius‘喂养’，原指照料婴儿的人。', '["nursing 护理","nursery 托儿所"]', '[{"en":"The nurse checked my temperature.","cn":"护士量了我的体温。"}]', 1),
('w2218', 'business', 'medicine', '/ˈmedɪsɪn/', '/ˈmedɪsɪn/', '["n"]', '药；医学', '药；医学', '源自拉丁语 medicina，‘治疗的艺术’。', '["medical 医学的","medicinal 药用的"]', '[{"en":"Take this medicine three times a day.","cn":"这个药一天吃三次。"}]', 1),
('w2219', 'cet4', 'patient', '/ˈpeɪʃnt/', '/ˈpeɪʃnt/', '["n","adj"]', '病人；耐心的', '病人；耐心', '源自拉丁语 pati‘忍受’，指‘忍受病痛的人’。', '["patience 耐心","impatient 不耐烦的"]', '[{"en":"The patient is recovering well.","cn":"病人恢复得很好。"}]', 1),
('w2220', 'cet6', 'surgery', '/ˈsɜːdʒəri/', '/ˈsɜːrdʒəri/', '["n"]', '外科手术；诊所', '手术', '源自希腊语 cheirourgia‘手工作’。', '["surgeon 外科医生","surgical 外科的"]', '[{"en":"He underwent surgery on his knee.","cn":"他接受了膝盖手术。"}]', 2),
('w2221', 'daily', 'symptom', '/ˈsɪmptəm/', '/ˈsɪmptəm/', '["n"]', '症状；征兆', '症状', '源自希腊语 symptoma‘偶然发生的事’。', '["symptomatic 有症状的","asymptomatic 无症状的"]', '[{"en":"Fever is a common symptom of the flu.","cn":"发烧是流感的常见症状。"}]', 2),
('w2222', 'gaokao', 'exercises', '/ˈeksəsaɪzɪz/', '/ˈeksərsaɪzɪz/', '["n","v"]', '运动；练习（exercise的复数/第三人称）', '运动；练习', '源自拉丁语 exercitium‘操练’。', '["exercise 锻炼","exercising 锻炼（动名词）"]', '[{"en":"Daily exercises keep you healthy.","cn":"日常锻炼让你健康。"}]', 1),
('w2223', 'gre', 'sport', '/spɔːt/', '/spɔːrt/', '["n","v"]', '体育运动；炫耀', '体育运动', '源自拉丁语 disportare‘消遣’，去掉dis-。', '["sportsman 运动员","sporting 有体育精神的"]', '[{"en":"Football is a popular sport.","cn":"足球是一项受欢迎的运动。"}]', 1),
('w2224', 'ielts', 'gym', '/dʒɪm/', '/dʒɪm/', '["n"]', '健身房；体育馆', '健身房', '源自 gymnasium 的缩写，希腊语‘锻炼的地方’。', '["gymnastics 体操","gymnasium 体育馆"]', '[{"en":"I go to the gym every morning.","cn":"我每天早上去健身房。"}]', 1),
('w2225', 'kaoyan', 'swimming', '/ˈswɪmɪŋ/', '/ˈswɪmɪŋ/', '["n","v"]', '游泳；游泳运动', '游泳', 'swim 的动名词形式。', '["swimmer 游泳者","swimsuit 泳衣"]', '[{"en":"Swimming is good for your back.","cn":"游泳对背部有好处。"}]', 1),
('w2226', 'tem4', 'running', '/ˈrʌnɪŋ/', '/ˈrʌnɪŋ/', '["n","v"]', '跑步；奔跑', '跑步', 'run 的动名词形式。', '["runner 跑步者","runway 跑道"]', '[{"en":"Running in the park is relaxing.","cn":"在公园跑步很放松。"}]', 1),
('w2227', 'toefl', 'travel', '/ˈtrævl/', '/ˈtrævl/', '["v","n"]', '旅行；行进', '旅行', '源自法语 travailler‘劳动’，旧时旅行辛苦。', '["traveler 旅行者","traveling 旅行（现在分词）"]', '[{"en":"They plan to travel around the world.","cn":"他们计划环游世界。"}]', 1);

INSERT INTO wzh_wb_word
  (id, book_id, word, phonetic_uk, phonetic_us, pos, meaning, meaning_short, root, derivatives, examples, difficulty)
VALUES
('w2228', 'zhongkao', 'trip', '/trɪp/', '/trɪp/', '["n","v"]', '旅行；绊倒', '旅行；绊倒', '源自古荷兰语 trippen‘踏、跳’。', '["tripper 远足者","tripping 绊倒的"]', '[{"en":"We had a wonderful trip to France.","cn":"我们去法国旅行很愉快。"}]', 1),
('w2229', 'business', 'tour', '/tʊə/', '/tʊr/', '["n","v"]', '旅游；观光', '旅游', '源自希腊语 tornos‘车床’，后指绕行。', '["tourist 游客","tourism 旅游业"]', '[{"en":"We took a guided tour of the city.","cn":"我们参加了城市导览游。"}]', 1),
('w2230', 'cet4', 'ticket', '/ˈtɪkɪt/', '/ˈtɪkɪt/', '["n","v"]', '票；罚单', '票；罚单', '源自法语 étiquette‘标签’，变体。', '["ticket office 售票处","ticketing 售票"]', '[{"en":"I bought a ticket for the concert.","cn":"我买了一张音乐会门票。"}]', 1),
('w2231', 'cet6', 'passport', '/ˈpɑːspɔːt/', '/ˈpæspɔːrt/', '["n"]', '护照', '护照', 'pass（通过）+port（港口），通过港口的证件。', '["passport control 护照检查","passport holder 护照持有者"]', '[{"en":"You need a passport to travel abroad.","cn":"出国旅行需要护照。"}]', 1),
('w2232', 'daily', 'luggage', '/ˈlʌɡɪdʒ/', '/ˈlʌɡɪdʒ/', '["n"]', '行李', '行李', '源自 lug（拖拽）+age，拖着的物品。', '["luggage rack 行李架","luggage cart 行李车"]', '[{"en":"Where is my luggage?","cn":"我的行李在哪里？"}]', 1),
('w2233', 'gaokao', 'hotel', '/həʊˈtel/', '/hoʊˈtel/', '["n"]', '旅馆；酒店', '酒店', '源自古法语 hostel‘招待所’的变体。', '["hotelier 旅馆老板","hotel chain 连锁酒店"]', '[{"en":"We stayed at a five-star hotel.","cn":"我们住在一家五星级酒店。"}]', 1),
('w2234', 'gre', 'beach', '/biːtʃ/', '/biːtʃ/', '["n","v"]', '海滩；沙滩', '海滩', '源自古英语 bece，可能源自凯尔特语。', '["beach ball 沙滩球","beachfront 海滨地区"]', '[{"en":"We spent the day at the beach.","cn":"我们在海滩度过了一天。"}]', 1),
('w2235', 'ielts', 'traffic', '/ˈtræfɪk/', '/ˈtræfɪk/', '["n"]', '交通；流动的车辆', '交通', '源自法语 trafique‘贸易’，后指道路使用。', '["traffic jam 交通堵塞","traffic light 红绿灯"]', '[{"en":"There is heavy traffic on the highway.","cn":"高速公路上交通拥堵。"}]', 1),
('w2236', 'kaoyan', 'ambulance', '/ˈæmbjələns/', '/ˈæmbjələns/', '["n"]', '救护车', '救护车', '源自拉丁语 ambulare‘行走’，原指野战医院。', '["ambulance driver 救护车司机","ambulance service 救护服务"]', '[{"en":"The ambulance arrived quickly.","cn":"救护车很快到达。"}]', 2),
('w2237', 'tem4', 'injury', '/ˈɪndʒəri/', '/ˈɪndʒəri/', '["n"]', '伤害；损伤', '伤害', '源自拉丁语 injuria‘不公正’，后指身体伤害。', '["injured 受伤的","injure 伤害"]', '[{"en":"He suffered a serious injury.","cn":"他受了重伤。"}]', 2),
('w2238', 'toefl', 'vaccine', '/ˈvæksiːn/', '/vækˈsiːn/', '["n"]', '疫苗', '疫苗', '源自拉丁语 vacca‘奶牛’，最初用牛痘疫苗。', '["vaccination 接种疫苗","vaccinate 给…接种疫苗"]', '[{"en":"The new vaccine is effective.","cn":"新疫苗很有效。"}]', 2),
('w2239', 'zhongkao', 'cough', '/kɒf/', '/kɔːf/', '["n","v"]', '咳嗽', '咳嗽', '拟声词，模仿咳嗽声音。', '["coughing 咳嗽声","cough syrup 止咳糖浆"]', '[{"en":"She has a bad cough.","cn":"她咳嗽得厉害。"}]', 1),
('w2240', 'business', 'fever', '/ˈfiːvə/', '/ˈfiːvər/', '["n"]', '发烧；发热', '发烧', '源自拉丁语 febris‘热’。', '["feverish 发烧的","fever pitch 高度兴奋"]', '[{"en":"He has a high fever.","cn":"他发高烧。"}]', 1),
('w2241', 'cet4', 'headache', '/ˈhedeɪk/', '/ˈhedeɪk/', '["n"]', '头痛', '头痛', 'head（头）+ache（痛）的组合。', '["headachy 头痛的","headache pill 头痛药"]', '[{"en":"I have a terrible headache.","cn":"我头痛得厉害。"}]', 1),
('w2242', 'cet6', 'stomach', '/ˈstʌmək/', '/ˈstʌmək/', '["n"]', '胃；腹部', '胃', '源自希腊语 stomakhos‘食道’，后指胃。', '["stomachache 胃痛","stomach ulcer 胃溃疡"]', '[{"en":"My stomach hurts.","cn":"我胃痛。"}]', 1),
('w2243', 'daily', 'dentist', '/ˈdentɪst/', '/ˈdentɪst/', '["n"]', '牙医', '牙医', '源自拉丁语 dens‘牙齿’+ist（人）。', '["dentistry 牙科","dental 牙齿的"]', '[{"en":"I need to see a dentist.","cn":"我需要看牙医。"}]', 1),
('w2244', 'gaokao', 'camera', '/ˈkæmərə/', '/ˈkæmərə/', '["n"]', '照相机；摄像机', '相机', '源自拉丁语 camera obscura‘暗室’，转义为相机。', '["cameraman 摄影师","camera work 摄影技巧"]', '[{"en":"She took a photo with her camera.","cn":"她用相机拍了张照片。"}]', 1),
('w2245', 'gre', 'map', '/mæp/', '/mæp/', '["n","v"]', '地图；绘制地图', '地图', '源自拉丁语 mappa‘布、餐巾’，后指地图。', '["mapping 绘制地图","map reader 地图阅读器"]', '[{"en":"Let''s look at the map.","cn":"我们看看地图。"}]', 1),
('w2246', 'ielts', 'guidance', '/ˈɡaɪdns/', '/ˈɡaɪdns/', '["n"]', '指导；引导', '指导', 'guide（指导）+ance，名词后缀。', '["guide 向导","guideline 指导方针"]', '[{"en":"You need some guidance for this task.","cn":"你完成这个任务需要一些指导。"}]', 2),
('w2247', 'kaoyan', 'journey', '/ˈdʒɜːni/', '/ˈdʒɜːrni/', '["n","v"]', '旅行；旅程', '旅程', '源自古法语 journee‘一天的路程’，从 jour（天）来。', '["journeyer 旅行者","journeying 旅行（现在分词）"]', '[{"en":"The journey took six hours.","cn":"旅程花了六个小时。"}]', 1);

INSERT INTO wzh_wb_word
  (id, book_id, word, phonetic_uk, phonetic_us, pos, meaning, meaning_short, root, derivatives, examples, difficulty)
VALUES
('w2248', 'tem4', 'vehicle', '/ˈviːɪkl/', '/ˈviːhɪkl/', '["n"]', '车辆；交通工具', '车辆', '源自拉丁语 vehiculum‘运载工具’。', '["vehicular 车辆的","electric vehicle 电动车"]', '[{"en":"This road is for vehicles only.","cn":"这条路只供车辆通行。"}]', 2),
('w2249', 'toefl', 'fuel', '/ˈfjuːəl/', '/ˈfjuːəl/', '["n","v"]', '燃料；加油', '燃料', '源自古法语 feuaille‘柴火’，与法语 feu（火）相关。', '["fuel tank 燃料箱","refuel 补充燃料"]', '[{"en":"The car needs more fuel.","cn":"这辆车需要更多燃料。"}]', 2),
('w2250', 'zhongkao', 'helmet', '/ˈhelmɪt/', '/ˈhelmɪt/', '["n"]', '头盔', '头盔', '源自古法语 heaume，源自日耳曼语‘保护’。', '["helmeted 戴头盔的","safety helmet 安全帽"]', '[{"en":"Wear a helmet when riding a bike.","cn":"骑自行车时戴头盔。"}]', 1),
('w2251', 'business', 'referee', '/ˌrefəˈriː/', '/ˌrefəˈriː/', '["n","v"]', '裁判；仲裁人', '裁判', 'refer（参考）+ee，被指定为参考的人。', '["refereeing 裁判工作","referee''s whistle 裁判哨"]', '[{"en":"The referee blew the whistle.","cn":"裁判吹响了哨子。"}]', 2),
('w2252', 'cet4', 'coach', '/kəʊtʃ/', '/koʊtʃ/', '["n","v"]', '教练；长途客车；指导', '教练；客车', '源自匈牙利语 kocsi‘马车’，后指运输和训练。', '["coaching 辅导","head coach 主教练"]', '[{"en":"Our coach trained us hard.","cn":"我们的教练训练我们很严格。"}]', 1),
('w2253', 'cet6', 'competition', '/ˌkɒmpəˈtɪʃn/', '/ˌkɑːmpəˈtɪʃn/', '["n"]', '竞赛；竞争', '竞赛', '拉丁语 competere‘共同追求’+tion。', '["compete 竞争","competitive 竞争的"]', '[{"en":"She won the swimming competition.","cn":"她赢得了游泳比赛。"}]', 2),
('w2254', 'daily', 'score', '/skɔː/', '/skɔːr/', '["n","v"]', '比分；得分；乐谱', '得分', '源自古挪威语 skor‘刻痕’，记录比赛。', '["scorer 得分者","scoreboard 记分牌"]', '[{"en":"What''s the score?","cn":"比分是多少？"}]', 1),
('w2255', 'gaokao', 'win', '/wɪn/', '/wɪn/', '["v","n"]', '赢；胜利', '赢', '源自古英语 winnan‘奋斗、征服’。', '["winner 获胜者","winning 获胜的"]', '[{"en":"Our team won the game.","cn":"我们队赢了比赛。"}]', 1),
('w2256', 'gre', 'lose', '/luːz/', '/luːz/', '["v"]', '失去；输掉', '输；失去', '源自古英语 losian‘丢失’。', '["loser 失败者","loss 损失"]', '[{"en":"Don''t lose hope.","cn":"不要失去希望。"}]', 1),
('w2257', 'ielts', 'health', '/helθ/', '/helθ/', '["n"]', '健康；卫生', '健康', '源自古英语 hælth，与 whole（完整）相关。', '["healthy 健康的","healthcare 医疗保健"]', '[{"en":"Health is more important than money.","cn":"健康比金钱重要。"}]', 1),
('w2258', 'kaoyan', 'accident', '/ˈæksɪdənt/', '/ˈæksɪdənt/', '["n"]', '事故；意外', '事故', '源自拉丁语 accidere‘发生’+ent。', '["accidental 意外的","accidentally 意外地"]', '[{"en":"There was a car accident on the road.","cn":"路上发生了一起车祸。"}]', 1),
('w2259', 'tem4', 'emergency', '/ɪˈmɜːdʒənsi/', '/ɪˈmɜːrdʒənsi/', '["n"]', '紧急情况；突发事件', '紧急情况', '源自拉丁语 emergere‘浮出’+ency。', '["emergent 紧急的","emergency room 急诊室"]', '[{"en":"Call the police in an emergency.","cn":"紧急情况下报警。"}]', 2),
('w2260', 'toefl', 'volunteer', '/ˌvɒlənˈtɪə/', '/ˌvɑːlənˈtɪr/', '["n","v"]', '志愿者；自愿做', '志愿者', '源自拉丁语 voluntas‘意志’，自愿者。', '["voluntary 自愿的","volunteering 志愿服务"]', '[{"en":"He volunteered to help the sick.","cn":"他自愿帮助病人。"}]', 2),
('w2261', 'zhongkao', 'paddling', '/ˈpædlɪŋ/', '/ˈpædlɪŋ/', '["n","v"]', '划桨；涉水', '划桨', 'paddle（桨）的动名词形式。', '["paddle 桨","canoe paddle 独木舟桨"]', '[{"en":"Paddling in the lake is fun.","cn":"在湖上划桨很有趣。"}]', 2),
('w2262', 'business', 'camping', '/ˈkæmpɪŋ/', '/ˈkæmpɪŋ/', '["n"]', '露营；野营', '露营', 'camp（营地）的动名词形式。', '["camper 露营者","campsite 露营地"]', '[{"en":"We went camping in the mountains.","cn":"我们去山里露营了。"}]', 1),
('w2263', 'cet4', 'hiking', '/ˈhaɪkɪŋ/', '/ˈhaɪkɪŋ/', '["n","v"]', '远足；徒步旅行', '远足', 'hike（远足）的动名词形式。', '["hiker 徒步者","hike trail 徒步小径"]', '[{"en":"Hiking is a great way to stay fit.","cn":"远足是保持健康的好方式。"}]', 1),
('w2264', 'cet6', 'cycling', '/ˈsaɪklɪŋ/', '/ˈsaɪklɪŋ/', '["n","v"]', '骑自行车；骑行', '骑行', 'cycle（车辆）的动名词形式。', '["cyclist 骑手","cycle lane 自行车道"]', '[{"en":"Cycling is popular in the city.","cn":"骑行在城市很受欢迎。"}]', 1),
('w2265', 'daily', 'happy', 'ˈhæpi', 'ˈhæpi', '["adj"]', '高兴的；幸福的；幸运的', '高兴的', '来自古英语 hap（运气），-y 形容词后缀', '["happily 副词，快乐地","happiness 名词，幸福"]', '[{"en":"She felt happy after hearing the good news.","cn":"听到好消息后她感到很高兴。"}]', 1),
('w2266', 'gaokao', 'sad', 'sæd', 'sæd', '["adj"]', '悲伤的；令人难过的；糟糕的', '悲伤的', '来自古英语 sæd（满足的），后转义为悲伤', '["sadness 名词，悲伤","sadly 副词，悲伤地"]', '[{"en":"He was sad because his dog died.","cn":"他因为狗死了而悲伤。"}]', 1),
('w2267', 'gre', 'angry', 'ˈæŋɡri', 'ˈæŋɡri', '["adj"]', '生气的；愤怒的；（伤口）发炎的', '生气的', '来自 anger（愤怒）+ -y 形容词后缀', '["angrily 副词，愤怒地","anger 名词，愤怒"]', '[{"en":"Don''t be angry with me, I didn''t mean it.","cn":"别生我的气，我不是故意的。"}]', 1);

INSERT INTO wzh_wb_word
  (id, book_id, word, phonetic_uk, phonetic_us, pos, meaning, meaning_short, root, derivatives, examples, difficulty)
VALUES
('w2268', 'ielts', 'afraid', 'əˈfreɪd', 'əˈfreɪd', '["adj"]', '害怕的；担心的；恐怕', '害怕的', '来自古法语 esfreer（使害怕），前缀 a-', '["fear 名词/动词，恐惧","fearful 形容词，害怕的"]', '[{"en":"I am afraid of spiders.","cn":"我害怕蜘蛛。"}]', 1),
('w2269', 'kaoyan', 'excited', 'ɪkˈsaɪtɪd', 'ɪkˈsaɪtɪd', '["adj"]', '兴奋的；激动的；活跃的', '兴奋的', 'excite（使兴奋）+ -ed 形容词后缀', '["exciting 形容词，令人兴奋的","excitement 名词，兴奋"]', '[{"en":"The children were excited about the trip.","cn":"孩子们对这次旅行很兴奋。"}]', 1),
('w2270', 'tem4', 'calm', 'kɑːm', 'kɑːm', '["adj","v","n"]', '平静的；镇静的；使平静；平静', '平静的', '来自希腊语 kauma（热），后转义为宁静', '["calmly 副词，平静地","calmness 名词，平静"]', '[{"en":"Try to stay calm in an emergency.","cn":"紧急情况下尽量保持镇静。"}]', 1),
('w2271', 'toefl', 'nervous', 'ˈnɜːvəs', 'ˈnɜːrvəs', '["adj"]', '紧张的；神经质的；焦虑的', '紧张的', '来自拉丁语 nervus（神经），-ous 形容词后缀', '["nervously 副词，紧张地","nervousness 名词，紧张"]', '[{"en":"She felt nervous before the interview.","cn":"面试前她感到紧张。"}]', 1),
('w2272', 'zhongkao', 'proud', 'praʊd', 'praʊd', '["adj"]', '自豪的；骄傲的；自尊的', '自豪的', '来自古英语 prud（勇敢的）', '["pride 名词，骄傲","proudly 副词，自豪地"]', '[{"en":"Her parents were proud of her success.","cn":"她的父母为她的成功感到自豪。"}]', 1),
('w2273', 'business', 'shy', 'ʃaɪ', 'ʃaɪ', '["adj"]', '害羞的；胆怯的；（动物）易受惊的', '害羞的', '来自古英语 sceoh（惊恐的）', '["shyness 名词，害羞","shyly 副词，害羞地"]', '[{"en":"He is too shy to speak in public.","cn":"他太害羞了，不敢在公共场合讲话。"}]', 1),
('w2274', 'cet4', 'kind', 'kaɪnd', 'kaɪnd', '["adj","n"]', '友善的；亲切的；种类；类似的人或事', '友善的', '来自古英语 cynd（出身、种类）', '["kindness 名词，善良","kindly 副词/形容词，友善地/亲切的"]', '[{"en":"She is a kind person who helps everyone.","cn":"她是个友善的人，帮助每个人。"}]', 1),
('w2275', 'cet6', 'friendly', 'ˈfrendli', 'ˈfrendli', '["adj"]', '友好的；友善的；亲切的', '友好的', 'friend（朋友）+ -ly 形容词后缀', '["friendliness 名词，友好","unfriendly 形容词，不友好的"]', '[{"en":"The locals are very friendly to tourists.","cn":"当地人对游客很友好。"}]', 1),
('w2276', 'daily', 'polite', 'pəˈlaɪt', 'pəˈlaɪt', '["adj"]', '有礼貌的；客气的；文雅的', '有礼貌的', '来自拉丁语 politus（打磨过的）', '["politely 副词，有礼貌地","politeness 名词，礼貌"]', '[{"en":"It''s polite to say thank you.","cn":"说谢谢是礼貌的。"}]', 1),
('w2277', 'gaokao', 'honest', 'ˈɒnɪst', 'ˈɑːnɪst', '["adj"]', '诚实的；正直的；坦率的', '诚实的', '来自拉丁语 honestus（荣誉的）', '["honesty 名词，诚实","honestly 副词，诚实地"]', '[{"en":"He is honest and never lies.","cn":"他诚实，从不说谎。"}]', 1),
('w2278', 'gre', 'lazy', 'ˈleɪzi', 'ˈleɪzi', '["adj"]', '懒惰的；慵懒的；缓慢的', '懒惰的', '可能来自低地德语 lasich（懒散的）', '["laziness 名词，懒惰","lazily 副词，懒惰地"]', '[{"en":"She is too lazy to get up early.","cn":"她太懒了，起不来早。"}]', 1),
('w2279', 'ielts', 'brave', 'breɪv', 'breɪv', '["adj","v"]', '勇敢的；无畏的；勇敢面对', '勇敢的', '来自意大利语 bravo（勇敢的）', '["bravery 名词，勇敢","bravely 副词，勇敢地"]', '[{"en":"The brave firefighter saved the child.","cn":"勇敢的消防员救出了孩子。"}]', 1),
('w2280', 'kaoyan', 'careful', 'ˈkeəfl', 'ˈkerfl', '["adj"]', '小心的；仔细的；细致的', '小心的', 'care（小心）+ -ful 形容词后缀', '["carefully 副词，小心地","carefulness 名词，仔细"]', '[{"en":"Be careful when crossing the road.","cn":"过马路时要小心。"}]', 1),
('w2281', 'tem4', 'careless', 'ˈkeələs', 'ˈkerləs', '["adj"]', '粗心的；疏忽的；不关心的', '粗心的', 'care（小心）+ -less 否定后缀', '["carelessly 副词，粗心地","carelessness 名词，粗心"]', '[{"en":"His careless mistake caused a big accident.","cn":"他的粗心错误导致了大事故。"}]', 1),
('w2282', 'toefl', 'generous', 'ˈdʒenərəs', 'ˈdʒenərəs', '["adj"]', '慷慨的；大方的；丰富的', '慷慨的', '来自拉丁语 generosus（出身高贵的）', '["generosity 名词，慷慨","generously 副词，慷慨地"]', '[{"en":"He is generous with his money.","cn":"他花钱很大方。"}]', 2),
('w2283', 'zhongkao', 'selfish', 'ˈselfɪʃ', 'ˈselfɪʃ', '["adj"]', '自私的；利己的', '自私的', 'self（自己）+ -ish 形容词后缀', '["selfishly 副词，自私地","selfishness 名词，自私"]', '[{"en":"Don''t be selfish; share your toys.","cn":"别自私，分享你的玩具。"}]', 1),
('w2284', 'business', 'humble', 'ˈhʌmbl', 'ˈhʌmbl', '["adj"]', '谦逊的；卑微的；简陋的', '谦逊的', '来自拉丁语 humilis（低的）', '["humility 名词，谦逊","humbly 副词，谦逊地"]', '[{"en":"He is humble despite his success.","cn":"尽管成功，他依然谦逊。"}]', 2),
('w2285', 'cet4', 'confident', 'ˈkɒnfɪdənt', 'ˈkɑːnfɪdənt', '["adj"]', '自信的；有把握的；确信的', '自信的', 'con-（加强）+ fid（相信）+ -ent 形容词后缀', '["confidence 名词，自信","confidently 副词，自信地"]', '[{"en":"She is confident about her future.","cn":"她对未来充满信心。"}]', 2),
('w2286', 'cet6', 'jealous', 'ˈdʒeləs', 'ˈdʒeləs', '["adj"]', '嫉妒的；吃醋的；珍惜的', '嫉妒的', '来自希腊语 zelos（热情）', '["jealousy 名词，嫉妒","jealously 副词，嫉妒地"]', '[{"en":"He is jealous of his brother''s success.","cn":"他嫉妒哥哥的成功。"}]', 2),
('w2287', 'daily', 'impatient', 'ɪmˈpeɪʃnt', 'ɪmˈpeɪʃnt', '["adj"]', '不耐烦的；急躁的；渴望的', '不耐烦的', 'im-（否定）+ patient（耐心的）', '["impatience 名词，不耐烦","impatiently 副词，不耐烦地"]', '[{"en":"He became impatient waiting for the bus.","cn":"等公车时他不耐烦了。"}]', 2);

INSERT INTO wzh_wb_word
  (id, book_id, word, phonetic_uk, phonetic_us, pos, meaning, meaning_short, root, derivatives, examples, difficulty)
VALUES
('w2288', 'gaokao', 'reliable', 'rɪˈlaɪəbl', 'rɪˈlaɪəbl', '["adj"]', '可靠的；可信赖的；可信的', '可靠的', 'rely（依赖）+ -able 形容词后缀', '["reliability 名词，可靠性","reliably 副词，可靠地"]', '[{"en":"She is a reliable friend.","cn":"她是个可靠的朋友。"}]', 2),
('w2289', 'gre', 'thoughtful', 'ˈθɔːtfl', 'ˈθɔːtfl', '["adj"]', '体贴的；深思的；周到的', '体贴的', 'thought（思想）+ -ful 形容词后缀', '["thoughtfully 副词，体贴地","thoughtfulness 名词，体贴"]', '[{"en":"It was thoughtful of you to bring flowers.","cn":"你带花来真是体贴。"}]', 2),
('w2290', 'ielts', 'rude', 'ruːd', 'ruːd', '["adj"]', '粗鲁的；无礼的；简陋的', '粗鲁的', '来自拉丁语 rudis（未加工的）', '["rudely 副词，粗鲁地","rudeness 名词，粗鲁"]', '[{"en":"It''s rude to interrupt others.","cn":"打断别人是不礼貌的。"}]', 1),
('w2291', 'kaoyan', 'sympathetic', 'ˌsɪmpəˈθetɪk', 'ˌsɪmpəˈθetɪk', '["adj"]', '同情的；赞同的；让人有好感的', '同情的', 'sym-（共同）+ path（感情）+ -etic 形容词后缀', '["sympathetically 副词，同情地","sympathy 名词，同情"]', '[{"en":"She was sympathetic to his problems.","cn":"她对她的问题表示同情。"}]', 3),
('w2292', 'tem4', 'trustworthy', 'ˈtrʌstwɜːði', 'ˈtrʌstwɜːrði', '["adj"]', '值得信赖的；可靠的', '可信赖的', 'trust（信任）+ worthy（值得的）', '["trustworthiness 名词，可信赖","trustworthily 副词，可信赖地"]', '[{"en":"He is a trustworthy leader.","cn":"他是位值得信赖的领导。"}]', 2),
('w2293', 'toefl', 'outgoing', 'ˌaʊtˈɡəʊɪŋ', 'ˌaʊtˈɡoʊɪŋ', '["adj"]', '外向的；开朗的；即将离任的', '外向的', 'out（向外）+ going（去）', '["outgoingness 名词，外向","outgo 动词，超出"]', '[{"en":"Her outgoing personality makes her popular.","cn":"她外向的性格使她受欢迎。"}]', 1),
('w2294', 'zhongkao', 'introverted', 'ˈɪntrəvɜːtɪd', 'ˈɪntrəvɜːrtɪd', '["adj"]', '内向的；不喜欢社交的', '内向的', 'intro（向内）+ vert（转）+ -ed 形容词后缀', '["introvert 名词，内向的人","introversion 名词，内向性"]', '[{"en":"He is introverted and prefers to be alone.","cn":"他很内向，喜欢独自待着。"}]', 2),
('w2295', 'business', 'emotional', 'ɪˈməʊʃənl', 'ɪˈmoʊʃənl', '["adj"]', '情感的；情绪化的；易动感情的', '情绪化的', 'emotion（情感）+ -al 形容词后缀', '["emotionally 副词，情绪上","emotionality 名词，情绪化"]', '[{"en":"She got very emotional at the wedding.","cn":"她在婚礼上非常激动。"}]', 2),
('w2296', 'cet4', 'sensitive', 'ˈsensətɪv', 'ˈsensətɪv', '["adj"]', '敏感的；易受伤害的；灵敏的', '敏感的', 'sense（感觉）+ -itive 形容词后缀', '["sensitivity 名词，敏感","sensitively 副词，敏感地"]', '[{"en":"Don''t be so sensitive to criticism.","cn":"对批评别这么敏感。"}]', 2),
('w2297', 'cet6', 'stubborn', 'ˈstʌbən', 'ˈstʌbərn', '["adj"]', '固执的；顽固的；难对付的', '固执的', '来自中古英语 stoburn（顽固）', '["stubbornly 副词，固执地","stubbornness 名词，顽固"]', '[{"en":"He is too stubborn to change his mind.","cn":"他太固执，不肯改变主意。"}]', 2),
('w2298', 'daily', 'optimistic', 'ˌɒptɪˈmɪstɪk', 'ˌɑːptɪˈmɪstɪk', '["adj"]', '乐观的；积极向上的', '乐观的', '来自拉丁语 optimus（最好的），-istic 形容词后缀', '["optimism 名词，乐观","optimistically 副词，乐观地"]', '[{"en":"She is optimistic about the future.","cn":"她对未来很乐观。"}]', 2),
('w2299', 'gaokao', 'pessimistic', 'ˌpesɪˈmɪstɪk', 'ˌpesɪˈmɪstɪk', '["adj"]', '悲观的；消极的', '悲观的', '来自拉丁语 pessimus（最坏的），-istic 形容词后缀', '["pessimism 名词，悲观","pessimistically 副词，悲观地"]', '[{"en":"Don''t be so pessimistic; things will improve.","cn":"别这么悲观，事情会好转的。"}]', 2),
('w2300', 'gre', 'anxious', 'ˈæŋkʃəs', 'ˈæŋkʃəs', '["adj"]', '焦虑的；担忧的；渴望的', '焦虑的', '来自拉丁语 anxius（忧虑的）', '["anxiety 名词，焦虑","anxiously 副词，焦虑地"]', '[{"en":"He was anxious about the exam results.","cn":"他很担心考试成绩。"}]', 2),
('w2301', 'ielts', 'depressed', 'dɪˈprest', 'dɪˈprest', '["adj"]', '沮丧的；抑郁的；萧条的', '沮丧的', 'de-（向下）+ press（压）+ -ed 形容词后缀', '["depression 名词，抑郁","depress 动词，使沮丧"]', '[{"en":"She felt depressed after losing her job.","cn":"失业后她感到沮丧。"}]', 2),
('w2302', 'kaoyan', 'lonely', 'ˈləʊnli', 'ˈloʊnli', '["adj"]', '孤独的；寂寞的；偏僻的', '孤独的', 'lone（孤独）+ -ly 形容词后缀', '["loneliness 名词，孤独","loner 名词，不合群的人"]', '[{"en":"He felt lonely in the big city.","cn":"在大城市里他感到孤独。"}]', 1),
('w2303', 'tem4', 'weird', 'wɪəd', 'wɪrd', '["adj"]', '奇怪的；古怪的；怪异的', '奇怪的', '来自古英语 wyrd（命运），后转义为怪异', '["weirdly 副词，奇怪地","weirdness 名词，怪异"]', '[{"en":"That''s a weird sound.","cn":"那是个奇怪的声音。"}]', 1),
('w2304', 'toefl', 'funny', 'ˈfʌni', 'ˈfʌni', '["adj"]', '有趣的；滑稽的；爱开玩笑的', '有趣的', 'fun（乐趣）+ -ny 形容词后缀', '["funnily 副词，滑稽地","funniness 名词，滑稽"]', '[{"en":"He told a funny joke.","cn":"他讲了个有趣的笑话。"}]', 1),
('w2305', 'zhongkao', 'serious', 'ˈsɪəriəs', 'ˈsɪriəs', '["adj"]', '严肃的；认真的；严重的', '严肃的', '来自拉丁语 serius（严肃的）', '["seriously 副词，严肃地","seriousness 名词，严肃"]', '[{"en":"This is a serious problem.","cn":"这是个严重的问题。"}]', 1),
('w2306', 'business', 'helpful', 'ˈhelpfl', 'ˈhelpfl', '["adj"]', '有帮助的；乐于助人的；有益的', '有帮助的', 'help（帮助）+ -ful 形容词后缀', '["helpless 形容词，无助的","helpfully 副词，有帮助地"]', '[{"en":"Thank you for your helpful advice.","cn":"感谢你提供的有帮助的建议。"}]', 1),
('w2307', 'cet4', 'respectful', 'rɪˈspektfl', 'rɪˈspektfl', '["adj"]', '尊敬的；有礼貌的；恭敬的', '尊敬的', 'respect（尊敬）+ -ful 形容词后缀', '["respect 名词/动词，尊敬","respectfully 副词，恭敬地"]', '[{"en":"Be respectful to your elders.","cn":"对长辈要尊敬。"}]', 2);

INSERT INTO wzh_wb_word
  (id, book_id, word, phonetic_uk, phonetic_us, pos, meaning, meaning_short, root, derivatives, examples, difficulty)
VALUES
('w2308', 'cet6', 'tolerant', 'ˈtɒlərənt', 'ˈtɑːlərənt', '["adj"]', '宽容的；容忍的；有耐受力的', '宽容的', '来自拉丁语 tolerare（忍受），-ant 形容词后缀', '["tolerance 名词，宽容","tolerantly 副词，宽容地"]', '[{"en":"She is tolerant of different opinions.","cn":"她容忍不同意见。"}]', 2),
('w2309', 'daily', 'grateful', 'ˈɡreɪtfl', 'ˈɡreɪtfl', '["adj"]', '感激的；感谢的；令人愉快的', '感激的', '来自拉丁语 gratus（感激的），-ful 形容词后缀', '["gratefully 副词，感激地","gratitude 名词，感激"]', '[{"en":"I am grateful for your help.","cn":"我很感激你的帮助。"}]', 1),
('w2310', 'gaokao', 'trusting', 'ˈtrʌstɪŋ', 'ˈtrʌstɪŋ', '["adj"]', '信任的；轻信的；不怀疑的', '信任的', 'trust（信任）+ -ing 形容词后缀', '["trust 名词/动词，信任","trustfully 副词，信任地"]', '[{"en":"She has a trusting nature.","cn":"她天性信任别人。"}]', 2),
('w2311', 'gre', 'spoiled', 'spɔɪld', 'spɔɪld', '["adj"]', '被宠坏的；被惯坏的；变质了的', '被宠坏的', 'spoil（溺爱）+ -ed 形容词后缀', '["spoil 动词，溺爱","spoiling 名词，溺爱"]', '[{"en":"That child is spoiled by his parents.","cn":"那孩子被父母宠坏了。"}]', 1),
('w2312', 'ielts', 'competitive', 'kəmˈpetətɪv', 'kəmˈpetətɪv', '["adj"]', '竞争的；好竞争的；有竞争力的', '好竞争的', 'compete（竞争）+ -itive 形容词后缀', '["competition 名词，竞争","competitively 副词，竞争地"]', '[{"en":"He is very competitive in sports.","cn":"他在运动方面非常好胜。"}]', 2),
('w2313', 'kaoyan', 'cooperative', 'kəʊˈɒpərətɪv', 'koʊˈɑːpərətɪv', '["adj"]', '合作的；配合的；协作的', '合作的', 'co-（共同）+ operate（操作）+ -ive 形容词后缀', '["cooperate 动词，合作","cooperation 名词，合作"]', '[{"en":"The team was cooperative and finished early.","cn":"团队合作良好，提前完成了。"}]', 2),
('w2314', 'tem4', 'dependable', 'dɪˈpendəbl', 'dɪˈpendəbl', '["adj"]', '可靠的；可信赖的；可依赖的', '可靠的', 'depend（依赖）+ -able 形容词后缀', '["dependability 名词，可靠性","dependably 副词，可靠地"]', '[{"en":"He is a dependable worker.","cn":"他是个可靠的工人。"}]', 2),
('w2315', 'toefl', 'considerate', 'kənˈsɪdərət', 'kənˈsɪdərət', '["adj"]', '体贴的；考虑周到的；为他人着想的', '体贴的', 'consider（考虑）+ -ate 形容词后缀', '["considerately 副词，体贴地","consideration 名词，考虑"]', '[{"en":"It was very considerate of you to call.","cn":"你打电话来真是考虑周到。"}]', 2),
('w2316', 'zhongkao', 'diplomatic', 'ˌdɪpləˈmætɪk', 'ˌdɪpləˈmætɪk', '["adj"]', '外交的；有策略的；圆滑的', '圆滑的', '来自拉丁语 diploma（公文），-tic 形容词后缀', '["diplomacy 名词，外交","diplomat 名词，外交官"]', '[{"en":"She gave a diplomatic answer to avoid conflict.","cn":"她给了个圆滑的答复以避免冲突。"}]', 3),
('w2317', 'business', 'sincere', 'sɪnˈsɪə(r)', 'sɪnˈsɪr', '["adj"]', '真诚的；诚挚的；真心实意的', '真诚的', '来自拉丁语 sincerus（纯洁的）', '["sincerely 副词，真诚地","sincerity 名词，真诚"]', '[{"en":"Please accept my sincere apologies.","cn":"请接受我诚挚的道歉。"}]', 2),
('w2318', 'cet4', 'modest', 'ˈmɒdɪst', 'ˈmɑːdɪst', '["adj"]', '谦虚的；朴素的；适度的', '谦虚的', '来自拉丁语 modestus（有节制的）', '["modesty 名词，谦虚","modestly 副词，谦虚地"]', '[{"en":"She is modest about her achievements.","cn":"她对自己的成就很谦虚。"}]', 2),
('w2319', 'cet6', 'arrogant', 'ˈærəɡənt', 'ˈærəɡənt', '["adj"]', '傲慢的；自大的；目中无人的', '傲慢的', '来自拉丁语 arrogare（要求），-ant 形容词后缀', '["arrogance 名词，傲慢","arrogantly 副词，傲慢地"]', '[{"en":"His arrogant attitude annoyed everyone.","cn":"他傲慢的态度惹恼了大家。"}]', 2),
('w2320', 'daily', 'cynical', 'ˈsɪnɪkl', 'ˈsɪnɪkl', '["adj"]', '愤世嫉俗的；冷嘲热讽的；怀疑的', '愤世嫉俗的', '来自希腊语 kynikos（犬儒的）', '["cynicism 名词，犬儒主义","cynically 副词，愤世嫉俗地"]', '[{"en":"He has a cynical view of politics.","cn":"他对政治持愤世嫉俗的观点。"}]', 3),
('w2321', 'gaokao', 'affectionate', 'əˈfekʃənət', 'əˈfekʃənət', '["adj"]', '深情的；温柔的；慈爱的', '深情的', 'affection（感情）+ -ate 形容词后缀', '["affection 名词，感情","affectionately 副词，深情地"]', '[{"en":"She gave her son an affectionate hug.","cn":"她深情地拥抱了儿子。"}]', 2),
('w2322', 'gre', 'caring', 'ˈkeərɪŋ', 'ˈkerɪŋ', '["adj"]', '关心的；有爱心的；体贴的', '关心的', 'care（关心）+ -ing 形容词后缀', '["care 动词/名词，关心","caregiver 名词，照护者"]', '[{"en":"He is a caring husband.","cn":"他是个体贴的丈夫。"}]', 1),
('w2323', 'ielts', 'selfless', 'ˈselfləs', 'ˈselfləs', '["adj"]', '无私的；忘我的；只顾他人的', '无私的', 'self（自己）+ -less 否定后缀', '["selflessly 副词，无私地","selflessness 名词，无私"]', '[{"en":"Her selfless act saved the child.","cn":"她无私的行为救了孩子。"}]', 2),
('w2324', 'kaoyan', 'independent', 'ˌɪndɪˈpendənt', 'ˌɪndɪˈpendənt', '["adj"]', '独立的；自主的；不受约束的', '独立的', 'in-（否定）+ depend（依赖）+ -ent 形容词后缀', '["independence 名词，独立","independently 副词，独立地"]', '[{"en":"She is an independent woman.","cn":"她是个独立的女性。"}]', 2),
('w2325', 'tem4', 'bossy', 'ˈbɒsi', 'ˈbɔːsi', '["adj"]', '专横的；爱指挥人的；霸道的', '专横的', 'boss（老板）+ -y 形容词后缀', '["bossiness 名词，专横","boss 名词，老板"]', '[{"en":"She is a bit bossy at work.","cn":"她工作时有点专横。"}]', 1),
('w2326', 'toefl', 'charming', 'ˈtʃɑːmɪŋ', 'ˈtʃɑːrmɪŋ', '["adj"]', '迷人的；有魅力的；令人喜欢的', '迷人的', 'charm（魅力）+ -ing 形容词后缀', '["charm 名词/动词，魅力/迷住","charmingly 副词，迷人地"]', '[{"en":"He gave her a charming smile.","cn":"他给了她一个迷人的微笑。"}]', 2),
('w2327', 'zhongkao', 'good', '/ɡʊd/', '/ɡʊd/', '["adj","n"]', '好的；优质的；擅长的；好处', '好的', '源自古英语 gōd', '["goodness 善良；美德","better 更好的"]', '[{"en":"She is a good teacher.","cn":"她是一位好老师。"}]', 1);

INSERT INTO wzh_wb_word
  (id, book_id, word, phonetic_uk, phonetic_us, pos, meaning, meaning_short, root, derivatives, examples, difficulty)
VALUES
('w2328', 'business', 'bad', '/bæd/', '/bæd/', '["adj"]', '坏的；糟糕的；有害的；不适宜的', '坏的', '源自中古英语 badde', '["badly 糟糕地","worse 更坏的"]', '[{"en":"The weather is bad today.","cn":"今天天气很糟糕。"}]', 1),
('w2329', 'cet4', 'new', '/njuː/', '/nuː/', '["adj"]', '新的；新鲜的；新近的', '新的', '源自古英语 nīwe', '["newly 新近地","news 新闻"]', '[{"en":"I bought a new car.","cn":"我买了一辆新车。"}]', 1),
('w2330', 'cet6', 'old', '/əʊld/', '/oʊld/', '["adj"]', '老的；旧的；古老的；年长的', '老的', '源自古英语 ald', '["older 更老的","elder 年长者"]', '[{"en":"This is an old book.","cn":"这是一本旧书。"}]', 1),
('w2331', 'daily', 'big', '/bɪɡ/', '/bɪɡ/', '["adj"]', '大的；重大的；重要的', '大的', '源自中古英语 bigge', '["bigger 更大的","biggest 最大的"]', '[{"en":"He has a big house.","cn":"他有一栋大房子。"}]', 1),
('w2332', 'gaokao', 'small', '/smɔːl/', '/smɔːl/', '["adj"]', '小的；少的；小型的', '小的', '源自古英语 smæl', '["smaller 更小的","smallest 最小的"]', '[{"en":"She lives in a small town.","cn":"她住在一个小镇上。"}]', 1),
('w2333', 'gre', 'long', '/lɒŋ/', '/lɔːŋ/', '["adj","adv"]', '长的；长期的；长久', '长的', '源自古英语 lang', '["length 长度","longer 更长的"]', '[{"en":"This is a long road.","cn":"这是一条长路。"}]', 1),
('w2334', 'ielts', 'short', '/ʃɔːt/', '/ʃɔːrt/', '["adj","adv"]', '短的；矮的；不足的；短暂地', '短的', '源自古英语 sceort', '["shortness 短小","shortly 不久"]', '[{"en":"He is short.","cn":"他个子矮。"}]', 1),
('w2335', 'kaoyan', 'high', '/haɪ/', '/haɪ/', '["adj","adv","n"]', '高的；高度的；高处；高高地', '高的', '源自古英语 hēah', '["height 高度","higher 更高的"]', '[{"en":"The mountain is very high.","cn":"这座山非常高。"}]', 1),
('w2336', 'tem4', 'low', '/ləʊ/', '/loʊ/', '["adj","adv"]', '低的；矮的；低落的；低地', '低的', '源自古诺斯语 lágr', '["lower 更低的","lowest 最低的"]', '[{"en":"The price is low.","cn":"价格很低。"}]', 1),
('w2337', 'toefl', 'fast', '/fɑːst/', '/fæst/', '["adj","adv"]', '快的；迅速的；牢固的；快速地', '快的', '源自古英语 fæst', '["faster 更快的","fastest 最快的"]', '[{"en":"He runs fast.","cn":"他跑得很快。"}]', 1),
('w2338', 'zhongkao', 'slow', '/sləʊ/', '/sloʊ/', '["adj","adv","v"]', '慢的；迟钝的；缓慢地；放慢', '慢的', '源自古英语 slāw', '["slowly 缓慢地","slower 更慢的"]', '[{"en":"The train is slow.","cn":"火车很慢。"}]', 1),
('w2339', 'business', 'easy', '/ˈiːzi/', '/ˈiːzi/', '["adj","adv"]', '容易的；舒适的；容易地', '容易的', '源自古法语 aisié', '["easily 容易地","easiness 容易"]', '[{"en":"This question is easy.","cn":"这个问题很容易。"}]', 1),
('w2340', 'cet4', 'hard', '/hɑːd/', '/hɑːrd/', '["adj","adv"]', '困难的；硬的；努力的；努力地', '困难的', '源自古英语 heard', '["hardly 几乎不","harder 更努力的"]', '[{"en":"The exam was hard.","cn":"考试很难。"}]', 1),
('w2341', 'cet6', 'early', '/ˈɜːli/', '/ˈɜːrli/', '["adj","adv"]', '早的；早期的；提早地', '早的', '源自古英语 ǣrlīce', '["earlier 更早的","earliest 最早的"]', '[{"en":"She gets up early.","cn":"她起得很早。"}]', 1),
('w2342', 'daily', 'late', '/leɪt/', '/leɪt/', '["adj","adv"]', '迟的；晚的；已故的；迟地', '迟的', '源自古英语 læt', '["later 更晚的","latest 最新的"]', '[{"en":"He came late.","cn":"他来晚了。"}]', 1),
('w2343', 'gaokao', 'near', '/nɪə/', '/nɪr/', '["adj","adv","prep"]', '近的；亲近的；在附近；接近', '近的', '源自古英语 nēar', '["nearby 附近的","nearly 几乎"]', '[{"en":"The store is near my house.","cn":"商店在我家附近。"}]', 1),
('w2344', 'gre', 'far', '/fɑː/', '/fɑːr/', '["adj","adv"]', '远的；遥远的；远地', '远的', '源自古英语 feorr', '["farther 更远的","farthest 最远的"]', '[{"en":"The school is far from here.","cn":"学校离这里很远。"}]', 1),
('w2345', 'ielts', 'right', '/raɪt/', '/raɪt/', '["adj","adv","n"]', '正确的；右边的；权利；正确地', '正确的', '源自古英语 riht', '["rightly 正确地","rightness 正义"]', '[{"en":"You are right.","cn":"你是对的。"}]', 1),
('w2346', 'kaoyan', 'wrong', '/rɒŋ/', '/rɔːŋ/', '["adj","adv","n"]', '错误的；不适当的；错事；错误地', '错误的', '源自古诺斯语 rangr', '["wrongly 错误地","wrongness 错误"]', '[{"en":"He gave a wrong answer.","cn":"他给出了错误的答案。"}]', 1),
('w2347', 'tem4', 'true', '/truː/', '/truː/', '["adj","adv"]', '真实的；正确的；忠诚的；真实地', '真实的', '源自古英语 trēowe', '["truth 真相","truly 真正地"]', '[{"en":"That is a true story.","cn":"那是一个真实的故事。"}]', 1);

INSERT INTO wzh_wb_word
  (id, book_id, word, phonetic_uk, phonetic_us, pos, meaning, meaning_short, root, derivatives, examples, difficulty)
VALUES
('w2348', 'toefl', 'false', '/fɔːls/', '/fɔːls/', '["adj"]', '虚假的；错误的；伪造的', '虚假的', '源自拉丁语 falsus', '["falsely 虚假地","falsehood 谎言"]', '[{"en":"He gave a false name.","cn":"他报了一个假名字。"}]', 1),
('w2349', 'zhongkao', 'beautiful', '/ˈbjuːtɪfl/', '/ˈbjuːtɪfl/', '["adj"]', '美丽的；漂亮的；出色的', '美丽的', '由 beauty + -ful 构成', '["beauty 美","beautifully 美丽地"]', '[{"en":"She has a beautiful smile.","cn":"她有一个美丽的微笑。"}]', 2),
('w2350', 'business', 'ugly', '/ˈʌɡli/', '/ˈʌɡli/', '["adj"]', '丑陋的；难看的；令人厌恶的', '丑陋的', '源自古诺斯语 uggligr', '["ugliness 丑陋","uglier 更丑的"]', '[{"en":"The building is ugly.","cn":"这座建筑很丑。"}]', 2),
('w2351', 'cet6', 'busy', '/ˈbɪzi/', '/ˈbɪzi/', '["adj"]', '忙碌的；热闹的；占线的', '忙碌的', '源自古英语 bisig', '["business 生意","busily 忙碌地"]', '[{"en":"I am busy now.","cn":"我现在很忙。"}]', 1),
('w2352', 'daily', 'free', '/friː/', '/friː/', '["adj","adv","v"]', '自由的；免费的；空闲的；自由地；释放', '自由的', '源自古英语 frēo', '["freedom 自由","freely 自由地"]', '[{"en":"Are you free tomorrow?","cn":"你明天有空吗？"}]', 1),
('w2353', 'gaokao', 'important', '/ɪmˈpɔːtnt/', '/ɪmˈpɔːrtnt/', '["adj"]', '重要的；重大的；有势力的', '重要的', '源自拉丁语 importare', '["importance 重要性","importantly 重要地"]', '[{"en":"This is an important meeting.","cn":"这是一个重要的会议。"}]', 2),
('w2354', 'gre', 'possible', '/ˈpɒsəbl/', '/ˈpɑːsəbl/', '["adj"]', '可能的；潜在的；合理的', '可能的', '源自拉丁语 possibilis', '["possibility 可能性","possibly 可能地"]', '[{"en":"It is possible to succeed.","cn":"成功是可能的。"}]', 2),
('w2355', 'ielts', 'impossible', '/ɪmˈpɒsəbl/', '/ɪmˈpɑːsəbl/', '["adj"]', '不可能的；难以忍受的', '不可能的', 'im-（不）+ possible', '["impossibility 不可能","impossibly 不可能地"]', '[{"en":"That seems impossible.","cn":"那似乎不可能。"}]', 2),
('w2356', 'kaoyan', 'interesting', '/ˈɪntrəstɪŋ/', '/ˈɪntrəstɪŋ/', '["adj"]', '有趣的；引起兴趣的', '有趣的', 'interest + -ing', '["interest 兴趣","interested 感兴趣的"]', '[{"en":"This book is interesting.","cn":"这本书很有趣。"}]', 2),
('w2357', 'tem4', 'boring', '/ˈbɔːrɪŋ/', '/ˈbɔːrɪŋ/', '["adj"]', '无聊的；令人厌烦的', '无聊的', 'bore + -ing', '["bored 感到无聊的","boredom 无聊"]', '[{"en":"The movie was boring.","cn":"这部电影很无聊。"}]', 2),
('w2358', 'toefl', 'easygoing', '/ˌiːziˈɡəʊɪŋ/', '/ˌiːziˈɡoʊɪŋ/', '["adj"]', '随和的；悠闲的；不慌不忙的', '随和的', 'easy + going', '["easygoingness 随和","easy goers 随和的人"]', '[{"en":"He is an easygoing person.","cn":"他是一个随和的人。"}]', 3),
('w2359', 'zhongkao', 'cruel', '/ˈkruːəl/', '/ˈkruːəl/', '["adj"]', '残酷的；残忍的；无情的', '残酷的', '源自拉丁语 crudelis', '["cruelty 残酷","cruelly 残酷地"]', '[{"en":"The king was cruel.","cn":"国王很残暴。"}]', 2),
('w2360', 'business', 'dishonest', '/dɪsˈɒnɪst/', '/dɪsˈɑːnɪst/', '["adj"]', '不诚实的；欺诈的', '不诚实的', 'dis- + honest', '["dishonesty 不诚实","dishonestly 不诚实地"]', '[{"en":"She is dishonest.","cn":"她不诚实。"}]', 3),
('w2361', 'cet6', 'smart', '/smɑːt/', '/smɑːrt/', '["adj","v"]', '聪明的；时髦的；刺痛', '聪明的', '源自古英语 smeart', '["smartly 聪明地","smartness 聪明"]', '[{"en":"He is a smart student.","cn":"他是个聪明的学生。"}]', 1),
('w2362', 'daily', 'foolish', '/ˈfuːlɪʃ/', '/ˈfuːlɪʃ/', '["adj"]', '愚蠢的；傻的；可笑的', '愚蠢的', 'fool + -ish', '["foolishly 愚蠢地","foolishness 愚蠢"]', '[{"en":"It was a foolish mistake.","cn":"那是一个愚蠢的错误。"}]', 2),
('w2363', 'gaokao', 'rich', '/rɪtʃ/', '/rɪtʃ/', '["adj","n"]', '富有的；丰富的；富饶的；富人', '富有的', '源自古英语 rīce', '["riches 财富","richly 丰富地"]', '[{"en":"He is very rich.","cn":"他很富有。"}]', 1),
('w2364', 'gre', 'poor', '/pɔː/', '/pʊr/', '["adj"]', '贫穷的；可怜的；贫乏的', '贫穷的', '源自古法语 povre', '["poverty 贫穷","poorly 贫乏地"]', '[{"en":"They are poor.","cn":"他们很穷。"}]', 1),
('w2365', 'ielts', 'strong', '/strɒŋ/', '/strɔːŋ/', '["adj"]', '强壮的；强大的；坚强的', '强壮的', '源自古英语 strang', '["strength 力量","strongly 强烈地"]', '[{"en":"He is strong.","cn":"他很强壮。"}]', 1),
('w2366', 'kaoyan', 'weak', '/wiːk/', '/wiːk/', '["adj"]', '虚弱的；无力的；薄弱的', '虚弱的', '源自古诺斯语 veikr', '["weakness 弱点","weakly 虚弱地"]', '[{"en":"She felt weak.","cn":"她感到虚弱。"}]', 1),
('w2367', 'tem4', 'healthy', '/ˈhelθi/', '/ˈhelθi/', '["adj"]', '健康的；有益健康的', '健康的', 'health + -y', '["health 健康","healthily 健康地"]', '[{"en":"Eating vegetables is healthy.","cn":"吃蔬菜有益健康。"}]', 1);

INSERT INTO wzh_wb_word
  (id, book_id, word, phonetic_uk, phonetic_us, pos, meaning, meaning_short, root, derivatives, examples, difficulty)
VALUES
('w2368', 'toefl', 'sick', '/sɪk/', '/sɪk/', '["adj","n"]', '生病的；恶心的；厌倦的', '生病的', '源自古英语 sēoc', '["sickness 疾病","sickly 多病的"]', '[{"en":"I am sick today.","cn":"我今天病了。"}]', 1),
('w2369', 'zhongkao', 'tired', '/ˈtaɪəd/', '/ˈtaɪərd/', '["adj"]', '疲倦的；厌倦的', '疲倦的', 'tire + -ed', '["tire 使疲倦","tiring 令人疲倦的"]', '[{"en":"He is tired after work.","cn":"他下班后很累。"}]', 1),
('w2370', 'business', 'clean', '/kliːn/', '/kliːn/', '["adj","v","adv"]', '干净的；清洁的；打扫；完全地', '干净的', '源自古英语 clǣne', '["cleaner 清洁工","cleanly 干净地"]', '[{"en":"The room is clean.","cn":"房间很干净。"}]', 1),
('w2371', 'cet6', 'dirty', '/ˈdɜːti/', '/ˈdɜːrti/', '["adj","v"]', '脏的；下流的；弄脏', '脏的', '源自古英语 dritan', '["dirt 污垢","dirtiness 肮脏"]', '[{"en":"His hands are dirty.","cn":"他的手很脏。"}]', 1),
('w2372', 'daily', 'hot', '/hɒt/', '/hɑːt/', '["adj","v"]', '热的；辣的；热门的；加热', '热的', '源自古英语 hāt', '["heat 热","hotter 更热的"]', '[{"en":"The soup is hot.","cn":"汤很烫。"}]', 1),
('w2373', 'gaokao', 'cold', '/kəʊld/', '/koʊld/', '["adj","n"]', '冷的；寒冷的；冷淡的；感冒', '冷的', '源自古英语 cald', '["coldness 寒冷","coldly 冷淡地"]', '[{"en":"It is cold outside.","cn":"外面很冷。"}]', 1),
('w2374', 'gre', 'warm', '/wɔːm/', '/wɔːrm/', '["adj","v"]', '温暖的；热情的；使温暖', '温暖的', '源自古英语 wearm', '["warmth 温暖","warmly 温暖地"]', '[{"en":"The room is warm.","cn":"房间很暖和。"}]', 1),
('w2375', 'ielts', 'cool', '/kuːl/', '/kuːl/', '["adj","v","adv"]', '凉爽的；酷的；冷静的；使变凉', '凉爽的', '源自古英语 cōl', '["coolness 凉爽","cooler 更凉爽的"]', '[{"en":"It''s cool today.","cn":"今天很凉爽。"}]', 1),
('w2376', 'kaoyan', 'bright', '/braɪt/', '/braɪt/', '["adj","adv"]', '明亮的；聪明的；鲜艳的；明亮地', '明亮的', '源自古英语 beorht', '["brightness 明亮","brightly 明亮地"]', '[{"en":"The sun is bright.","cn":"太阳很明亮。"}]', 1),
('w2377', 'tem4', 'dark', '/dɑːk/', '/dɑːrk/', '["adj","n"]', '黑暗的；深色的；暗处', '黑暗的', '源自古英语 deorc', '["darkness 黑暗","darkly 黑暗地"]', '[{"en":"The room is dark.","cn":"房间很暗。"}]', 1),
('w2378', 'toefl', 'trade', 'treɪd', 'treɪd', '["n","v"]', '贸易；交易；行业；进行交易', '贸易', '源自古英语 trad（道路）', '["trader 商人","trading 贸易"]', '[{"en":"International trade has increased.","cn":"国际贸易增加了。"}]', 1),
('w2379', 'zhongkao', 'tax', 'tæks', 'tæks', '["n","v"]', '税；税额；对…征税', '税', '源自拉丁语 taxare（评估）', '["taxation 征税","taxpayer 纳税人"]', '[{"en":"The government increased taxes.","cn":"政府增加了税收。"}]', 1);

-- 验收查询
SELECT book_id, COUNT(*) AS wzh_count FROM wzh_wb_word GROUP BY book_id ORDER BY book_id;
