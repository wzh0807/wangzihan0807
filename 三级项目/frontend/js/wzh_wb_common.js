/**
 * 姓名：王子涵 | 学号：0807 | 时间：2026-12-02 | 大模型：DeepSeek-V4.1-Flash
 *
 * 功能名称：背单词前台公共脚本
 * 功能简介：封装 /api/wb 接口请求（wzh_wb_get / wzh_wb_post）、token 与用户信息读写、
 *           底部导航渲染、toast 提示、登录跳转、搜索历史、滚动监听与通用渲染工具，
 *           供 index/list/detail/search/login/register/profile/about 等页面复用。
 */
(function (wzh_win, wzh_doc) {
  'use strict';

  var wzh_API_BASE = '/api/wb';
  var wzh_KEY_TOKEN = 'wzh_wb_token';
  var wzh_KEY_USER = 'wzh_wb_user';
  var wzh_KEY_HISTORY = 'wzh_wb_history';

  /* 底部导航配置：key 与页面脚本传入的高亮标识对应 */
  var wzh_NAV_ITEMS = [
    { wzh_key: 'index', wzh_href: 'index.html', wzh_label: '首页', wzh_icon: 'images/icons/wb-home.svg' },
    { wzh_key: 'study', wzh_href: 'study.html', wzh_label: '学习', wzh_icon: 'images/icons/wb-word.svg' },
    { wzh_key: 'list', wzh_href: 'list.html', wzh_label: '词书', wzh_icon: 'images/icons/wb-book.svg' },
    { wzh_key: 'profile', wzh_href: 'profile.html', wzh_label: '我的', wzh_icon: 'images/icons/wb-user.svg' },
    { wzh_key: 'fullstack', wzh_href: 'fullstack.html', wzh_label: '全栈演示', wzh_icon: 'images/icons/wb-stack.svg' }
  ];

  /* ---------- 本地存储：token 与用户信息 ---------- */

  /**
   * 功能名称：安全读取 localStorage
   * 功能简介：捕获隐私模式或存储禁用时的异常，返回 null 而不中断页面。
   */
  function wzh_wb_storage_get(wzh_key) {
    try {
      return wzh_win.localStorage.getItem(wzh_key);
    } catch (wzh_err) {
      console.error('[wzh_wb] 读取 localStorage 失败：' + wzh_key, wzh_err);
      return null;
    }
  }

  /**
   * 功能名称：安全写入 localStorage
   * 功能简介：写入键值；失败时打印错误并返回 false。
   */
  function wzh_wb_storage_set(wzh_key, wzh_value) {
    try {
      wzh_win.localStorage.setItem(wzh_key, wzh_value);
      return true;
    } catch (wzh_err) {
      console.error('[wzh_wb] 写入 localStorage 失败：' + wzh_key, wzh_err);
      return false;
    }
  }

  /**
   * 功能名称：安全删除 localStorage
   * 功能简介：删除指定键；失败时仅打印错误，不抛出异常。
   */
  function wzh_wb_storage_remove(wzh_key) {
    try {
      wzh_win.localStorage.removeItem(wzh_key);
    } catch (wzh_err) {
      console.error('[wzh_wb] 删除 localStorage 失败：' + wzh_key, wzh_err);
    }
  }

  /**
   * 功能名称：读取登录 token
   * 功能简介：返回 localStorage 中的 wzh_wb_token，未登录返回空字符串。
   */
  function wzh_wb_token_get() {
    return wzh_wb_storage_get(wzh_KEY_TOKEN) || '';
  }

  /**
   * 功能名称：保存登录 token
   * 功能简介：把后端返回的 token 写入 wzh_wb_token，供后续请求头使用。
   */
  function wzh_wb_token_set(wzh_token) {
    if (!wzh_token) return false;
    return wzh_wb_storage_set(wzh_KEY_TOKEN, wzh_token);
  }

  /**
   * 功能名称：清除登录 token
   * 功能简介：删除 wzh_wb_token，通常在退出登录或鉴权失败时调用。
   */
  function wzh_wb_token_clear() {
    wzh_wb_storage_remove(wzh_KEY_TOKEN);
  }

  /**
   * 功能名称：读取本地用户信息
   * 功能简介：解析 wzh_wb_user 为对象；无数据或 JSON 损坏时返回 null。
   */
  function wzh_wb_user_get() {
    var wzh_raw = wzh_wb_storage_get(wzh_KEY_USER);
    if (!wzh_raw) return null;
    try {
      return JSON.parse(wzh_raw);
    } catch (wzh_err) {
      console.error('[wzh_wb] 用户信息解析失败', wzh_err);
      return null;
    }
  }

  /**
   * 功能名称：保存用户信息
   * 功能简介：把用户对象序列化写入 wzh_wb_user，用于页面快速展示昵称与头像。
   */
  function wzh_wb_user_set(wzh_user) {
    if (!wzh_user) return false;
    return wzh_wb_storage_set(wzh_KEY_USER, JSON.stringify(wzh_user));
  }

  /**
   * 功能名称：清除本地用户信息
   * 功能简介：删除 wzh_wb_user，与清除 token 一并使用。
   */
  function wzh_wb_user_clear() {
    wzh_wb_storage_remove(wzh_KEY_USER);
  }

  /**
   * 功能名称：判断是否已登录
   * 功能简介：以本地是否存在 token 为准，返回布尔值。
   */
  function wzh_wb_is_login() {
    return !!wzh_wb_token_get();
  }

  /**
   * 功能名称：写入登录结果
   * 功能简介：统一保存接口返回的 token 和 user，返回是否成功。
   */
  function wzh_wb_login_save(wzh_data) {
    if (!wzh_data || !wzh_data.token) return false;
    wzh_wb_token_set(wzh_data.token);
    if (wzh_data.user) wzh_wb_user_set(wzh_data.user);
    console.log('[wzh_wb] 登录状态已保存', wzh_data.user || null);
    return true;
  }

  /**
   * 功能名称：清空登录状态
   * 功能简介：同时移除 token 与 user，供退出登录使用。
   */
  function wzh_wb_login_clear() {
    wzh_wb_token_clear();
    wzh_wb_user_clear();
  }

  /* ---------- 静态托管演示模式 ---------- */

  var wzh_wb_fav_demo_key = 'wzh_wb_fav_demo';
  var wzh_wb_static_text = 'GitHub Pages 静态预览：数据为演示，完整功能请在本地运行 backend（localhost:8807）';

  /* 内置演示数据：4 个分类、11 本词书、168 个常用词（每本 15–18 个），字段与真实接口保持一致 */
  var wzh_wb_demo_category_data = [
    { id: 'exam', name: '考试进阶', sort: 0 },
    { id: 'overseas', name: '出国留学', sort: 1 },
    { id: 'daily', name: '日常口语', sort: 2 },
    { id: 'career', name: '职场商务', sort: 3 }
  ];

  var wzh_wb_demo_books = [
    { id: 'daily', name: '日常口语 1000', category_id: 'daily', level: '入门', cover: 'images/word/cover-daily.svg', total_words: 1000, learned: 880, progress: 88, rating: 4.9, users: 42301, tags: '口语,场景化', description: '1000 个日常高频词，按生活场景分组。' },
    { id: 'kaoyan', name: '考研英语词汇', category_id: 'exam', level: '考研', cover: 'images/word/cover-kaoyan.svg', total_words: 5500, learned: 0, progress: 0, rating: 4.9, users: 22015, tags: '难词,长难句', description: '考研 5500 词大全，附真题长难句解析。' },
    { id: 'cet4', name: '四级核心词汇', category_id: 'exam', level: 'CET-4', cover: 'images/word/cover-cet4.svg', total_words: 2200, learned: 1240, progress: 56, rating: 4.8, users: 18623, tags: '高频,真题精选', description: '覆盖四级考试核心 2200 词，按考频排序，附带 1000+ 真题例句。' },
    { id: 'gaokao', name: '高考英语词汇', category_id: 'exam', level: '高考', cover: 'images/word/cover-gaokao.svg', total_words: 1500, learned: 860, progress: 57, rating: 4.7, users: 15200, tags: '高频,真题', description: '高考大纲 1500 核心词，含真题例句与固定搭配。' },
    { id: 'cet6', name: '六级高频词汇', category_id: 'exam', level: 'CET-6', cover: 'images/word/cover-cet6.svg', total_words: 1800, learned: 420, progress: 23, rating: 4.7, users: 9821, tags: '高频,词根扩展', description: '聚焦六级高频 1800 词，搭配词根词缀联想记忆。' },
    { id: 'zhongkao', name: '中考英语词汇', category_id: 'exam', level: '中考', cover: 'images/word/cover-zhongkao.svg', total_words: 800, learned: 520, progress: 65, rating: 4.6, users: 9200, tags: '基础,高频', description: '覆盖中考大纲核心 800 词，按考频排序，适合打基础。' },
    { id: 'gre', name: 'GRE 核心词汇', category_id: 'overseas', level: 'GRE', cover: 'images/word/cover-gre.svg', total_words: 3000, learned: 900, progress: 30, rating: 4.8, users: 7600, tags: '留学,高阶', description: 'GRE 高频学术词汇，覆盖填空与阅读常见考点。' },
    { id: 'ielts', name: '雅思核心词汇', category_id: 'overseas', level: 'IELTS 6.5+', cover: 'images/word/cover-ielts.svg', total_words: 3800, learned: 0, progress: 0, rating: 4.6, users: 5432, tags: '听说读写', description: '雅思听说读写四科高频词，按话题分组。' },
    { id: 'tem4', name: '专四词汇', category_id: 'exam', level: 'TEM-4', cover: 'images/word/cover-tem4.svg', total_words: 1200, learned: 600, progress: 50, rating: 4.5, users: 4300, tags: '专业四级', description: '英语专业四级核心词汇，侧重词根词缀与辨析。' },
    { id: 'toefl', name: '托福词汇 3500', category_id: 'overseas', level: 'TOEFL 90+', cover: 'images/word/cover-toefl.svg', total_words: 3500, learned: 0, progress: 0, rating: 4.7, users: 3120, tags: '学术', description: '托福 3500 学术核心词。' },
    { id: 'business', name: '商务英语词汇', category_id: 'career', level: '职场', cover: 'images/word/cover-business.svg', total_words: 2500, learned: 0, progress: 0, rating: 4.5, users: 1890, tags: '商务,写作', description: '商务邮件、会议、谈判高频词。' }
  ];

  var wzh_wb_demo_words = [
    {
      id: "w029", word: "leverage", phonetic_uk: "/ˈliːvərɪdʒ/", phonetic_us: "/ˈlevərɪdʒ/",
      pos: ["n","v"], meaning: "杠杆；影响力；利用", meaning_short: "杠杆",
      root: "lever (杠杆)", derivatives: [],
      examples: [{"en":"We can leverage our network to expand the business.","cn":"我们可以利用我们的网络来拓展业务。"}],
      frequency: 48, difficulty: 3, book_id: "business"
    },
    {
      id: "w031", word: "negotiate", phonetic_uk: "/nɪˈɡəʊʃieɪt/", phonetic_us: "/nɪˈɡoʊʃieɪt/",
      pos: ["v"], meaning: "谈判，协商；达成协议", meaning_short: "谈判",
      root: "neg (没有)", derivatives: ["negotiation n. 谈判","negotiator n. 谈判代表"],
      examples: [{"en":"We need to negotiate a better price with the supplier.","cn":"我们需要和供应商协商更好的价格。"}],
      frequency: 66, difficulty: 2, book_id: "business"
    },
    {
      id: "w2001", word: "breakfast", phonetic_uk: "ˈbrekfəst", phonetic_us: "ˈbrekfəst",
      pos: ["n"], meaning: "早餐；早饭", meaning_short: "早餐",
      root: "break（打破）+ fast（禁食）→打破禁食", derivatives: ["breakfasts 早餐（复数）","breakfasted 吃早餐（过去式）"],
      examples: [{"en":"I usually have eggs for breakfast.","cn":"我早餐通常吃鸡蛋。"}],
      frequency: 0, difficulty: 1, book_id: "business"
    },
    {
      id: "w2012", word: "tea", phonetic_uk: "tiː", phonetic_us: "tiː",
      pos: ["n"], meaning: "茶；茶叶", meaning_short: "茶",
      root: "源自汉语“茶”的音译", derivatives: ["teapot 茶壶","teacup 茶杯"],
      examples: [{"en":"Would you like a cup of tea?","cn":"你想来杯茶吗？"}],
      frequency: 0, difficulty: 1, book_id: "business"
    },
    {
      id: "w2023", word: "knife", phonetic_uk: "naɪf", phonetic_us: "naɪf",
      pos: ["n"], meaning: "刀；餐刀", meaning_short: "刀",
      root: "源自古英语 cnif", derivatives: ["knives 刀（复数）","pocketknife 折叠小刀"],
      examples: [{"en":"Cut the bread with a knife.","cn":"用刀切面包。"}],
      frequency: 0, difficulty: 1, book_id: "business"
    },
    {
      id: "w2034", word: "hungry", phonetic_uk: "ˈhʌŋɡri", phonetic_us: "ˈhʌŋɡri",
      pos: ["adj"], meaning: "饥饿的；渴望的", meaning_short: "饥饿的",
      root: "源自古英语 hungrig", derivatives: ["hungrier 更饿（比较级）","hungriest 最饿（最高级）"],
      examples: [{"en":"I'm so hungry that I could eat a horse.","cn":"我饿得能吃下一匹马。"}],
      frequency: 0, difficulty: 1, book_id: "business"
    },
    {
      id: "w2045", word: "house", phonetic_uk: "haʊs", phonetic_us: "haʊs",
      pos: ["n"], meaning: "房子；住宅", meaning_short: "房子",
      root: "源自古英语 hūs", derivatives: ["houses 房子（复数）","household 家庭"],
      examples: [{"en":"They bought a new house near the park.","cn":"他们在公园附近买了一栋新房子。"}],
      frequency: 0, difficulty: 1, book_id: "business"
    },
    {
      id: "w2055", word: "book", phonetic_uk: "bʊk", phonetic_us: "bʊk",
      pos: ["n","v"], meaning: "书；书籍；预订", meaning_short: "书",
      root: "源自古英语 bōc", derivatives: ["books 书（复数）","bookstore 书店"],
      examples: [{"en":"I'm reading an interesting book.","cn":"我正在读一本有趣的书。"}],
      frequency: 0, difficulty: 1, book_id: "business"
    },
    {
      id: "w2065", word: "computer", phonetic_uk: "/kəmˈpjuːtə(r)/", phonetic_us: "/kəmˈpjuːtər/",
      pos: ["n"], meaning: "计算机，电脑", meaning_short: "计算机",
      root: "来自compute（计算）+ -er（表物）", derivatives: ["computerize 使计算机化","computation 计算"],
      examples: [{"en":"I use a computer for work.","cn":"我使用电脑工作。"}],
      frequency: 0, difficulty: 1, book_id: "business"
    },
    {
      id: "w2074", word: "skill", phonetic_uk: "/skɪl/", phonetic_us: "/skɪl/",
      pos: ["n"], meaning: "技能，技巧；本领", meaning_short: "技能",
      root: "古诺尔斯语skil，‘区分，知识’", derivatives: ["skilled 熟练的","skillful 灵巧的"],
      examples: [{"en":"He has excellent English skills.","cn":"他有出色的英语技能。"}],
      frequency: 0, difficulty: 1, book_id: "business"
    },
    {
      id: "w2083", word: "service", phonetic_uk: "/ˈsɜːvɪs/", phonetic_us: "/ˈsɜːrvɪs/",
      pos: ["n","v"], meaning: "服务；维修；服役", meaning_short: "服务",
      root: "拉丁语servitium，‘奴隶状态’→服务", derivatives: ["servant 仆人","serving 服务"],
      examples: [{"en":"The service is excellent.","cn":"服务很好。"}],
      frequency: 0, difficulty: 1, book_id: "business"
    },
    {
      id: "w2092", word: "apply", phonetic_uk: "/əˈplaɪ/", phonetic_us: "/əˈplaɪ/",
      pos: ["v"], meaning: "申请；应用；适用", meaning_short: "申请；应用",
      root: "拉丁语applicare，‘连接、依附’", derivatives: ["application 申请；应用","applicant 申请人"],
      examples: [{"en":"Please apply for the position.","cn":"请申请这个职位。"}],
      frequency: 0, difficulty: 2, book_id: "business"
    },
    {
      id: "w2099", word: "culture", phonetic_uk: "/ˈkʌltʃə(r)/", phonetic_us: "/ˈkʌltʃər/",
      pos: ["n"], meaning: "文化；教养；种植", meaning_short: "文化",
      root: "拉丁语cultura，‘耕作、培养’", derivatives: ["cultural 文化的","cultured 有教养的"],
      examples: [{"en":"Chinese culture is rich.","cn":"中国文化很丰富。"}],
      frequency: 0, difficulty: 2, book_id: "business"
    },
    {
      id: "w2102", word: "finance", phonetic_uk: "/ˈfaɪnæns/", phonetic_us: "/ˈfaɪnæns/",
      pos: ["n","v"], meaning: "金融；财政；为…提供资金", meaning_short: "金融；财政",
      root: "古法语finance，‘结束债务’", derivatives: ["financial 金融的","financing 融资"],
      examples: [{"en":"She works in finance.","cn":"她在金融行业工作。"}],
      frequency: 0, difficulty: 2, book_id: "business"
    },
    {
      id: "w2104", word: "profit", phonetic_uk: "/ˈprɒfɪt/", phonetic_us: "/ˈprɑːfɪt/",
      pos: ["n","v"], meaning: "利润；收益；获利", meaning_short: "利润",
      root: "拉丁语profectus，‘进展、利益’", derivatives: ["profitable 有利可图的","nonprofit 非盈利的"],
      examples: [{"en":"The company made a big profit.","cn":"这家公司赚了大利润。"}],
      frequency: 0, difficulty: 2, book_id: "business"
    },
    {
      id: "w003", word: "candidate", phonetic_uk: "/ˈkændɪdət/", phonetic_us: "/ˈkændɪdət/",
      pos: ["n"], meaning: "候选人；应试者", meaning_short: "候选人",
      root: "cand (白，光亮)", derivatives: ["candidacy n. 候选资格"],
      examples: [{"en":"There are three candidates for the position.","cn":"这个职位有三名候选人。"}],
      frequency: 82, difficulty: 2, book_id: "cet4"
    },
    {
      id: "w004", word: "demand", phonetic_uk: "/dɪˈmɑːnd/", phonetic_us: "/dɪˈmænd/",
      pos: ["n","v"], meaning: "需求；要求；命令", meaning_short: "需求",
      root: "mand (命令)", derivatives: ["demanding adj. 要求高的"],
      examples: [{"en":"The market demand for new energy vehicles is growing.","cn":"新能源汽车的市场需求在增长。"}],
      frequency: 96, difficulty: 1, book_id: "cet4"
    },
    {
      id: "w011", word: "necessary", phonetic_uk: "/ˈnesəsəri/", phonetic_us: "/ˈnesəseri/",
      pos: ["adj"], meaning: "必要的，必需的", meaning_short: "必要的",
      root: "cess (走)", derivatives: ["necessarily adv. 必然地","necessity n. 必需品"],
      examples: [{"en":"It is necessary to wear a mask in crowded places.","cn":"在拥挤的地方有必要戴口罩。"}],
      frequency: 93, difficulty: 2, book_id: "cet4"
    },
    {
      id: "w012", word: "obvious", phonetic_uk: "/ˈɒbviəs/", phonetic_us: "/ˈɑːbviəs/",
      pos: ["adj"], meaning: "明显的，显而易见的", meaning_short: "明显的",
      root: "vi (路)", derivatives: ["obviously adv. 明显地"],
      examples: [{"en":"The answer is obvious to everyone.","cn":"答案对每个人来说都很明显。"}],
      frequency: 91, difficulty: 1, book_id: "cet4"
    },
    {
      id: "w014", word: "quality", phonetic_uk: "/ˈkwɒləti/", phonetic_us: "/ˈkwɑːləti/",
      pos: ["n","adj"], meaning: "质量，品质；高质量的", meaning_short: "质量",
      root: "qual (什么种类)", derivatives: ["qualify v. 使合格","qualification n. 资格"],
      examples: [{"en":"We prioritize quality over quantity.","cn":"我们优先考虑质量而不是数量。"}],
      frequency: 94, difficulty: 1, book_id: "cet4"
    },
    {
      id: "w015", word: "recognize", phonetic_uk: "/ˈrekəɡnaɪz/", phonetic_us: "/ˈrekəɡnaɪz/",
      pos: ["v"], meaning: "认出；承认；表彰", meaning_short: "认出",
      root: "cogn (知道)", derivatives: ["recognition n. 识别，认可"],
      examples: [{"en":"I didn't recognize her with short hair.","cn":"她剪了短发我都没认出她来。"}],
      frequency: 89, difficulty: 2, book_id: "cet4"
    },
    {
      id: "w016", word: "sufficient", phonetic_uk: "/səˈfɪʃnt/", phonetic_us: "/səˈfɪʃnt/",
      pos: ["adj"], meaning: "足够的，充足的", meaning_short: "足够的",
      root: "fic (做)", derivatives: ["sufficiently adv. 足够地","insufficient adj. 不足的"],
      examples: [{"en":"The food is sufficient for ten people.","cn":"食物足够十个人吃。"}],
      frequency: 83, difficulty: 2, book_id: "cet4"
    },
    {
      id: "w017", word: "tradition", phonetic_uk: "/trəˈdɪʃn/", phonetic_us: "/trəˈdɪʃn/",
      pos: ["n"], meaning: "传统，惯例", meaning_short: "传统",
      root: "trad (传递)", derivatives: ["traditional adj. 传统的"],
      examples: [{"en":"It is a tradition to eat dumplings during Spring Festival.","cn":"春节吃饺子是一项传统。"}],
      frequency: 87, difficulty: 1, book_id: "cet4"
    },
    {
      id: "w019", word: "valuable", phonetic_uk: "/ˈvæljuəbl/", phonetic_us: "/ˈvæljuəbl/",
      pos: ["adj"], meaning: "有价值的；贵重的", meaning_short: "有价值的",
      root: "val (价值)", derivatives: ["value n./v. 价值；估价","invaluable adj. 无价的"],
      examples: [{"en":"The internship provided valuable work experience.","cn":"这次实习提供了宝贵的工作经验。"}],
      frequency: 92, difficulty: 1, book_id: "cet4"
    },
    {
      id: "w2002", word: "lunch", phonetic_uk: "lʌntʃ", phonetic_us: "lʌntʃ",
      pos: ["n"], meaning: "午餐；午饭", meaning_short: "午餐",
      root: "源自古英语，意为“厚块食物”", derivatives: ["lunches 午餐（复数）","lunched 吃午餐（过去式）"],
      examples: [{"en":"We had a delicious lunch at the new restaurant.","cn":"我们在新餐厅吃了一顿美味的午餐。"}],
      frequency: 0, difficulty: 1, book_id: "cet4"
    },
    {
      id: "w2013", word: "coffee", phonetic_uk: "ˈkɒfi", phonetic_us: "ˈkɔːfi",
      pos: ["n"], meaning: "咖啡", meaning_short: "咖啡",
      root: "源自阿拉伯语 qahwa", derivatives: ["coffees 咖啡（复数）","coffeehouse 咖啡馆"],
      examples: [{"en":"I need a strong coffee to wake up.","cn":"我需要一杯浓咖啡来提神。"}],
      frequency: 0, difficulty: 1, book_id: "cet4"
    },
    {
      id: "w2024", word: "fork", phonetic_uk: "fɔːk", phonetic_us: "fɔːrk",
      pos: ["n"], meaning: "叉子；餐叉", meaning_short: "叉子",
      root: "源自古英语 forca，源自拉丁语 furca", derivatives: ["forks 叉子（复数）","forklift 叉车"],
      examples: [{"en":"He eats with a fork and knife.","cn":"他用叉子和刀吃饭。"}],
      frequency: 0, difficulty: 1, book_id: "cet4"
    },
    {
      id: "w2035", word: "thirsty", phonetic_uk: "ˈθɜːsti", phonetic_us: "ˈθɜːrsti",
      pos: ["adj"], meaning: "口渴的；渴望的", meaning_short: "口渴的",
      root: "源自古英语 thyrstig", derivatives: ["thirstier 更渴（比较级）","thirstily 口渴地"],
      examples: [{"en":"After running, I was very thirsty.","cn":"跑步之后我非常口渴。"}],
      frequency: 0, difficulty: 1, book_id: "cet4"
    },
    {
      id: "w2046", word: "room", phonetic_uk: "ruːm", phonetic_us: "ruːm",
      pos: ["n"], meaning: "房间；空间", meaning_short: "房间",
      root: "源自古英语 rūm", derivatives: ["rooms 房间（复数）","roommate 室友"],
      examples: [{"en":"This room is very bright.","cn":"这个房间很明亮。"}],
      frequency: 0, difficulty: 1, book_id: "cet4"
    },
    {
      id: "w2056", word: "pen", phonetic_uk: "pen", phonetic_us: "pen",
      pos: ["n"], meaning: "钢笔；笔", meaning_short: "钢笔",
      root: "源自拉丁语 penna，意为“羽毛”", derivatives: ["pens 钢笔（复数）","penholder 笔架"],
      examples: [{"en":"May I borrow your pen?","cn":"我可以借用你的钢笔吗？"}],
      frequency: 0, difficulty: 1, book_id: "cet4"
    },
    {
      id: "w2105", word: "abandon", phonetic_uk: "/əˈbændən/", phonetic_us: "/əˈbændən/",
      pos: ["v"], meaning: "v. 放弃；抛弃；遗弃", meaning_short: "放弃",
      root: "a-（去）+ band（束缚）+ -on → 解除束缚 → 放弃", derivatives: ["abandonment n. 放弃；遗弃"],
      examples: [{"en":"He had to abandon the plan because of the storm.","cn":"因为暴风雨，他不得不放弃这个计划。"}],
      frequency: 95, difficulty: 2, book_id: "cet4"
    },
    {
      id: "w2106", word: "ability", phonetic_uk: "/əˈbɪləti/", phonetic_us: "/əˈbɪləti/",
      pos: ["n"], meaning: "n. 能力；才能；本领", meaning_short: "能力",
      root: "abil（能够）+ -ity（名词后缀）→ 能力", derivatives: ["able adj. 能够的","enable v. 使能够"],
      examples: [{"en":"She has the ability to solve complex problems.","cn":"她有解决复杂问题的能力。"}],
      frequency: 92, difficulty: 1, book_id: "cet4"
    },
    {
      id: "w2107", word: "persist", phonetic_uk: "/pəˈsɪst/", phonetic_us: "/pərˈsɪst/",
      pos: ["v"], meaning: "v. 坚持；持续；执意", meaning_short: "坚持",
      root: "per-（贯穿）+ sist（站立）→ 始终站立 → 坚持", derivatives: ["persistence n. 坚持；毅力","persistent adj. 坚持不懈的"],
      examples: [{"en":"If you persist, you will succeed in the end.","cn":"如果你坚持下去，最终会成功。"}],
      frequency: 88, difficulty: 2, book_id: "cet4"
    },
    {
      id: "w007", word: "generate", phonetic_uk: "/ˈdʒenəreɪt/", phonetic_us: "/ˈdʒenəreɪt/",
      pos: ["v"], meaning: "产生，引起；生成", meaning_short: "产生",
      root: "gen (产生)", derivatives: ["generation n. 一代，产生","generator n. 发电机"],
      examples: [{"en":"The wind farm generates enough electricity for 10000 homes.","cn":"这座风力发电场能为 1 万户家庭供电。"}],
      frequency: 88, difficulty: 2, book_id: "cet6"
    },
    {
      id: "w010", word: "maintain", phonetic_uk: "/meɪnˈteɪn/", phonetic_us: "/meɪnˈteɪn/",
      pos: ["v"], meaning: "维持；保养；主张", meaning_short: "维持",
      root: "tain (拿住)", derivatives: ["maintenance n. 维护"],
      examples: [{"en":"It's important to maintain a healthy lifestyle.","cn":"保持健康的生活方式很重要。"}],
      frequency: 85, difficulty: 2, book_id: "cet6"
    },
    {
      id: "w013", word: "participate", phonetic_uk: "/pɑːˈtɪsɪpeɪt/", phonetic_us: "/pɑːrˈtɪsɪpeɪt/",
      pos: ["v"], meaning: "参加，参与", meaning_short: "参与",
      root: "part (部分)", derivatives: ["participation n. 参与","participant n. 参与者"],
      examples: [{"en":"All students are encouraged to participate in the after-school activities.","cn":"鼓励所有学生参加课外活动。"}],
      frequency: 80, difficulty: 2, book_id: "cet6"
    },
    {
      id: "w018", word: "unique", phonetic_uk: "/juˈniːk/", phonetic_us: "/juˈniːk/",
      pos: ["adj"], meaning: "独特的，独一无二的", meaning_short: "独特的",
      root: "uni (一)", derivatives: ["uniqueness n. 独特性"],
      examples: [{"en":"Every snowflake has a unique shape.","cn":"每一片雪花都有独特的形状。"}],
      frequency: 86, difficulty: 2, book_id: "cet6"
    },
    {
      id: "w020", word: "witness", phonetic_uk: "/ˈwɪtnəs/", phonetic_us: "/ˈwɪtnəs/",
      pos: ["n","v"], meaning: "目击者，证人；目击", meaning_short: "目击者",
      root: "wit (知道)", derivatives: ["eyewitness n. 目击者"],
      examples: [{"en":"She witnessed the accident from her window.","cn":"她从窗户目睹了那起事故。"}],
      frequency: 74, difficulty: 2, book_id: "cet6"
    },
    {
      id: "w040", word: "welfare", phonetic_uk: "/ˈwelfeə(r)/", phonetic_us: "/ˈwelfer/",
      pos: ["n"], meaning: "福利；幸福；健康", meaning_short: "福利",
      root: "wel (好) + fare (走)", derivatives: [],
      examples: [{"en":"The government is committed to improving social welfare.","cn":"政府致力于改善社会福利。"}],
      frequency: 73, difficulty: 2, book_id: "cet6"
    },
    {
      id: "w2003", word: "dinner", phonetic_uk: "ˈdɪnə", phonetic_us: "ˈdɪnər",
      pos: ["n"], meaning: "晚餐；正餐", meaning_short: "晚餐",
      root: "源自古法语 disner，意为“用餐”", derivatives: ["dinners 晚餐（复数）","dining 用餐（动名词）"],
      examples: [{"en":"My family has dinner together every evening.","cn":"我们家每晚一起用晚餐。"}],
      frequency: 0, difficulty: 1, book_id: "cet6"
    },
    {
      id: "w2014", word: "sugar", phonetic_uk: "ˈʃʊɡə", phonetic_us: "ˈʃʊɡər",
      pos: ["n"], meaning: "糖；食糖", meaning_short: "糖",
      root: "源自梵语 sharkara", derivatives: ["sugary 含糖的","sugar cane 甘蔗"],
      examples: [{"en":"How much sugar do you want in your tea?","cn":"你的茶里要加多少糖？"}],
      frequency: 0, difficulty: 1, book_id: "cet6"
    },
    {
      id: "w2025", word: "spoon", phonetic_uk: "spuːn", phonetic_us: "spuːn",
      pos: ["n"], meaning: "勺子；匙", meaning_short: "勺子",
      root: "源自古英语 spōn", derivatives: ["spoons 勺子（复数）","spoonful 一匙的量"],
      examples: [{"en":"Stir the soup with a spoon.","cn":"用勺子搅拌汤。"}],
      frequency: 0, difficulty: 1, book_id: "cet6"
    },
    {
      id: "w2036", word: "family", phonetic_uk: "ˈfæməli", phonetic_us: "ˈfæməli",
      pos: ["n"], meaning: "家庭；家人", meaning_short: "家庭",
      root: "源自拉丁语 familia", derivatives: ["families 家庭（复数）","family member 家庭成员"],
      examples: [{"en":"My family lives in a small town.","cn":"我的家人住在一个小镇上。"}],
      frequency: 0, difficulty: 1, book_id: "cet6"
    },
    {
      id: "w2047", word: "kitchen", phonetic_uk: "ˈkɪtʃɪn", phonetic_us: "ˈkɪtʃɪn",
      pos: ["n"], meaning: "厨房", meaning_short: "厨房",
      root: "源自拉丁语 coquina", derivatives: ["kitchens 厨房（复数）","kitchenware 厨房用具"],
      examples: [{"en":"My mother is in the kitchen cooking dinner.","cn":"我妈妈在厨房做晚饭。"}],
      frequency: 0, difficulty: 1, book_id: "cet6"
    },
    {
      id: "w2057", word: "pencil", phonetic_uk: "ˈpensl", phonetic_us: "ˈpensl",
      pos: ["n"], meaning: "铅笔", meaning_short: "铅笔",
      root: "源自拉丁语 penicillus，意为“小刷子”", derivatives: ["pencils 铅笔（复数）","pencil case 铅笔盒"],
      examples: [{"en":"She wrote the notes with a pencil.","cn":"她用铅笔写笔记。"}],
      frequency: 0, difficulty: 1, book_id: "cet6"
    },
    {
      id: "w2066", word: "business", phonetic_uk: "/ˈbɪznəs/", phonetic_us: "/ˈbɪznəs/",
      pos: ["n"], meaning: "商业，生意；企业；事务", meaning_short: "商业；生意",
      root: "古英语bisig（忙碌）+ -ness（名词后缀）", derivatives: ["businessman 商人","busy 忙碌的"],
      examples: [{"en":"She runs a small business.","cn":"她经营一家小企业。"}],
      frequency: 0, difficulty: 1, book_id: "cet6"
    },
    {
      id: "w2075", word: "education", phonetic_uk: "/ˌedʒuˈkeɪʃn/", phonetic_us: "/ˌedʒuˈkeɪʃn/",
      pos: ["n"], meaning: "教育；培养；教育学", meaning_short: "教育",
      root: "拉丁语educare，‘引出、培养’", derivatives: ["educate 教育","educational 教育的"],
      examples: [{"en":"Education is important for everyone.","cn":"教育对每个人都很重要。"}],
      frequency: 0, difficulty: 1, book_id: "cet6"
    },
    {
      id: "w2084", word: "customer", phonetic_uk: "/ˈkʌstəmə(r)/", phonetic_us: "/ˈkʌstəmər/",
      pos: ["n"], meaning: "顾客，客户", meaning_short: "顾客",
      root: "custom（习惯）+ -er，按习惯购买的人", derivatives: ["custom 习俗","customize 定制"],
      examples: [{"en":"The customer is always right.","cn":"顾客总是对的。"}],
      frequency: 0, difficulty: 1, book_id: "cet6"
    },
    {
      id: "w001", word: "accept", phonetic_uk: "/əkˈsept/", phonetic_us: "/əkˈsept/",
      pos: ["v"], meaning: "接受，同意；承认", meaning_short: "接受",
      root: "cap/cept (拿，取)", derivatives: ["acceptance n. 接受","acceptable adj. 可接受的"],
      examples: [{"en":"She accepted the job offer without hesitation.","cn":"她毫不犹豫地接受了这份工作邀请。"}],
      frequency: 98, difficulty: 1, book_id: "daily"
    },
    {
      id: "w002", word: "benefit", phonetic_uk: "/ˈbenɪfɪt/", phonetic_us: "/ˈbenɪfɪt/",
      pos: ["n","v"], meaning: "利益，好处；有益于", meaning_short: "好处",
      root: "bene (好)", derivatives: ["beneficial adj. 有益的"],
      examples: [{"en":"Regular exercise benefits both body and mind.","cn":"经常锻炼有益于身心。"}],
      frequency: 95, difficulty: 1, book_id: "daily"
    },
    {
      id: "w005", word: "essential", phonetic_uk: "/ɪˈsenʃl/", phonetic_us: "/ɪˈsenʃl/",
      pos: ["adj","n"], meaning: "必要的；本质的；必需品", meaning_short: "必要的",
      root: "ess (存在)", derivatives: ["essence n. 本质"],
      examples: [{"en":"Water is essential for all living things.","cn":"水对所有生物都是必不可少的。"}],
      frequency: 90, difficulty: 2, book_id: "daily"
    },
    {
      id: "w009", word: "knowledge", phonetic_uk: "/ˈnɒlɪdʒ/", phonetic_us: "/ˈnɑːlɪdʒ/",
      pos: ["n"], meaning: "知识，学问；了解", meaning_short: "知识",
      root: "gn/know (知道)", derivatives: ["knowledgeable adj. 博学的"],
      examples: [{"en":"Knowledge is power.","cn":"知识就是力量。"}],
      frequency: 99, difficulty: 1, book_id: "daily"
    },
    {
      id: "w2004", word: "water", phonetic_uk: "ˈwɔːtə", phonetic_us: "ˈwɔːtər",
      pos: ["n","v"], meaning: "水；浇水；供水", meaning_short: "水",
      root: "源自原始日耳曼语 watar", derivatives: ["watered 浇水的（过去式）","waterproof 防水的"],
      examples: [{"en":"Drink plenty of water every day.","cn":"每天要喝足够的水。"}],
      frequency: 0, difficulty: 1, book_id: "daily"
    },
    {
      id: "w2015", word: "salt", phonetic_uk: "sɔːlt", phonetic_us: "sɔːlt",
      pos: ["n","v"], meaning: "盐；加盐于", meaning_short: "盐",
      root: "源自古英语 sealt", derivatives: ["salty 咸的","saltwater 盐水"],
      examples: [{"en":"The soup needs more salt.","cn":"这汤需要多加点盐。"}],
      frequency: 0, difficulty: 1, book_id: "daily"
    },
    {
      id: "w2026", word: "plate", phonetic_uk: "pleɪt", phonetic_us: "pleɪt",
      pos: ["n"], meaning: "盘子；碟子", meaning_short: "盘子",
      root: "源自古法语 plate，意为“金属板”", derivatives: ["plates 盘子（复数）","plateful 一盘之量"],
      examples: [{"en":"The waiter put the food on a plate.","cn":"服务员把食物放在盘子里。"}],
      frequency: 0, difficulty: 1, book_id: "daily"
    },
    {
      id: "w2037", word: "mother", phonetic_uk: "ˈmʌðə", phonetic_us: "ˈmʌðər",
      pos: ["n"], meaning: "母亲；妈妈", meaning_short: "母亲",
      root: "源自古英语 mōdor", derivatives: ["motherhood 母性","motherly 慈母般的"],
      examples: [{"en":"My mother cooks very well.","cn":"我妈妈做饭很好。"}],
      frequency: 0, difficulty: 1, book_id: "daily"
    },
    {
      id: "w2048", word: "bedroom", phonetic_uk: "ˈbedruːm", phonetic_us: "ˈbedruːm",
      pos: ["n"], meaning: "卧室", meaning_short: "卧室",
      root: "bed（床）+ room（房间）", derivatives: ["bedrooms 卧室（复数）","bedroom furniture 卧室家具"],
      examples: [{"en":"I sleep in my bedroom at night.","cn":"我晚上在卧室睡觉。"}],
      frequency: 0, difficulty: 1, book_id: "daily"
    },
    {
      id: "w2058", word: "desk", phonetic_uk: "desk", phonetic_us: "desk",
      pos: ["n"], meaning: "书桌；课桌", meaning_short: "书桌",
      root: "源自中世纪拉丁语 desca", derivatives: ["desks 书桌（复数）","desk lamp 台灯"],
      examples: [{"en":"There is a computer on the desk.","cn":"桌上有一台电脑。"}],
      frequency: 0, difficulty: 1, book_id: "daily"
    },
    {
      id: "w2067", word: "project", phonetic_uk: "/ˈprɒdʒekt/", phonetic_us: "/ˈprɑːdʒekt/",
      pos: ["n","v"], meaning: "项目，工程；计划；投射", meaning_short: "项目；计划",
      root: "拉丁语proicere，‘向前抛出’，引申为计划", derivatives: ["projection 投影；预测","projector 投影仪"],
      examples: [{"en":"We are working on a new project.","cn":"我们正在做一个新项目。"}],
      frequency: 0, difficulty: 2, book_id: "daily"
    },
    {
      id: "w2076", word: "university", phonetic_uk: "/ˌjuːnɪˈvɜːsəti/", phonetic_us: "/ˌjuːnɪˈvɜːrsəti/",
      pos: ["n"], meaning: "大学；综合性大学", meaning_short: "大学",
      root: "拉丁语universitas，‘全体、社团’", derivatives: ["universal 普遍的","university student 大学生"],
      examples: [{"en":"She studies at a university.","cn":"她在大学学习。"}],
      frequency: 0, difficulty: 1, book_id: "daily"
    },
    {
      id: "w2085", word: "design", phonetic_uk: "/dɪˈzaɪn/", phonetic_us: "/dɪˈzaɪn/",
      pos: ["n","v"], meaning: "设计；图案；构思", meaning_short: "设计",
      root: "拉丁语designare，‘标记、指定’", derivatives: ["designer 设计师","designing 设计"],
      examples: [{"en":"She designed a new logo.","cn":"她设计了一个新标志。"}],
      frequency: 0, difficulty: 1, book_id: "daily"
    },
    {
      id: "w2093", word: "internship", phonetic_uk: "/ˈɪntɜːnʃɪp/", phonetic_us: "/ˈɪntɜːrnʃɪp/",
      pos: ["n"], meaning: "实习；实习期", meaning_short: "实习",
      root: "intern（实习生）+ -ship（身份）", derivatives: ["intern 实习生","external 外部的"],
      examples: [{"en":"He did an internship at a startup.","cn":"他在一家创业公司实习。"}],
      frequency: 0, difficulty: 2, book_id: "daily"
    },
    {
      id: "w2100", word: "society", phonetic_uk: "/səˈsaɪəti/", phonetic_us: "/səˈsaɪəti/",
      pos: ["n"], meaning: "社会；社团；交往", meaning_short: "社会",
      root: "拉丁语societas，‘伙伴关系’", derivatives: ["social 社会的","sociology 社会学"],
      examples: [{"en":"We live in a modern society.","cn":"我们生活在现代社会。"}],
      frequency: 0, difficulty: 2, book_id: "daily"
    },
    {
      id: "gk001", word: "accept", phonetic_uk: "/əkˈsept/", phonetic_us: "/əkˈsept/",
      pos: ["v"], meaning: "接受，同意；承认", meaning_short: "接受",
      root: "cap/cept (拿，取)", derivatives: ["acceptance n. 接受","acceptable adj. 可接受的"],
      examples: [{"en":"She accepted the job offer without hesitation.","cn":"她毫不犹豫地接受了这份工作邀请。"}],
      frequency: 98, difficulty: 1, book_id: "gaokao"
    },
    {
      id: "gk002", word: "benefit", phonetic_uk: "/ˈbenɪfɪt/", phonetic_us: "/ˈbenɪfɪt/",
      pos: ["n","v"], meaning: "利益，好处；有益于", meaning_short: "好处",
      root: "bene (好)", derivatives: ["beneficial adj. 有益的"],
      examples: [{"en":"Regular exercise benefits both body and mind.","cn":"经常锻炼有益于身心。"}],
      frequency: 95, difficulty: 1, book_id: "gaokao"
    },
    {
      id: "gk003", word: "candidate", phonetic_uk: "/ˈkændɪdət/", phonetic_us: "/ˈkændɪdət/",
      pos: ["n"], meaning: "候选人；应试者", meaning_short: "候选人",
      root: "cand (白，光亮)", derivatives: ["candidacy n. 候选资格"],
      examples: [{"en":"There are three candidates for the position.","cn":"这个职位有三名候选人。"}],
      frequency: 82, difficulty: 2, book_id: "gaokao"
    },
    {
      id: "gk005", word: "essential", phonetic_uk: "/ɪˈsenʃl/", phonetic_us: "/ɪˈsenʃl/",
      pos: ["adj","n"], meaning: "必要的；本质的；必需品", meaning_short: "必要的",
      root: "ess (存在)", derivatives: ["essence n. 本质"],
      examples: [{"en":"Water is essential for all living things.","cn":"水对所有生物都是必不可少的。"}],
      frequency: 90, difficulty: 2, book_id: "gaokao"
    },
    {
      id: "gk009", word: "knowledge", phonetic_uk: "/ˈnɒlɪdʒ/", phonetic_us: "/ˈnɑːlɪdʒ/",
      pos: ["n"], meaning: "知识，学问；了解", meaning_short: "知识",
      root: "gn/know (知道)", derivatives: ["knowledgeable adj. 博学的"],
      examples: [{"en":"Knowledge is power.","cn":"知识就是力量。"}],
      frequency: 99, difficulty: 1, book_id: "gaokao"
    },
    {
      id: "w2005", word: "milk", phonetic_uk: "mɪlk", phonetic_us: "mɪlk",
      pos: ["n","v"], meaning: "牛奶；挤奶", meaning_short: "牛奶",
      root: "源自古英语 meolc", derivatives: ["milky 牛奶的；乳白的","milked 挤奶（过去式）"],
      examples: [{"en":"She drinks a glass of milk before bed.","cn":"她睡前喝一杯牛奶。"}],
      frequency: 0, difficulty: 1, book_id: "gaokao"
    },
    {
      id: "w2016", word: "meat", phonetic_uk: "miːt", phonetic_us: "miːt",
      pos: ["n"], meaning: "肉；肉类", meaning_short: "肉",
      root: "源自古英语 mete，意为“食物”", derivatives: ["meaty 肉多的","meatball 肉丸"],
      examples: [{"en":"I don't eat meat on Fridays.","cn":"我星期五不吃肉。"}],
      frequency: 0, difficulty: 1, book_id: "gaokao"
    },
    {
      id: "w2027", word: "bowl", phonetic_uk: "bəʊl", phonetic_us: "boʊl",
      pos: ["n"], meaning: "碗；钵", meaning_short: "碗",
      root: "源自古英语 bolla", derivatives: ["bowls 碗（复数）","bowlful 一碗之量"],
      examples: [{"en":"He ate a bowl of rice.","cn":"他吃了一碗米饭。"}],
      frequency: 0, difficulty: 1, book_id: "gaokao"
    },
    {
      id: "w2038", word: "father", phonetic_uk: "ˈfɑːðə", phonetic_us: "ˈfɑːðər",
      pos: ["n"], meaning: "父亲；爸爸", meaning_short: "父亲",
      root: "源自古英语 fæder", derivatives: ["fatherhood 父性","fatherly 慈父般的"],
      examples: [{"en":"His father works in a bank.","cn":"他父亲在一家银行工作。"}],
      frequency: 0, difficulty: 1, book_id: "gaokao"
    },
    {
      id: "w2049", word: "bathroom", phonetic_uk: "ˈbɑːθruːm", phonetic_us: "ˈbæθruːm",
      pos: ["n"], meaning: "浴室；卫生间", meaning_short: "卫生间",
      root: "bath（浴）+ room（房间）", derivatives: ["bathrooms 卫生间（复数）","bathroom mirror 浴室镜子"],
      examples: [{"en":"He is in the bathroom taking a shower.","cn":"他在浴室洗澡。"}],
      frequency: 0, difficulty: 1, book_id: "gaokao"
    },
    {
      id: "w2059", word: "chair", phonetic_uk: "tʃeə", phonetic_us: "tʃer",
      pos: ["n"], meaning: "椅子", meaning_short: "椅子",
      root: "源自拉丁语 cathedra", derivatives: ["chairs 椅子（复数）","armchair 扶手椅"],
      examples: [{"en":"Please sit on the chair.","cn":"请坐在椅子上。"}],
      frequency: 0, difficulty: 1, book_id: "gaokao"
    },
    {
      id: "w2068", word: "team", phonetic_uk: "/tiːm/", phonetic_us: "/tiːm/",
      pos: ["n","v"], meaning: "团队，队伍；合作", meaning_short: "团队",
      root: "古英语team，‘一组拉车的牲畜’，后指一组人", derivatives: ["teammate 队友","teamwork 团队合作"],
      examples: [{"en":"Our team won the match.","cn":"我们队赢了比赛。"}],
      frequency: 0, difficulty: 1, book_id: "gaokao"
    },
    {
      id: "w2077", word: "exam", phonetic_uk: "/ɪɡˈzæm/", phonetic_us: "/ɪɡˈzæm/",
      pos: ["n"], meaning: "考试；检查", meaning_short: "考试",
      root: "examination的缩写，源自拉丁语examinare", derivatives: ["examine 检查","examination 考试"],
      examples: [{"en":"I have an exam tomorrow.","cn":"我明天有考试。"}],
      frequency: 0, difficulty: 1, book_id: "gaokao"
    },
    {
      id: "w2086", word: "engineer", phonetic_uk: "/ˌendʒɪˈnɪə(r)/", phonetic_us: "/ˌendʒɪˈnɪr/",
      pos: ["n","v"], meaning: "工程师；设计，建造", meaning_short: "工程师",
      root: "拉丁语ingenium，‘才智、创造’", derivatives: ["engineering 工程学","engine 发动机"],
      examples: [{"en":"He is a software engineer.","cn":"他是一名软件工程师。"}],
      frequency: 0, difficulty: 2, book_id: "gaokao"
    },
    {
      id: "w2094", word: "training", phonetic_uk: "/ˈtreɪnɪŋ/", phonetic_us: "/ˈtreɪnɪŋ/",
      pos: ["n"], meaning: "训练；培训", meaning_short: "培训",
      root: "train（训练）+ -ing", derivatives: ["train 训练；火车","trainer 教练"],
      examples: [{"en":"The training lasts three days.","cn":"培训持续三天。"}],
      frequency: 0, difficulty: 1, book_id: "gaokao"
    },
    {
      id: "gre003", word: "candidate", phonetic_uk: "/ˈkændɪdət/", phonetic_us: "/ˈkændɪdət/",
      pos: ["n"], meaning: "候选人；应试者", meaning_short: "候选人",
      root: "cand (白，光亮)", derivatives: ["candidacy n. 候选资格"],
      examples: [{"en":"There are three candidates for the position.","cn":"这个职位有三名候选人。"}],
      frequency: 82, difficulty: 2, book_id: "gre"
    },
    {
      id: "gre006", word: "fundamental", phonetic_uk: "/ˌfʌndəˈmentl/", phonetic_us: "/ˌfʌndəˈmentl/",
      pos: ["adj","n"], meaning: "基本的，根本的；基本原则", meaning_short: "根本的",
      root: "fund (底，基础)", derivatives: ["fundamentally adv. 根本地"],
      examples: [{"en":"There is a fundamental difference between the two theories.","cn":"这两种理论之间存在根本差异。"}],
      frequency: 78, difficulty: 3, book_id: "gre"
    },
    {
      id: "gre008", word: "implement", phonetic_uk: "/ˈɪmplɪment/", phonetic_us: "/ˈɪmplɪment/",
      pos: ["v","n"], meaning: "实施，执行；工具", meaning_short: "实施",
      root: "ple (满)", derivatives: ["implementation n. 实施"],
      examples: [{"en":"The company will implement new policies next month.","cn":"公司下个月将实施新政策。"}],
      frequency: 70, difficulty: 3, book_id: "gre"
    },
    {
      id: "gre021", word: "abstract", phonetic_uk: "/ˈæbstrækt/", phonetic_us: "/ˈæbstrækt/",
      pos: ["adj","n","v"], meaning: "抽象的；摘要；提取", meaning_short: "抽象的",
      root: "tract (拉)", derivatives: ["abstraction n. 抽象"],
      examples: [{"en":"The concept is too abstract for children to understand.","cn":"这个概念太抽象，孩子们无法理解。"}],
      frequency: 68, difficulty: 3, book_id: "gre"
    },
    {
      id: "gre023", word: "compile", phonetic_uk: "/kəmˈpaɪl/", phonetic_us: "/kəmˈpaɪl/",
      pos: ["v"], meaning: "汇编，编纂；编译", meaning_short: "汇编",
      root: "pile (堆)", derivatives: ["compilation n. 汇编","compiler n. 编译器"],
      examples: [{"en":"Scientists compiled data from over 100 studies.","cn":"科学家汇编了 100 多项研究的数据。"}],
      frequency: 58, difficulty: 3, book_id: "gre"
    },
    {
      id: "w2006", word: "bread", phonetic_uk: "bred", phonetic_us: "bred",
      pos: ["n"], meaning: "面包；食物", meaning_short: "面包",
      root: "源自古英语 brēad", derivatives: ["breads 面包（复数）","breadcrumb 面包屑"],
      examples: [{"en":"I bought a loaf of bread from the bakery.","cn":"我从面包店买了一条面包。"}],
      frequency: 0, difficulty: 1, book_id: "gre"
    },
    {
      id: "w2017", word: "vegetable", phonetic_uk: "ˈvedʒtəbl", phonetic_us: "ˈvedʒtəbl",
      pos: ["n"], meaning: "蔬菜", meaning_short: "蔬菜",
      root: "源自拉丁语 vegetabilis，意为“有生命的”", derivatives: ["vegetables 蔬菜（复数）","vegetarian 素食者"],
      examples: [{"en":"You should eat more vegetables every day.","cn":"你每天应该多吃蔬菜。"}],
      frequency: 0, difficulty: 1, book_id: "gre"
    },
    {
      id: "w2028", word: "cup", phonetic_uk: "kʌp", phonetic_us: "kʌp",
      pos: ["n"], meaning: "杯子；茶杯", meaning_short: "杯子",
      root: "源自古英语 cuppe", derivatives: ["cups 杯子（复数）","cupful 一杯之量"],
      examples: [{"en":"May I have a cup of coffee?","cn":"我可以来一杯咖啡吗？"}],
      frequency: 0, difficulty: 1, book_id: "gre"
    },
    {
      id: "w2039", word: "parent", phonetic_uk: "ˈpeərənt", phonetic_us: "ˈperənt",
      pos: ["n"], meaning: "父/母；家长", meaning_short: "父母",
      root: "源自拉丁语 parēns，意为“生育者”", derivatives: ["parents 父母（复数）","parental 父母的"],
      examples: [{"en":"Both my parents are teachers.","cn":"我父母都是教师。"}],
      frequency: 0, difficulty: 1, book_id: "gre"
    },
    {
      id: "w2050", word: "school", phonetic_uk: "skuːl", phonetic_us: "skuːl",
      pos: ["n"], meaning: "学校；上学", meaning_short: "学校",
      root: "源自希腊语 skholē，意为“闲暇”", derivatives: ["schools 学校（复数）","schoolbag 书包"],
      examples: [{"en":"The children go to school by bus.","cn":"孩子们坐公交车上学。"}],
      frequency: 0, difficulty: 1, book_id: "gre"
    },
    {
      id: "w2060", word: "blackboard", phonetic_uk: "ˈblækbɔːd", phonetic_us: "ˈblækbɔːrd",
      pos: ["n"], meaning: "黑板", meaning_short: "黑板",
      root: "black（黑色）+ board（板）", derivatives: ["blackboards 黑板（复数）","blackboard eraser 黑板擦"],
      examples: [{"en":"The teacher wrote on the blackboard.","cn":"老师写在黑板上。"}],
      frequency: 0, difficulty: 1, book_id: "gre"
    },
    {
      id: "w2069", word: "meeting", phonetic_uk: "/ˈmiːtɪŋ/", phonetic_us: "/ˈmiːtɪŋ/",
      pos: ["n"], meaning: "会议，集会；会面", meaning_short: "会议",
      root: "来自meet（遇见）+ -ing", derivatives: ["meet 遇见","meeting room 会议室"],
      examples: [{"en":"We have a meeting at 10 o'clock.","cn":"我们十点开会。"}],
      frequency: 0, difficulty: 1, book_id: "gre"
    },
    {
      id: "w2078", word: "career", phonetic_uk: "/kəˈrɪə(r)/", phonetic_us: "/kəˈrɪr/",
      pos: ["n"], meaning: "职业，生涯；事业", meaning_short: "职业；生涯",
      root: "法语carrière，‘道路’，引申为职业生涯", derivatives: ["careerist 野心家","career-oriented 以事业为导向的"],
      examples: [{"en":"She has a successful career in law.","cn":"她在法律界有成功的事业。"}],
      frequency: 0, difficulty: 2, book_id: "gre"
    },
    {
      id: "w2087", word: "research", phonetic_uk: "/rɪˈsɜːtʃ/", phonetic_us: "/rɪˈsɜːrtʃ/",
      pos: ["n","v"], meaning: "研究，调查", meaning_short: "研究",
      root: "古法语recercher，‘再寻找’", derivatives: ["researcher 研究员","researchable 可研究的"],
      examples: [{"en":"She is doing research on climate.","cn":"她正在做气候研究。"}],
      frequency: 0, difficulty: 2, book_id: "gre"
    },
    {
      id: "w2095", word: "language", phonetic_uk: "/ˈlæŋɡwɪdʒ/", phonetic_us: "/ˈlæŋɡwɪdʒ/",
      pos: ["n"], meaning: "语言；单词；措辞", meaning_short: "语言",
      root: "拉丁语lingua，‘舌头、语言’", derivatives: ["linguistic 语言的","language learner 语言学习者"],
      examples: [{"en":"English is a global language.","cn":"英语是一种全球语言。"}],
      frequency: 0, difficulty: 1, book_id: "gre"
    },
    {
      id: "w022", word: "benchmark", phonetic_uk: "/ˈbentʃmɑːk/", phonetic_us: "/ˈbentʃmɑːrk/",
      pos: ["n","v"], meaning: "基准，标杆；以...为基准", meaning_short: "基准",
      root: "bench + mark", derivatives: [],
      examples: [{"en":"This product sets a new benchmark for quality.","cn":"这款产品树立了新的质量标杆。"}],
      frequency: 55, difficulty: 3, book_id: "ielts"
    },
    {
      id: "w024", word: "database", phonetic_uk: "/ˈdeɪtəbeɪs/", phonetic_us: "/ˈdeɪtəbeɪs/",
      pos: ["n"], meaning: "数据库", meaning_short: "数据库",
      root: "data + base", derivatives: [],
      examples: [{"en":"All user information is stored in a secure database.","cn":"所有用户信息都存储在安全的数据库中。"}],
      frequency: 62, difficulty: 2, book_id: "ielts"
    },
    {
      id: "w028", word: "incentive", phonetic_uk: "/ɪnˈsentɪv/", phonetic_us: "/ɪnˈsentɪv/",
      pos: ["n"], meaning: "激励，刺激；诱因", meaning_short: "激励",
      root: "cent (唱)", derivatives: [],
      examples: [{"en":"The company offers bonuses as an incentive to work harder.","cn":"公司提供奖金作为努力工作的激励。"}],
      frequency: 60, difficulty: 3, book_id: "ielts"
    },
    {
      id: "w032", word: "optimize", phonetic_uk: "/ˈɒptɪmaɪz/", phonetic_us: "/ˈɑːptɪmaɪz/",
      pos: ["v"], meaning: "优化；使最优化", meaning_short: "优化",
      root: "opt (最好)", derivatives: ["optimization n. 优化","optimal adj. 最优的"],
      examples: [{"en":"We need to optimize our website for mobile users.","cn":"我们需要为移动用户优化我们的网站。"}],
      frequency: 63, difficulty: 2, book_id: "ielts"
    },
    {
      id: "w034", word: "query", phonetic_uk: "/ˈkwɪəri/", phonetic_us: "/ˈkwɪri/",
      pos: ["n","v"], meaning: "查询；疑问；询问", meaning_short: "查询",
      root: "quer (询问)", derivatives: [],
      examples: [{"en":"Users can query the database in real time.","cn":"用户可以实时查询数据库。"}],
      frequency: 57, difficulty: 2, book_id: "ielts"
    },
    {
      id: "w037", word: "transition", phonetic_uk: "/trænˈzɪʃn/", phonetic_us: "/trænˈzɪʃn/",
      pos: ["n","v"], meaning: "过渡；转变", meaning_short: "过渡",
      root: "trans (穿过)", derivatives: ["transitional adj. 过渡的"],
      examples: [{"en":"The transition from school to work can be challenging.","cn":"从学校到职场的过渡可能很有挑战性。"}],
      frequency: 69, difficulty: 3, book_id: "ielts"
    },
    {
      id: "w2007", word: "rice", phonetic_uk: "raɪs", phonetic_us: "raɪs",
      pos: ["n"], meaning: "米饭；稻米", meaning_short: "米饭",
      root: "源自古法语 ris", derivatives: ["rices 稻米（复数）","ricefield 稻田"],
      examples: [{"en":"We eat rice almost every day.","cn":"我们几乎每天都吃米饭。"}],
      frequency: 0, difficulty: 1, book_id: "ielts"
    },
    {
      id: "w2018", word: "fruit", phonetic_uk: "fruːt", phonetic_us: "fruːt",
      pos: ["n"], meaning: "水果；果实", meaning_short: "水果",
      root: "源自拉丁语 fructus", derivatives: ["fruits 水果（复数）","fruitful 富有成效的"],
      examples: [{"en":"She buys fresh fruit from the market.","cn":"她从市场买新鲜水果。"}],
      frequency: 0, difficulty: 1, book_id: "ielts"
    },
    {
      id: "w2029", word: "glass", phonetic_uk: "ɡlɑːs", phonetic_us: "ɡlæs",
      pos: ["n"], meaning: "玻璃；玻璃杯", meaning_short: "玻璃杯",
      root: "源自古英语 glæs", derivatives: ["glasses 玻璃杯；眼镜","glass bottle 玻璃瓶"],
      examples: [{"en":"She drank a glass of water.","cn":"她喝了一杯水。"}],
      frequency: 0, difficulty: 1, book_id: "ielts"
    },
    {
      id: "w2040", word: "brother", phonetic_uk: "ˈbrʌðə", phonetic_us: "ˈbrʌðər",
      pos: ["n"], meaning: "兄弟；哥哥；弟弟", meaning_short: "兄弟",
      root: "源自古英语 brōthor", derivatives: ["brothers 兄弟（复数）","brotherhood 兄弟情谊"],
      examples: [{"en":"I have two brothers and one sister.","cn":"我有两个兄弟和一个姐妹。"}],
      frequency: 0, difficulty: 1, book_id: "ielts"
    },
    {
      id: "w2051", word: "teacher", phonetic_uk: "ˈtiːtʃə", phonetic_us: "ˈtiːtʃər",
      pos: ["n"], meaning: "教师；老师", meaning_short: "老师",
      root: "teach（教）+ -er（表人）", derivatives: ["teachers 教师（复数）","teacher's desk 讲台"],
      examples: [{"en":"Our English teacher is very kind.","cn":"我们的英语老师非常和蔼。"}],
      frequency: 0, difficulty: 1, book_id: "ielts"
    },
    {
      id: "w2061", word: "study", phonetic_uk: "/ˈstʌdi/", phonetic_us: "/ˈstʌdi/",
      pos: ["v","n"], meaning: "学习，研究；书房", meaning_short: "学习；研究",
      root: "源自拉丁语studium，意为‘热忱、钻研’", derivatives: ["student 学生","studious 好学的"],
      examples: [{"en":"She studies English every day.","cn":"她每天学习英语。"}],
      frequency: 0, difficulty: 1, book_id: "ielts"
    },
    {
      id: "w2070", word: "email", phonetic_uk: "/ˈiːmeɪl/", phonetic_us: "/ˈiːmeɪl/",
      pos: ["n","v"], meaning: "电子邮件；给…发电子邮件", meaning_short: "电子邮件",
      root: "electronic（电子）+ mail（邮件）的缩写", derivatives: ["e-mail 电子邮件","mail 邮件"],
      examples: [{"en":"Please send me an email.","cn":"请给我发一封电子邮件。"}],
      frequency: 0, difficulty: 1, book_id: "ielts"
    },
    {
      id: "w2079", word: "manager", phonetic_uk: "/ˈmænɪdʒə(r)/", phonetic_us: "/ˈmænɪdʒər/",
      pos: ["n"], meaning: "经理；管理人员；经纪人", meaning_short: "经理",
      root: "manage（管理）+ -er（人）", derivatives: ["management 管理","manageable 可管理的"],
      examples: [{"en":"The manager is in a meeting.","cn":"经理正在开会。"}],
      frequency: 0, difficulty: 1, book_id: "ielts"
    },
    {
      id: "w2088", word: "report", phonetic_uk: "/rɪˈpɔːt/", phonetic_us: "/rɪˈpɔːrt/",
      pos: ["n","v"], meaning: "报告；报道；汇报", meaning_short: "报告",
      root: "拉丁语reportare，‘带回’", derivatives: ["reporter 记者","reportedly 据报道"],
      examples: [{"en":"Please write a report on sales.","cn":"请写一份销售报告。"}],
      frequency: 0, difficulty: 1, book_id: "ielts"
    },
    {
      id: "w023", word: "compile", phonetic_uk: "/kəmˈpaɪl/", phonetic_us: "/kəmˈpaɪl/",
      pos: ["v"], meaning: "汇编，编纂；编译", meaning_short: "汇编",
      root: "pile (堆)", derivatives: ["compilation n. 汇编","compiler n. 编译器"],
      examples: [{"en":"Scientists compiled data from over 100 studies.","cn":"科学家汇编了 100 多项研究的数据。"}],
      frequency: 58, difficulty: 3, book_id: "kaoyan"
    },
    {
      id: "w025", word: "explicit", phonetic_uk: "/ɪkˈsplɪsɪt/", phonetic_us: "/ɪkˈsplɪsɪt/",
      pos: ["adj"], meaning: "明确的，清楚的；直言的", meaning_short: "明确的",
      root: "plic (折叠)", derivatives: ["explicitly adv. 明确地","implicit adj. 含蓄的"],
      examples: [{"en":"The instructions were not explicit enough.","cn":"说明不够明确。"}],
      frequency: 65, difficulty: 3, book_id: "kaoyan"
    },
    {
      id: "w026", word: "framework", phonetic_uk: "/ˈfreɪmwɜːk/", phonetic_us: "/ˈfreɪmwɜːrk/",
      pos: ["n"], meaning: "框架，结构；基准体系", meaning_short: "框架",
      root: "frame + work", derivatives: [],
      examples: [{"en":"We need to establish a legal framework for data protection.","cn":"我们需要建立数据保护的法律框架。"}],
      frequency: 72, difficulty: 3, book_id: "kaoyan"
    },
    {
      id: "w027", word: "genuine", phonetic_uk: "/ˈdʒenjuɪn/", phonetic_us: "/ˈdʒenjuɪn/",
      pos: ["adj"], meaning: "真正的，真诚的；非伪造的", meaning_short: "真正的",
      root: "gen (产生)", derivatives: ["genuinely adv. 真诚地"],
      examples: [{"en":"She showed genuine concern for her students.","cn":"她对学生表现出真诚的关心。"}],
      frequency: 71, difficulty: 2, book_id: "kaoyan"
    },
    {
      id: "w030", word: "methodology", phonetic_uk: "/ˌmeθəˈdɒlədʒi/", phonetic_us: "/ˌmeθəˈdɑːlədʒi/",
      pos: ["n"], meaning: "方法论；研究方法", meaning_short: "方法论",
      root: "method + logy", derivatives: ["methodological adj. 方法论的"],
      examples: [{"en":"The methodology used in this study is sound.","cn":"这项研究使用的方法论是可靠的。"}],
      frequency: 52, difficulty: 4, book_id: "kaoyan"
    },
    {
      id: "w033", word: "paradigm", phonetic_uk: "/ˈpærədaɪm/", phonetic_us: "/ˈpærədaɪm/",
      pos: ["n"], meaning: "范式，典范；思维模式", meaning_short: "范式",
      root: "para (旁边) + digm (显示)", derivatives: ["paradigmatic adj. 范式的"],
      examples: [{"en":"The discovery led to a paradigm shift in physics.","cn":"这一发现导致了物理学的范式转变。"}],
      frequency: 45, difficulty: 4, book_id: "kaoyan"
    },
    {
      id: "w035", word: "rigorous", phonetic_uk: "/ˈrɪɡərəs/", phonetic_us: "/ˈrɪɡərəs/",
      pos: ["adj"], meaning: "严格的，严谨的；严密的", meaning_short: "严谨的",
      root: "rig (直)", derivatives: ["rigor n. 严格","rigorously adv. 严格地"],
      examples: [{"en":"Scientists follow rigorous methods to ensure accuracy.","cn":"科学家遵循严谨的方法以确保准确性。"}],
      frequency: 54, difficulty: 3, book_id: "kaoyan"
    },
    {
      id: "w036", word: "synthesize", phonetic_uk: "/ˈsɪnθəsaɪz/", phonetic_us: "/ˈsɪnθəsaɪz/",
      pos: ["v"], meaning: "合成；综合", meaning_short: "合成",
      root: "syn (一起) + thes (放置)", derivatives: ["synthesis n. 合成","synthetic adj. 合成的"],
      examples: [{"en":"The chemist synthesized a new compound.","cn":"化学家合成了一种新化合物。"}],
      frequency: 42, difficulty: 4, book_id: "kaoyan"
    },
    {
      id: "w038", word: "undertake", phonetic_uk: "/ˌʌndəˈteɪk/", phonetic_us: "/ˌʌndərˈteɪk/",
      pos: ["v"], meaning: "承担；从事；承诺", meaning_short: "承担",
      root: "under + take", derivatives: ["undertaking n. 事业，承诺"],
      examples: [{"en":"He undertook the responsibility of leading the team.","cn":"他承担了带领团队的责任。"}],
      frequency: 64, difficulty: 3, book_id: "kaoyan"
    },
    {
      id: "w039", word: "validate", phonetic_uk: "/ˈvælɪdeɪt/", phonetic_us: "/ˈvælɪdeɪt/",
      pos: ["v"], meaning: "验证；使有效；认可", meaning_short: "验证",
      root: "val (价值)", derivatives: ["validation n. 验证","invalid adj. 无效的"],
      examples: [{"en":"Experiments are needed to validate the hypothesis.","cn":"需要实验来验证这一假设。"}],
      frequency: 59, difficulty: 3, book_id: "kaoyan"
    },
    {
      id: "w041", word: "yield", phonetic_uk: "/jiːld/", phonetic_us: "/jiːld/",
      pos: ["v","n"], meaning: "产生；屈服；产量", meaning_short: "产生",
      root: "yield (支付)", derivatives: [],
      examples: [{"en":"The investment yielded a high return.","cn":"这项投资产生了高回报。"}],
      frequency: 67, difficulty: 2, book_id: "kaoyan"
    },
    {
      id: "w2008", word: "egg", phonetic_uk: "eɡ", phonetic_us: "eɡ",
      pos: ["n"], meaning: "鸡蛋；卵", meaning_short: "鸡蛋",
      root: "源自古诺尔斯语 egg", derivatives: ["eggs 鸡蛋（复数）","egghead 书呆子"],
      examples: [{"en":"He fried two eggs for breakfast.","cn":"他煎了两个鸡蛋当早餐。"}],
      frequency: 0, difficulty: 1, book_id: "kaoyan"
    },
    {
      id: "w2019", word: "juice", phonetic_uk: "dʒuːs", phonetic_us: "dʒuːs",
      pos: ["n"], meaning: "果汁；果汁饮料", meaning_short: "果汁",
      root: "源自古法语 jus", derivatives: ["juices 果汁（复数）","juicy 多汁的"],
      examples: [{"en":"I prefer orange juice to apple juice.","cn":"比起苹果汁，我更喜欢橙汁。"}],
      frequency: 0, difficulty: 1, book_id: "kaoyan"
    },
    {
      id: "w2030", word: "bottle", phonetic_uk: "ˈbɒtl", phonetic_us: "ˈbɑːtl",
      pos: ["n"], meaning: "瓶子", meaning_short: "瓶子",
      root: "源自拉丁语 butticula", derivatives: ["bottles 瓶子（复数）","bottled 瓶装的"],
      examples: [{"en":"This bottle is full of milk.","cn":"这个瓶子装满了牛奶。"}],
      frequency: 0, difficulty: 1, book_id: "kaoyan"
    },
    {
      id: "w2041", word: "sister", phonetic_uk: "ˈsɪstə", phonetic_us: "ˈsɪstər",
      pos: ["n"], meaning: "姐妹；姐姐；妹妹", meaning_short: "姐妹",
      root: "源自古英语 sweostor", derivatives: ["sisters 姐妹（复数）","sisterhood 姐妹情谊"],
      examples: [{"en":"My sister is younger than me.","cn":"我妹妹比我小。"}],
      frequency: 0, difficulty: 1, book_id: "kaoyan"
    },
    {
      id: "t4003", word: "candidate", phonetic_uk: "/ˈkændɪdət/", phonetic_us: "/ˈkændɪdət/",
      pos: ["n"], meaning: "候选人；应试者", meaning_short: "候选人",
      root: "cand (白，光亮)", derivatives: ["candidacy n. 候选资格"],
      examples: [{"en":"There are three candidates for the position.","cn":"这个职位有三名候选人。"}],
      frequency: 82, difficulty: 2, book_id: "tem4"
    },
    {
      id: "t4006", word: "fundamental", phonetic_uk: "/ˌfʌndəˈmentl/", phonetic_us: "/ˌfʌndəˈmentl/",
      pos: ["adj","n"], meaning: "基本的，根本的；基本原则", meaning_short: "根本的",
      root: "fund (底，基础)", derivatives: ["fundamentally adv. 根本地"],
      examples: [{"en":"There is a fundamental difference between the two theories.","cn":"这两种理论之间存在根本差异。"}],
      frequency: 78, difficulty: 3, book_id: "tem4"
    },
    {
      id: "t4008", word: "implement", phonetic_uk: "/ˈɪmplɪment/", phonetic_us: "/ˈɪmplɪment/",
      pos: ["v","n"], meaning: "实施，执行；工具", meaning_short: "实施",
      root: "ple (满)", derivatives: ["implementation n. 实施"],
      examples: [{"en":"The company will implement new policies next month.","cn":"公司下个月将实施新政策。"}],
      frequency: 70, difficulty: 3, book_id: "tem4"
    },
    {
      id: "t4021", word: "abstract", phonetic_uk: "/ˈæbstrækt/", phonetic_us: "/ˈæbstrækt/",
      pos: ["adj","n","v"], meaning: "抽象的；摘要；提取", meaning_short: "抽象的",
      root: "tract (拉)", derivatives: ["abstraction n. 抽象"],
      examples: [{"en":"The concept is too abstract for children to understand.","cn":"这个概念太抽象，孩子们无法理解。"}],
      frequency: 68, difficulty: 3, book_id: "tem4"
    },
    {
      id: "t4023", word: "compile", phonetic_uk: "/kəmˈpaɪl/", phonetic_us: "/kəmˈpaɪl/",
      pos: ["v"], meaning: "汇编，编纂；编译", meaning_short: "汇编",
      root: "pile (堆)", derivatives: ["compilation n. 汇编","compiler n. 编译器"],
      examples: [{"en":"Scientists compiled data from over 100 studies.","cn":"科学家汇编了 100 多项研究的数据。"}],
      frequency: 58, difficulty: 3, book_id: "tem4"
    },
    {
      id: "w2009", word: "apple", phonetic_uk: "ˈæpl", phonetic_us: "ˈæpl",
      pos: ["n"], meaning: "苹果", meaning_short: "苹果",
      root: "源自古英语 æppel", derivatives: ["apples 苹果（复数）","apple juice 苹果汁"],
      examples: [{"en":"An apple a day keeps the doctor away.","cn":"一天一苹果，医生远离我。"}],
      frequency: 0, difficulty: 1, book_id: "tem4"
    },
    {
      id: "w2020", word: "candy", phonetic_uk: "ˈkændi", phonetic_us: "ˈkændi",
      pos: ["n"], meaning: "糖果", meaning_short: "糖果",
      root: "源自阿拉伯语 qandi，意为“用糖蜜的”", derivatives: ["candies 糖果（复数）","candy store 糖果店"],
      examples: [{"en":"The kids love eating candy.","cn":"孩子们喜欢吃糖果。"}],
      frequency: 0, difficulty: 1, book_id: "tem4"
    },
    {
      id: "w2031", word: "restaurant", phonetic_uk: "ˈrestrɒnt", phonetic_us: "ˈrestərɑːnt",
      pos: ["n"], meaning: "餐馆；饭店", meaning_short: "餐馆",
      root: "源自法语 restaurant，原意为“恢复体力的食物”", derivatives: ["restaurants 餐馆（复数）","restaurateur 餐馆老板"],
      examples: [{"en":"We had dinner at a Chinese restaurant.","cn":"我们在一家中国餐馆吃了晚餐。"}],
      frequency: 0, difficulty: 1, book_id: "tem4"
    },
    {
      id: "w2042", word: "baby", phonetic_uk: "ˈbeɪbi", phonetic_us: "ˈbeɪbi",
      pos: ["n"], meaning: "婴儿；宝贝", meaning_short: "婴儿",
      root: "可能源自 babys，模仿婴儿发音", derivatives: ["babies 婴儿（复数）","babyhood 婴儿期"],
      examples: [{"en":"The baby is crying.","cn":"婴儿在哭。"}],
      frequency: 0, difficulty: 1, book_id: "tem4"
    },
    {
      id: "w2052", word: "student", phonetic_uk: "ˈstjuːdnt", phonetic_us: "ˈstuːdnt",
      pos: ["n"], meaning: "学生；学员", meaning_short: "学生",
      root: "源自拉丁语 studēre，意为“学习”", derivatives: ["students 学生（复数）","student body 全体学生"],
      examples: [{"en":"She is a diligent student.","cn":"她是一个勤奋的学生。"}],
      frequency: 0, difficulty: 1, book_id: "tem4"
    },
    {
      id: "w2062", word: "learn", phonetic_uk: "/lɜːn/", phonetic_us: "/lɜːrn/",
      pos: ["v"], meaning: "学习，学会；得知", meaning_short: "学习；得知",
      root: "古英语leornian，与‘足迹’相关，引申为通过学习获取知识", derivatives: ["learner 学习者","learning 学习"],
      examples: [{"en":"We learn from our mistakes.","cn":"我们从错误中学习。"}],
      frequency: 0, difficulty: 1, book_id: "tem4"
    },
    {
      id: "w2071", word: "technology", phonetic_uk: "/tekˈnɒlədʒi/", phonetic_us: "/tekˈnɑːlədʒi/",
      pos: ["n"], meaning: "技术，科技；工艺", meaning_short: "技术；科技",
      root: "希腊语techne（技艺）+ logia（学问）", derivatives: ["technological 技术的","technologist 技术专家"],
      examples: [{"en":"Technology changes our lives.","cn":"科技改变了我们的生活。"}],
      frequency: 0, difficulty: 1, book_id: "tem4"
    },
    {
      id: "w2080", word: "company", phonetic_uk: "/ˈkʌmpəni/", phonetic_us: "/ˈkʌmpəni/",
      pos: ["n"], meaning: "公司；陪伴；同伴", meaning_short: "公司",
      root: "拉丁语com-（一起）+ panis（面包），‘共食者’", derivatives: ["companion 同伴","accompany 陪伴"],
      examples: [{"en":"He works for a big company.","cn":"他在一家大公司工作。"}],
      frequency: 0, difficulty: 1, book_id: "tem4"
    },
    {
      id: "w2089", word: "presentation", phonetic_uk: "/ˌpreznˈteɪʃn/", phonetic_us: "/ˌpriːzenˈteɪʃn/",
      pos: ["n"], meaning: "展示，演示；陈述；赠送", meaning_short: "演示；展示",
      root: "拉丁语praesentare，‘呈现’", derivatives: ["present 展示；礼物","presenter 主持人"],
      examples: [{"en":"I have a presentation today.","cn":"我今天有一个演示。"}],
      frequency: 0, difficulty: 2, book_id: "tem4"
    },
    {
      id: "w2096", word: "science", phonetic_uk: "/ˈsaɪəns/", phonetic_us: "/ˈsaɪəns/",
      pos: ["n"], meaning: "科学；学科", meaning_short: "科学",
      root: "拉丁语scientia，‘知识’", derivatives: ["scientist 科学家","scientific 科学的"],
      examples: [{"en":"Science is changing the world.","cn":"科学正在改变世界。"}],
      frequency: 0, difficulty: 1, book_id: "tem4"
    },
    {
      id: "w006", word: "fundamental", phonetic_uk: "/ˌfʌndəˈmentl/", phonetic_us: "/ˌfʌndəˈmentl/",
      pos: ["adj","n"], meaning: "基本的，根本的；基本原则", meaning_short: "根本的",
      root: "fund (底，基础)", derivatives: ["fundamentally adv. 根本地"],
      examples: [{"en":"There is a fundamental difference between the two theories.","cn":"这两种理论之间存在根本差异。"}],
      frequency: 78, difficulty: 3, book_id: "toefl"
    },
    {
      id: "w008", word: "implement", phonetic_uk: "/ˈɪmplɪment/", phonetic_us: "/ˈɪmplɪment/",
      pos: ["v","n"], meaning: "实施，执行；工具", meaning_short: "实施",
      root: "ple (满)", derivatives: ["implementation n. 实施"],
      examples: [{"en":"The company will implement new policies next month.","cn":"公司下个月将实施新政策。"}],
      frequency: 70, difficulty: 3, book_id: "toefl"
    },
    {
      id: "w021", word: "abstract", phonetic_uk: "/ˈæbstrækt/", phonetic_us: "/ˈæbstrækt/",
      pos: ["adj","n","v"], meaning: "抽象的；摘要；提取", meaning_short: "抽象的",
      root: "tract (拉)", derivatives: ["abstraction n. 抽象"],
      examples: [{"en":"The concept is too abstract for children to understand.","cn":"这个概念太抽象，孩子们无法理解。"}],
      frequency: 68, difficulty: 3, book_id: "toefl"
    },
    {
      id: "w2010", word: "banana", phonetic_uk: "bəˈnɑːnə", phonetic_us: "bəˈnænə",
      pos: ["n"], meaning: "香蕉", meaning_short: "香蕉",
      root: "源自葡萄牙语或西班牙语，来自非洲语言", derivatives: ["bananas 香蕉（复数）","banana split 香蕉船（甜品）"],
      examples: [{"en":"The monkey is eating a banana.","cn":"猴子正在吃香蕉。"}],
      frequency: 0, difficulty: 1, book_id: "toefl"
    },
    {
      id: "w2021", word: "cookie", phonetic_uk: "ˈkʊki", phonetic_us: "ˈkʊki",
      pos: ["n"], meaning: "饼干；曲奇", meaning_short: "饼干",
      root: "源自荷兰语 koekje，意为“小蛋糕”", derivatives: ["cookies 饼干（复数）","cookie jar 饼干罐"],
      examples: [{"en":"Would you like a chocolate chip cookie?","cn":"你想吃一块巧克力碎片饼干吗？"}],
      frequency: 0, difficulty: 1, book_id: "toefl"
    },
    {
      id: "w2032", word: "cook", phonetic_uk: "kʊk", phonetic_us: "kʊk",
      pos: ["v","n"], meaning: "烹饪；做饭；厨师", meaning_short: "烹饪/厨师",
      root: "源自古英语 cōc，源自拉丁语 coquus", derivatives: ["cooked 烹饪过的（过去式）","cooker 炊具"],
      examples: [{"en":"My father cooks dinner every Sunday.","cn":"我父亲每个星期天做晚餐。"}],
      frequency: 0, difficulty: 1, book_id: "toefl"
    },
    {
      id: "w2043", word: "child", phonetic_uk: "tʃaɪld", phonetic_us: "tʃaɪld",
      pos: ["n"], meaning: "孩子；儿童", meaning_short: "孩子",
      root: "源自古英语 cild", derivatives: ["children 孩子（复数）","childhood 童年"],
      examples: [{"en":"Every child needs love and care.","cn":"每个孩子都需要爱和关怀。"}],
      frequency: 0, difficulty: 1, book_id: "toefl"
    },
    {
      id: "w2053", word: "class", phonetic_uk: "klɑːs", phonetic_us: "klæs",
      pos: ["n"], meaning: "班级；课堂；课", meaning_short: "班级/课",
      root: "源自拉丁语 classis", derivatives: ["classes 班级（复数）","classroom 教室"],
      examples: [{"en":"We have math class at nine.","cn":"我们九点钟上数学课。"}],
      frequency: 0, difficulty: 1, book_id: "toefl"
    },
    {
      id: "w2063", word: "work", phonetic_uk: "/wɜːk/", phonetic_us: "/wɜːrk/",
      pos: ["v","n"], meaning: "工作，劳动；作品，著作", meaning_short: "工作；作品",
      root: "古英语weorc，意为‘做体力或脑力劳动’", derivatives: ["worker 工人","workable 可行的"],
      examples: [{"en":"He works in a bank.","cn":"他在银行工作。"}],
      frequency: 0, difficulty: 1, book_id: "toefl"
    },
    {
      id: "w2072", word: "data", phonetic_uk: "/ˈdeɪtə/", phonetic_us: "/ˈdeɪtə/",
      pos: ["n"], meaning: "数据，资料", meaning_short: "数据",
      root: "拉丁语datum（给）的复数形式", derivatives: ["database 数据库","data processing 数据处理"],
      examples: [{"en":"We need more data for analysis.","cn":"我们需要更多数据进行分析。"}],
      frequency: 0, difficulty: 1, book_id: "toefl"
    },
    {
      id: "w2081", word: "market", phonetic_uk: "/ˈmɑːkɪt/", phonetic_us: "/ˈmɑːrkɪt/",
      pos: ["n","v"], meaning: "市场；集市；推销", meaning_short: "市场",
      root: "拉丁语mercatus，‘交易’", derivatives: ["marketing 营销","marketable 有市场的"],
      examples: [{"en":"The market is crowded today.","cn":"今天市场很拥挤。"}],
      frequency: 0, difficulty: 1, book_id: "toefl"
    },
    {
      id: "w2090", word: "interview", phonetic_uk: "/ˈɪntəvjuː/", phonetic_us: "/ˈɪntərvjuː/",
      pos: ["n","v"], meaning: "面试；采访；接见", meaning_short: "面试；采访",
      root: "inter-（互相）+ view（看）", derivatives: ["interviewer 面试官","interviewee 被面试者"],
      examples: [{"en":"She has a job interview tomorrow.","cn":"她明天有个工作面试。"}],
      frequency: 0, difficulty: 2, book_id: "toefl"
    },
    {
      id: "w2097", word: "math", phonetic_uk: "/mæθ/", phonetic_us: "/mæθ/",
      pos: ["n"], meaning: "数学（等于mathematics）", meaning_short: "数学",
      root: "缩写自mathematics，源自希腊语mathema", derivatives: ["mathematics 数学","mathematical 数学的"],
      examples: [{"en":"I like math and physics.","cn":"我喜欢数学和物理。"}],
      frequency: 0, difficulty: 1, book_id: "toefl"
    },
    {
      id: "w2101", word: "economy", phonetic_uk: "/ɪˈkɒnəmi/", phonetic_us: "/ɪˈkɑːnəmi/",
      pos: ["n"], meaning: "经济；节约；经济制度", meaning_short: "经济",
      root: "希腊语oikonomia，‘家庭管理’", derivatives: ["economic 经济的","economist 经济学家"],
      examples: [{"en":"The economy is growing.","cn":"经济正在增长。"}],
      frequency: 0, difficulty: 2, book_id: "toefl"
    },
    {
      id: "w2103", word: "account", phonetic_uk: "/əˈkaʊnt/", phonetic_us: "/əˈkaʊnt/",
      pos: ["n","v"], meaning: "账户；解释；账目；视为", meaning_short: "账户；解释",
      root: "拉丁语computare，‘计算’有前缀ad-", derivatives: ["accountant 会计师","accounting 会计"],
      examples: [{"en":"I have a bank account.","cn":"我有一个银行账户。"}],
      frequency: 0, difficulty: 2, book_id: "toefl"
    },
    {
      id: "w2011", word: "orange", phonetic_uk: "ˈɒrɪndʒ", phonetic_us: "ˈɔːrɪndʒ",
      pos: ["n","adj"], meaning: "橙子；橙色的", meaning_short: "橙子",
      root: "源自梵语 naranga", derivatives: ["oranges 橙子（复数）","orangeade 橙汁饮料"],
      examples: [{"en":"I like oranges better than apples.","cn":"比起苹果，我更喜欢橙子。"}],
      frequency: 0, difficulty: 1, book_id: "zhongkao"
    },
    {
      id: "w2022", word: "cake", phonetic_uk: "keɪk", phonetic_us: "keɪk",
      pos: ["n"], meaning: "蛋糕；饼", meaning_short: "蛋糕",
      root: "源自古诺尔斯语 kaka", derivatives: ["cakes 蛋糕（复数）","cupcake 纸杯蛋糕"],
      examples: [{"en":"We had a birthday cake for her.","cn":"我们为她准备了一个生日蛋糕。"}],
      frequency: 0, difficulty: 1, book_id: "zhongkao"
    },
    {
      id: "w2033", word: "food", phonetic_uk: "fuːd", phonetic_us: "fuːd",
      pos: ["n"], meaning: "食物；食品", meaning_short: "食物",
      root: "源自古英语 fōda", derivatives: ["foods 食物（复数）","foodie 美食家"],
      examples: [{"en":"This restaurant serves delicious food.","cn":"这家餐馆供应美味的食物。"}],
      frequency: 0, difficulty: 1, book_id: "zhongkao"
    },
    {
      id: "w2044", word: "home", phonetic_uk: "həʊm", phonetic_us: "hoʊm",
      pos: ["n","adv"], meaning: "家；家庭；家乡；在家", meaning_short: "家",
      root: "源自古英语 hām", derivatives: ["homeless 无家可归的","homelike 像家一样的"],
      examples: [{"en":"I want to go home now.","cn":"我现在想回家。"}],
      frequency: 0, difficulty: 1, book_id: "zhongkao"
    },
    {
      id: "w2054", word: "classroom", phonetic_uk: "ˈklɑːsruːm", phonetic_us: "ˈklæsruːm",
      pos: ["n"], meaning: "教室", meaning_short: "教室",
      root: "class（班级）+ room（房间）", derivatives: ["classrooms 教室（复数）","classroom activity 课堂活动"],
      examples: [{"en":"The classroom is clean and bright.","cn":"教室干净又明亮。"}],
      frequency: 0, difficulty: 1, book_id: "zhongkao"
    },
    {
      id: "w2064", word: "office", phonetic_uk: "/ˈɒfɪs/", phonetic_us: "/ˈɔːfɪs/",
      pos: ["n"], meaning: "办公室；职务；办事处", meaning_short: "办公室；职务",
      root: "源自拉丁语officium，‘职务、职责’", derivatives: ["officer 官员","official 官方的"],
      examples: [{"en":"My office is on the fifth floor.","cn":"我的办公室在五楼。"}],
      frequency: 0, difficulty: 1, book_id: "zhongkao"
    },
    {
      id: "w2073", word: "network", phonetic_uk: "/ˈnetwɜːk/", phonetic_us: "/ˈnetwɜːrk/",
      pos: ["n"], meaning: "网络；人际网；广播网", meaning_short: "网络",
      root: "net（网）+ work（工作）", derivatives: ["networking 人际关系","netizen 网民"],
      examples: [{"en":"The computer network is down.","cn":"计算机网络宕机了。"}],
      frequency: 0, difficulty: 1, book_id: "zhongkao"
    },
    {
      id: "w2082", word: "product", phonetic_uk: "/ˈprɒdʌkt/", phonetic_us: "/ˈprɑːdʌkt/",
      pos: ["n"], meaning: "产品；产物；结果", meaning_short: "产品",
      root: "拉丁语producere，‘生产’", derivatives: ["production 生产","productive 多产的"],
      examples: [{"en":"This product is popular.","cn":"这个产品很受欢迎。"}],
      frequency: 0, difficulty: 2, book_id: "zhongkao"
    },
    {
      id: "w2091", word: "salary", phonetic_uk: "/ˈsæləri/", phonetic_us: "/ˈsæləri/",
      pos: ["n"], meaning: "薪水，工资", meaning_short: "工资",
      root: "拉丁语salarium，‘买盐的钱’", derivatives: ["salaried 领取薪水的","wage 工资"],
      examples: [{"en":"His salary is high.","cn":"他的薪水很高。"}],
      frequency: 0, difficulty: 2, book_id: "zhongkao"
    },
    {
      id: "w2098", word: "history", phonetic_uk: "/ˈhɪstri/", phonetic_us: "/ˈhɪstəri/",
      pos: ["n"], meaning: "历史；历史学；来历", meaning_short: "历史",
      root: "希腊语historia，‘探究、故事’", derivatives: ["historical 历史的","historian 历史学家"],
      examples: [{"en":"We study history at school.","cn":"我们在学校学习历史。"}],
      frequency: 0, difficulty: 1, book_id: "zhongkao"
    },
    {
      id: "zk002", word: "benefit", phonetic_uk: "/ˈbenɪfɪt/", phonetic_us: "/ˈbenɪfɪt/",
      pos: ["n","v"], meaning: "利益，好处；有益于", meaning_short: "好处",
      root: "bene (好)", derivatives: ["beneficial adj. 有益的"],
      examples: [{"en":"Regular exercise benefits both body and mind.","cn":"经常锻炼有益于身心。"}],
      frequency: 95, difficulty: 1, book_id: "zhongkao"
    },
    {
      id: "zk004", word: "demand", phonetic_uk: "/dɪˈmɑːnd/", phonetic_us: "/dɪˈmænd/",
      pos: ["n","v"], meaning: "需求；要求；命令", meaning_short: "需求",
      root: "mand (命令)", derivatives: ["demanding adj. 要求高的"],
      examples: [{"en":"The market demand for new energy vehicles is growing.","cn":"新能源汽车的市场需求在增长。"}],
      frequency: 96, difficulty: 1, book_id: "zhongkao"
    },
    {
      id: "zk005", word: "essential", phonetic_uk: "/ɪˈsenʃl/", phonetic_us: "/ɪˈsenʃl/",
      pos: ["adj","n"], meaning: "必要的；本质的；必需品", meaning_short: "必要的",
      root: "ess (存在)", derivatives: ["essence n. 本质"],
      examples: [{"en":"Water is essential for all living things.","cn":"水对所有生物都是必不可少的。"}],
      frequency: 90, difficulty: 2, book_id: "zhongkao"
    },
    {
      id: "zk009", word: "knowledge", phonetic_uk: "/ˈnɒlɪdʒ/", phonetic_us: "/ˈnɑːlɪdʒ/",
      pos: ["n"], meaning: "知识，学问；了解", meaning_short: "知识",
      root: "gn/know (知道)", derivatives: ["knowledgeable adj. 博学的"],
      examples: [{"en":"Knowledge is power.","cn":"知识就是力量。"}],
      frequency: 99, difficulty: 1, book_id: "zhongkao"
    },
    {
      id: "zk021", word: "abstract", phonetic_uk: "/ˈæbstrækt/", phonetic_us: "/ˈæbstrækt/",
      pos: ["adj","n","v"], meaning: "抽象的；摘要；提取", meaning_short: "抽象的",
      root: "tract (拉)", derivatives: ["abstraction n. 抽象"],
      examples: [{"en":"The concept is too abstract for children to understand.","cn":"这个概念太抽象，孩子们无法理解。"}],
      frequency: 68, difficulty: 3, book_id: "zhongkao"
    }
  ];

  /* 为内置单词补齐 book_name，保持与详情接口字段一致 */
  wzh_wb_demo_words.forEach(function (wzh_word) {
    wzh_wb_demo_books.forEach(function (wzh_book) {
      if (wzh_book.id === wzh_word.book_id) wzh_word.book_name = wzh_book.name;
    });
  });

  /**
   * 功能名称：判断是否静态托管
   * 功能简介：location.hostname 为 localhost / 127.0.0.1 时返回 false（本地真实后端），
   *           其余（含 file:// 与 GitHub Pages）返回 true，改用内置演示数据。
   */
  function wzh_wb_isStaticHost() {
    var wzh_host = wzh_win.location.hostname;
    return !(wzh_host === 'localhost' || wzh_host === '127.0.0.1');
  }

  /**
   * 功能名称：演示成功信封
   * 功能简介：构造 { code:0, msg:'ok', data }，与真实后端格式保持一致。
   */
  function wzh_wb_demo_ok(wzh_data, wzh_msg) {
    return { code: 0, msg: wzh_msg || 'ok', data: typeof wzh_data === 'undefined' ? null : wzh_data };
  }

  /**
   * 功能名称：演示失败信封
   * 功能简介：构造 { code, msg, data:null }，code 默认 -1，鉴权失败传 401。
   */
  function wzh_wb_demo_fail(wzh_msg, wzh_code) {
    return { code: typeof wzh_code === 'number' ? wzh_code : -1, msg: wzh_msg || '操作失败', data: null };
  }

  /**
   * 功能名称：演示数据分页
   * 功能简介：按 page/size 截取数组，返回 { total, page, size, list }；
   *           page 最小 1，size 限定 1~100、默认 10。
   */
  function wzh_wb_demo_paging(wzh_list, wzh_page, wzh_size) {
    var wzh_p = parseInt(wzh_page, 10);
    var wzh_s = parseInt(wzh_size, 10);
    if (!isFinite(wzh_p) || wzh_p < 1) wzh_p = 1;
    if (!isFinite(wzh_s) || wzh_s < 1) wzh_s = 10;
    if (wzh_s > 100) wzh_s = 100;
    var wzh_offset = (wzh_p - 1) * wzh_s;
    return {
      total: wzh_list.length,
      page: wzh_p,
      size: wzh_s,
      list: wzh_list.slice(wzh_offset, wzh_offset + wzh_s)
    };
  }

  /**
   * 功能名称：演示单词摘要
   * 功能简介：抽取列表与搜索需要的字段，避免把长文本带进分页结果。
   */
  function wzh_wb_demo_word_brief(wzh_word) {
    return {
      id: wzh_word.id,
      word: wzh_word.word,
      phonetic_uk: wzh_word.phonetic_uk,
      phonetic_us: wzh_word.phonetic_us,
      meaning_short: wzh_word.meaning_short,
      book_id: wzh_word.book_id,
      difficulty: wzh_word.difficulty
    };
  }

  /**
   * 功能名称：演示关键词匹配
   * 功能简介：单词、完整释义或简短释义包含关键词（忽略大小写）即视为命中。
   */
  function wzh_wb_demo_match(wzh_word, wzh_kw) {
    if (!wzh_kw) return true;
    var wzh_lower = String(wzh_kw).toLowerCase();
    return [wzh_word.word, wzh_word.meaning, wzh_word.meaning_short].some(function (wzh_text) {
      return String(wzh_text || '').toLowerCase().indexOf(wzh_lower) !== -1;
    });
  }

  /**
   * 功能名称：演示分类列表
   * 功能简介：返回 4 个分类，并按演示词书实时统计每个分类下的词书数量。
   */
  function wzh_wb_demo_categories() {
    return wzh_wb_demo_category_data.map(function (wzh_category) {
      var wzh_count = wzh_wb_demo_books.filter(function (wzh_book) {
        return wzh_book.category_id === wzh_category.id;
      }).length;
      return { id: wzh_category.id, name: wzh_category.name, sort: wzh_category.sort, count: wzh_count };
    });
  }

  /**
   * 功能名称：演示词书列表
   * 功能简介：按 category 过滤词书，返回完整词书字段数组。
   */
  function wzh_wb_demo_books_list(wzh_payload) {
    var wzh_category = String((wzh_payload && wzh_payload.category) || '');
    return wzh_wb_demo_books.filter(function (wzh_book) {
      return !wzh_category || wzh_book.category_id === wzh_category;
    }).map(function (wzh_book) {
      return JSON.parse(JSON.stringify(wzh_book));
    });
  }

  /**
   * 功能名称：演示单词列表
   * 功能简介：按 book_id 与 kw 过滤后分页，返回单词摘要。
   */
  function wzh_wb_demo_words_list(wzh_payload) {
    var wzh_data = wzh_payload || {};
    var wzh_book_id = String(wzh_data.book_id || '');
    var wzh_kw = String(wzh_data.kw || '').trim();
    var wzh_list = wzh_wb_demo_words.filter(function (wzh_word) {
      if (wzh_book_id && wzh_word.book_id !== wzh_book_id) return false;
      return wzh_wb_demo_match(wzh_word, wzh_kw);
    }).map(wzh_wb_demo_word_brief);
    return wzh_wb_demo_paging(wzh_list, wzh_data.page, wzh_data.size);
  }

  /**
   * 功能名称：演示单词详情
   * 功能简介：按 id 返回完整单词（数组字段保持数组），附带所属词书名称与同书 4 条相关推荐。
   */
  function wzh_wb_demo_word_detail(wzh_payload) {
    var wzh_id = String((wzh_payload && wzh_payload.id) || '').trim();
    if (!wzh_id) return wzh_wb_demo_fail('缺少单词 id');
    var wzh_word = null;
    wzh_wb_demo_words.forEach(function (wzh_item) {
      if (String(wzh_item.id) === wzh_id) wzh_word = wzh_item;
    });
    if (!wzh_word) return wzh_wb_demo_fail('单词不存在：' + wzh_id);

    var wzh_book = null;
    wzh_wb_demo_books.forEach(function (wzh_item) {
      if (String(wzh_item.id) === String(wzh_word.book_id)) wzh_book = wzh_item;
    });
    var wzh_related = wzh_wb_demo_words.filter(function (wzh_item) {
      return String(wzh_item.book_id) === String(wzh_word.book_id) && String(wzh_item.id) !== wzh_id;
    }).slice(0, 4).map(function (wzh_item) {
      return { id: wzh_item.id, word: wzh_item.word, meaning_short: wzh_item.meaning_short };
    });

    var wzh_result = JSON.parse(JSON.stringify(wzh_word));
    wzh_result.book_name = wzh_book ? wzh_book.name : '';
    wzh_result.related = wzh_related;
    return wzh_wb_demo_ok(wzh_result);
  }

  /**
   * 功能名称：演示 AI 讲解
   * 功能简介：结合演示词库的释义、词根、派生词与例句拼接中文讲解，
   *           返回 source 为 demo，不请求任何外部大模型。
   */
  function wzh_wb_demo_ai_explain(wzh_payload) {
    var wzh_text = String((wzh_payload && wzh_payload.word) || '').trim();
    if (!wzh_text) return wzh_wb_demo_fail('缺少单词 word');

    var wzh_word = null;
    var wzh_lower = wzh_text.toLowerCase();
    wzh_wb_demo_words.forEach(function (wzh_item) {
      if (String(wzh_item.word).toLowerCase() === wzh_lower) wzh_word = wzh_item;
    });

    var wzh_meaning = String((wzh_payload && wzh_payload.meaning) || (wzh_word && wzh_word.meaning) || '暂无释义');
    var wzh_parts = [wzh_text + '：' + wzh_meaning + '。'];
    if (wzh_word && wzh_word.root) wzh_parts.push('词根：' + wzh_word.root + '。');
    if (wzh_word && wzh_word.derivatives && wzh_word.derivatives.length) {
      wzh_parts.push('派生：' + wzh_word.derivatives[0] + '。');
    }
    if (wzh_word && wzh_word.examples && wzh_word.examples.length) {
      var wzh_example = wzh_word.examples[0];
      wzh_parts.push('例句：' + (wzh_example.en || '') + (wzh_example.cn ? '（' + wzh_example.cn + '）' : '') + '。');
    } else {
      wzh_parts.push('记忆法：结合词根拆解与语境联想记忆。');
    }

    return wzh_wb_demo_ok({
      reply: wzh_parts.join('').slice(0, 240),
      source: 'demo',
      model: 'demo-local'
    });
  }

  /**
   * 功能名称：读取收藏
   * 功能简介：从 localStorage.wzh_wb_fav_demo 读取单词 id 数组；读取或解析失败返回空数组。
   */
  function wzh_wb_demo_fav_read() {
    var wzh_raw = wzh_wb_storage_get(wzh_wb_fav_demo_key);
    if (!wzh_raw) return [];
    try {
      var wzh_list = JSON.parse(wzh_raw);
      if (!Array.isArray(wzh_list)) return [];
      return wzh_list.filter(function (wzh_id) {
        return typeof wzh_id === 'string' && wzh_id;
      });
    } catch (wzh_err) {
      console.error('[wzh_wb] 演示收藏解析失败', wzh_err);
      return [];
    }
  }

  /**
   * 功能名称：写入收藏
   * 功能简介：把单词 id 数组序列化写回 localStorage.wzh_wb_fav_demo。
   */
  function wzh_wb_demo_fav_write(wzh_list) {
    wzh_wb_storage_set(wzh_wb_fav_demo_key, JSON.stringify(wzh_list));
  }

  /**
   * 功能名称：演示当前时间
   * 功能简介：返回“YYYY-MM-DD HH:mm”格式，用于收藏列表的收藏时间展示。
   */
  function wzh_wb_demo_now() {
    var wzh_date = new Date();
    var wzh_pad = function (wzh_num) { return wzh_num < 10 ? '0' + wzh_num : String(wzh_num); };
    return wzh_date.getFullYear() + '-' + wzh_pad(wzh_date.getMonth() + 1) + '-' + wzh_pad(wzh_date.getDate()) +
      ' ' + wzh_pad(wzh_date.getHours()) + ':' + wzh_pad(wzh_date.getMinutes());
  }

  /**
   * 功能名称：演示登录
   * 功能简介：任意合规的用户名与密码都签发演示 token 并保存到 wzh_wb_token / wzh_wb_user，
   *           返回与真实接口一致的 { token, user }。
   */
  function wzh_wb_demo_login(wzh_payload) {
    var wzh_username = String((wzh_payload && wzh_payload.username) || '').trim();
    var wzh_password = (wzh_payload && wzh_payload.password) || '';
    if (!wzh_username || !wzh_password) return wzh_wb_demo_fail('请输入用户名和密码');

    var wzh_user = {
      id: 1,
      username: wzh_username,
      nickname: wzh_username === 'demo' ? '演示用户' : (wzh_username === 'admin' ? '管理员' : wzh_username),
      avatar: null,
      role: wzh_username === 'admin' ? 'admin' : 'user'
    };
    var wzh_token = 'demo-token-' + encodeURIComponent(wzh_username);
    wzh_wb_token_set(wzh_token);
    wzh_wb_user_set(wzh_user);
    return wzh_wb_demo_ok({ token: wzh_token, user: wzh_user }, '登录成功');
  }

  /**
   * 功能名称：演示注册
   * 功能简介：任意合规用户名（3~20 位字母数字下划线）与 6 位以上密码都创建演示用户，
   *           直接签发 token 并保存登录状态。
   */
  function wzh_wb_demo_register(wzh_payload) {
    var wzh_username = String((wzh_payload && wzh_payload.username) || '').trim();
    var wzh_password = String((wzh_payload && wzh_payload.password) || '');
    if (!/^[A-Za-z0-9_]{3,20}$/.test(wzh_username)) {
      return wzh_wb_demo_fail('用户名需为 3~20 位字母、数字或下划线');
    }
    if (wzh_password.length < 6) return wzh_wb_demo_fail('密码长度至少 6 位');

    var wzh_user = {
      id: 2,
      username: wzh_username,
      nickname: String((wzh_payload && wzh_payload.nickname) || '').trim() || wzh_username,
      avatar: null,
      role: 'user'
    };
    var wzh_token = 'demo-token-' + encodeURIComponent(wzh_username);
    wzh_wb_token_set(wzh_token);
    wzh_wb_user_set(wzh_user);
    return wzh_wb_demo_ok({ token: wzh_token, user: wzh_user }, '注册成功');
  }

  /**
   * 功能名称：演示当前用户
   * 功能简介：优先读取 wzh_wb_user；缺失时从 demo-token- 前缀的 token 还原用户名，
   *           仍无法识别则返回 401。
   */
  function wzh_wb_demo_me() {
    var wzh_user = wzh_wb_user_get();
    if (!wzh_user) {
      var wzh_token = wzh_wb_token_get();
      if (wzh_token && wzh_token.indexOf('demo-token-') === 0) {
        var wzh_name = wzh_token.slice('demo-token-'.length);
        try {
          wzh_name = decodeURIComponent(wzh_name);
        } catch (wzh_err) {
          // 保持原值
        }
        wzh_user = { id: 1, username: wzh_name, nickname: wzh_name, avatar: null, role: 'user' };
      }
    }
    if (!wzh_user) return wzh_wb_demo_fail('登录状态已失效，请重新登录', 401);
    return wzh_wb_demo_ok(wzh_user);
  }

  /**
   * 功能名称：演示退出登录
   * 功能简介：清空 wzh_wb_token 与 wzh_wb_user，返回成功信封。
   */
  function wzh_wb_demo_logout() {
    wzh_wb_login_clear();
    return wzh_wb_demo_ok({}, '已退出登录');
  }

  /**
   * 功能名称：演示收藏切换
   * 功能简介：在 wzh_wb_fav_demo 数组中增删 word_id，返回操作后的 { favorited }。
   */
  function wzh_wb_demo_toggle_favorite(wzh_payload) {
    var wzh_word_id = String((wzh_payload && wzh_payload.word_id) || '').trim();
    if (!wzh_word_id) return wzh_wb_demo_fail('缺少 word_id');
    var wzh_exists = wzh_wb_demo_words.some(function (wzh_word) {
      return String(wzh_word.id) === wzh_word_id;
    });
    if (!wzh_exists) return wzh_wb_demo_fail('单词不存在：' + wzh_word_id);

    var wzh_list = wzh_wb_demo_fav_read();
    var wzh_index = wzh_list.indexOf(wzh_word_id);
    if (wzh_index === -1) {
      wzh_list.push(wzh_word_id);
      wzh_wb_demo_fav_write(wzh_list);
      return wzh_wb_demo_ok({ favorited: true }, '已收藏');
    }
    wzh_list.splice(wzh_index, 1);
    wzh_wb_demo_fav_write(wzh_list);
    return wzh_wb_demo_ok({ favorited: false }, '已取消收藏');
  }

  /**
   * 功能名称：演示收藏列表
   * 功能简介：把 wzh_wb_fav_demo 中的 id 映射为单词摘要并分页，附带收藏时间。
   */
  function wzh_wb_demo_favorites(wzh_payload) {
    var wzh_time = wzh_wb_demo_now();
    var wzh_list = wzh_wb_demo_fav_read().map(function (wzh_word_id) {
      var wzh_word = null;
      wzh_wb_demo_words.forEach(function (wzh_item) {
        if (String(wzh_item.id) === wzh_word_id) wzh_word = wzh_item;
      });
      if (!wzh_word) return null;
      var wzh_brief = wzh_wb_demo_word_brief(wzh_word);
      wzh_brief.created_at = wzh_time;
      return wzh_brief;
    }).filter(Boolean);
    return wzh_wb_demo_paging(wzh_list, (wzh_payload && wzh_payload.page), (wzh_payload && wzh_payload.size));
  }

  /**
   * 功能名称：演示接口分发
   * 功能简介：按 method 与 path 返回同步信封；后台接口统一返回 401 并提示在本地运行 backend，
   *           未命中的路径返回 -1 提示接口不存在。
   */
  function wzh_wb_demo_handle(wzh_method, wzh_path, wzh_payload) {
    var wzh_m = String(wzh_method || 'GET').toUpperCase();
    var wzh_p = String(wzh_path || '');

    if (wzh_p.indexOf('/api/admin/wb') === 0) {
      return wzh_wb_demo_fail('静态预览不支持后台管理，请在本地运行 backend', 401);
    }
    if (wzh_p.indexOf('/api/wb') === 0) wzh_p = wzh_p.slice('/api/wb'.length);

    if (wzh_p === '/categories' && wzh_m === 'GET') return wzh_wb_demo_ok(wzh_wb_demo_categories());
    if (wzh_p === '/books' && wzh_m === 'GET') return wzh_wb_demo_ok(wzh_wb_demo_books_list(wzh_payload));
    if (wzh_p === '/words/list' && wzh_m === 'GET') return wzh_wb_demo_ok(wzh_wb_demo_words_list(wzh_payload));
    if (wzh_p === '/words/study' && wzh_m === 'GET') {
      var wzh_book_filter = String((wzh_payload && wzh_payload.book_id) || '');
      var wzh_study_list = wzh_wb_demo_words.filter(function (wzh_word) {
        return !wzh_book_filter || String(wzh_word.book_id) === wzh_book_filter;
      }).map(function (wzh_word) {
        return JSON.parse(JSON.stringify(wzh_word));
      });
      return wzh_wb_demo_ok(wzh_study_list);
    }
    if (wzh_p === '/words/detail' && wzh_m === 'GET') return wzh_wb_demo_word_detail(wzh_payload);
    if (wzh_p === '/words/search' && wzh_m === 'GET') {
      var wzh_kw = String((wzh_payload && wzh_payload.kw) || '').trim();
      if (!wzh_kw) return wzh_wb_demo_fail('请输入搜索关键词 kw');
      return wzh_wb_demo_ok(wzh_wb_demo_words_list(wzh_payload));
    }
    if (wzh_p === '/stats' && wzh_m === 'GET') {
      return wzh_wb_demo_ok({ wordCount: wzh_wb_demo_words.length, bookCount: wzh_wb_demo_books.length, userCount: 2, favoriteCount: 4 });
    }
    if (wzh_p === '/ai/explain' && wzh_m === 'POST') return wzh_wb_demo_ai_explain(wzh_payload);

    if (wzh_p === '/auth/login' && wzh_m === 'POST') return wzh_wb_demo_login(wzh_payload);
    if (wzh_p === '/auth/register' && wzh_m === 'POST') return wzh_wb_demo_register(wzh_payload);
    if (wzh_p === '/auth/me' && wzh_m === 'GET') return wzh_wb_demo_me();
    if (wzh_p === '/auth/logout' && wzh_m === 'POST') return wzh_wb_demo_logout();

    if (wzh_p === '/favorites/toggle' && wzh_m === 'POST') return wzh_wb_demo_toggle_favorite(wzh_payload);
    if (wzh_p === '/favorites' && wzh_m === 'GET') return wzh_wb_demo_ok(wzh_wb_demo_favorites(wzh_payload));

    return wzh_wb_demo_fail('演示接口不存在：' + wzh_m + ' ' + wzh_p);
  }

  /**
   * 功能名称：演示请求入口
   * 功能简介：模拟 200ms 网络延迟后调用演示分发器，并按真实请求方式解包信封；
   *           code!=0 时抛出带 wzh_code 的错误，成功时 resolve 接口 data。
   */
  function wzh_wb_demo_request(wzh_method, wzh_path, wzh_payload) {
    return new Promise(function (wzh_resolve, wzh_reject) {
      wzh_win.setTimeout(function () {
        var wzh_json = wzh_wb_demo_handle(wzh_method, wzh_path, wzh_payload || {});
        console.log('[wzh_wb] 演示响应', wzh_method, wzh_path, wzh_json);
        if (!wzh_json || wzh_json.code !== 0) {
          var wzh_err = new Error((wzh_json && wzh_json.msg) || '演示接口请求失败');
          wzh_err.wzh_code = wzh_json ? wzh_json.code : -1;
          wzh_err.wzh_data = wzh_json ? wzh_json.data : null;
          wzh_reject(wzh_err);
          return;
        }
        wzh_resolve(wzh_json.data);
      }, 200);
    });
  }

  /**
   * 功能名称：静态模式提示条
   * 功能简介：在页面顶部插入可关闭的浅色提示条，说明当前数据为演示数据；
   *           重复调用不会生成多个节点。
   */
  function wzh_wb_show_static_banner() {
    if (!wzh_wb_isStaticHost()) return;
    if (wzh_doc.getElementById('wzh_static_banner')) return;

    var wzh_bar = wzh_doc.createElement('div');
    wzh_bar.id = 'wzh_static_banner';
    wzh_bar.className = 'wzh_static_banner';
    wzh_bar.setAttribute('style', [
      'display:flex',
      'align-items:center',
      'justify-content:center',
      'gap:10px',
      'padding:8px 40px 8px 14px',
      'background:#eef4ff',
      'color:#1d4ed8',
      'font-size:13px',
      'line-height:1.5',
      'text-align:center',
      'border-bottom:1px solid #c7ddff',
      'position:relative',
      'z-index:60'
    ].join(';'));

    var wzh_text = wzh_doc.createElement('span');
    wzh_text.textContent = wzh_wb_static_text;
    wzh_bar.appendChild(wzh_text);

    var wzh_close = wzh_doc.createElement('button');
    wzh_close.type = 'button';
    wzh_close.setAttribute('aria-label', '关闭提示');
    wzh_close.textContent = '×';
    wzh_close.setAttribute('style', [
      'position:absolute',
      'right:10px',
      'top:50%',
      'transform:translateY(-50%)',
      'border:0',
      'background:transparent',
      'color:inherit',
      'font-size:18px',
      'line-height:1',
      'cursor:pointer',
      'padding:2px 4px'
    ].join(';'));
    wzh_close.addEventListener('click', function () {
      if (wzh_bar.parentNode) wzh_bar.parentNode.removeChild(wzh_bar);
    });
    wzh_bar.appendChild(wzh_close);

    if (wzh_doc.body && wzh_doc.body.firstChild) {
      wzh_doc.body.insertBefore(wzh_bar, wzh_doc.body.firstChild);
    } else if (wzh_doc.body) {
      wzh_doc.body.appendChild(wzh_bar);
    }
  }

  /* ---------- 接口请求 ---------- */

  /**
   * 功能名称：拼接查询字符串
   * 功能简介：把对象转换成 URL 查询串，自动跳过 null、undefined 与空字符串。
   */
  function wzh_wb_build_query(wzh_params) {
    if (!wzh_params) return '';
    var wzh_parts = [];
    var wzh_keys = Object.keys(wzh_params);
    for (var wzh_i = 0; wzh_i < wzh_keys.length; wzh_i++) {
      var wzh_key = wzh_keys[wzh_i];
      var wzh_value = wzh_params[wzh_key];
      if (wzh_value === null || typeof wzh_value === 'undefined' || wzh_value === '') continue;
      wzh_parts.push(encodeURIComponent(wzh_key) + '=' + encodeURIComponent(wzh_value));
    }
    return wzh_parts.join('&');
  }

  /**
   * 功能名称：统一接口请求
   * 功能简介：携带 Bearer token 请求 /api/wb/*，控制台打印请求与响应；
   *           自动解包 {code,msg,data} 信封，code!=0 或网络异常时抛出带中文提示的错误。
   */
  function wzh_wb_request(wzh_method, wzh_path, wzh_payload) {
    var wzh_url = wzh_API_BASE + wzh_path;
    var wzh_options = { method: wzh_method, headers: {} };
    var wzh_token = wzh_wb_token_get();
    if (wzh_token) wzh_options.headers.Authorization = 'Bearer ' + wzh_token;

    if (wzh_method === 'GET') {
      var wzh_query = wzh_wb_build_query(wzh_payload);
      if (wzh_query) wzh_url += (wzh_url.indexOf('?') === -1 ? '?' : '&') + wzh_query;
    } else {
      wzh_options.headers['Content-Type'] = 'application/json';
      wzh_options.body = JSON.stringify(wzh_payload || {});
    }

    console.log('[wzh_wb] 请求', wzh_method, wzh_url, wzh_payload || '');

    /* 非 localhost/127.0.0.1 的静态托管：改走内置演示后端，不再发真实 fetch */
    if (wzh_wb_isStaticHost()) {
      return wzh_wb_demo_request(wzh_method, wzh_path, wzh_payload || {});
    }

    return wzh_win.fetch(wzh_url, wzh_options).then(function (wzh_res) {
      return wzh_res.text().then(function (wzh_text) {
        var wzh_json = null;
        try {
          wzh_json = JSON.parse(wzh_text);
        } catch (wzh_parse_err) {
          console.error('[wzh_wb] 非 JSON 响应', wzh_url, wzh_text.slice(0, 160));
          var wzh_bad_err = new Error('接口返回异常，请确认后端已在 8807 端口启动');
          wzh_bad_err.wzh_code = -998;
          throw wzh_bad_err;
        }
        console.log('[wzh_wb] 响应', wzh_method, wzh_url, wzh_json);
        if (wzh_json.code !== 0) {
          var wzh_api_err = new Error(wzh_json.msg || '接口请求失败');
          wzh_api_err.wzh_code = wzh_json.code;
          wzh_api_err.wzh_data = wzh_json.data;
          throw wzh_api_err;
        }
        return wzh_json.data;
      });
    }).catch(function (wzh_err) {
      if (wzh_err && typeof wzh_err.wzh_code !== 'undefined') throw wzh_err;
      console.error('[wzh_wb] 网络错误', wzh_url, wzh_err);
      var wzh_net_err = new Error('网络异常，请确认后端服务已启动（端口 8807）');
      wzh_net_err.wzh_code = -999;
      throw wzh_net_err;
    });
  }

  /**
   * 功能名称：GET 请求封装
   * 功能简介：wzh_wb_get(path, params) 返回 Promise，成功时 resolve 接口 data。
   */
  function wzh_wb_get(wzh_path, wzh_params) {
    return wzh_wb_request('GET', wzh_path, wzh_params || null);
  }

  /**
   * 功能名称：POST 请求封装
   * 功能简介：wzh_wb_post(path, body) 返回 Promise，成功时 resolve 接口 data。
   */
  function wzh_wb_post(wzh_path, wzh_body) {
    return wzh_wb_request('POST', wzh_path, wzh_body || {});
  }

  /* ---------- 登录跳转 ---------- */

  /**
   * 功能名称：读取地址栏参数
   * 功能简介：返回 location.search 中指定参数的值，不存在时返回空字符串。
   */
  function wzh_wb_query(wzh_name) {
    try {
      var wzh_params = new wzh_win.URLSearchParams(wzh_win.location.search);
      return wzh_params.get(wzh_name) || '';
    } catch (wzh_err) {
      console.error('[wzh_wb] 解析地址参数失败', wzh_err);
      return '';
    }
  }

  /**
   * 功能名称：获取当前页面标识
   * 功能简介：返回“文件名+查询串”，用于登录后的 redirect 回跳。
   */
  function wzh_wb_current_page() {
    var wzh_file = wzh_win.location.pathname.split('/').pop() || 'index.html';
    return wzh_file + wzh_win.location.search;
  }

  /**
   * 功能名称：跳转登录页
   * 功能简介：把当前页面写入 redirect 参数后跳转 login.html，便于登录后回跳。
   */
  function wzh_wb_go_login() {
    var wzh_here = wzh_wb_current_page();
    if (wzh_here.indexOf('login.html') === 0) return;
    console.log('[wzh_wb] 未登录，跳转登录页，回跳目标：' + wzh_here);
    wzh_win.location.href = 'login.html?redirect=' + encodeURIComponent(wzh_here);
  }

  /**
   * 功能名称：页面登录守卫
   * 功能简介：已登录返回 true；未登录则跳转登录页并返回 false，调用方据此停止渲染。
   */
  function wzh_wb_require_login() {
    if (wzh_wb_is_login()) return true;
    wzh_wb_go_login();
    return false;
  }

  /**
   * 功能名称：安全解析回跳地址
   * 功能简介：只允许同目录下的 .html 相对地址，防止 redirect 被用于站外跳转；
   *           不合法时返回 fallback（默认 profile.html）。
   */
  function wzh_wb_safe_redirect(wzh_fallback) {
    var wzh_target = wzh_wb_query('redirect');
    if (wzh_target &&
      /^[A-Za-z0-9_.\-]+\.html(\?[^#]*)?$/.test(wzh_target) &&
      wzh_target.indexOf('//') === -1 &&
      wzh_target.indexOf(':') === -1) {
      return wzh_target;
    }
    return wzh_fallback || 'profile.html';
  }

  /* ---------- toast---------- */

  /**
   * 功能名称：中文 toast 提示
   * 功能简介：在页面顶部弹出自动消失的提示条，类型支持 success/error/info，
   *           用于接口错误、表单校验与操作结果反馈。
   */
  function wzh_wb_toast(wzh_msg, wzh_type, wzh_duration) {
    var wzh_root = wzh_doc.getElementById('wzh_toast_root');
    if (!wzh_root) {
      wzh_root = wzh_doc.createElement('div');
      wzh_root.id = 'wzh_toast_root';
      wzh_root.className = 'wzh_toast_root';
      wzh_doc.body.appendChild(wzh_root);
    }
    var wzh_item = wzh_doc.createElement('div');
    wzh_item.className = 'wzh_toast wzh_toast_' + (wzh_type || 'info');
    wzh_item.textContent = wzh_msg;
    wzh_root.appendChild(wzh_item);
    wzh_win.setTimeout(function () {
      wzh_item.classList.add('wzh_toast_out');
      wzh_win.setTimeout(function () {
        if (wzh_item.parentNode) wzh_item.parentNode.removeChild(wzh_item);
      }, 320);
    }, wzh_duration || 2200);
  }

  /* ---------- 底部导航 ---------- */

  /**
   * 功能名称：渲染底部 tab 导航
   * 功能简介：按配置注入 5 个入口（含“全栈演示”），并给 activeKey 对应项加高亮；
   *           重复调用会先移除旧导航，避免重复节点。
   */
  function wzh_wb_render_nav(wzh_active_key) {
    var wzh_old = wzh_doc.getElementById('wzh_bottom_nav');
    if (wzh_old && wzh_old.parentNode) wzh_old.parentNode.removeChild(wzh_old);

    var wzh_html = '<nav id="wzh_bottom_nav" class="wzh_bottom_nav" aria-label="底部导航">';
    for (var wzh_i = 0; wzh_i < wzh_NAV_ITEMS.length; wzh_i++) {
      var wzh_item = wzh_NAV_ITEMS[wzh_i];
      var wzh_cls = 'wzh_tab' + (wzh_item.wzh_key === wzh_active_key ? ' wzh_tab_active' : '');
      wzh_html += '<a class="' + wzh_cls + '" href="' + wzh_item.wzh_href + '">' +
        '<img class="wzh_tab_icon" src="' + wzh_item.wzh_icon + '" alt="">' +
        '<span class="wzh_tab_label">' + wzh_item.wzh_label + '</span>' +
        '</a>';
    }
    wzh_html += '</nav>';
    wzh_doc.body.insertAdjacentHTML('beforeend', wzh_html);
  }

  /* ---------- 通用工具 ---------- */

  /**
   * 功能名称：HTML 转义
   * 功能简介：把 & < > " ' 转成实体，所有接口文本插入 innerHTML 前必须先经过它。
   */
  function wzh_wb_escape(wzh_text) {
    if (wzh_text === null || typeof wzh_text === 'undefined') return '';
    return String(wzh_text).replace(/[&<>"']/g, function (wzh_ch) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[wzh_ch];
    });
  }

  /**
   * 功能名称：关键词高亮
   * 功能简介：先转义文本，再把关键词替换为 <mark class="wzh_highlight">，用于搜索结果。
   */
  function wzh_wb_highlight(wzh_text, wzh_keyword) {
    var wzh_safe = wzh_wb_escape(wzh_text);
    if (!wzh_keyword) return wzh_safe;
    var wzh_pattern = String(wzh_keyword).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    try {
      return wzh_safe.replace(new RegExp(wzh_pattern, 'gi'), function (wzh_match) {
        return '<mark class="wzh_highlight">' + wzh_match + '</mark>';
      });
    } catch (wzh_err) {
      return wzh_safe;
    }
  }

  /**
   * 功能名称：难度映射
   * 功能简介：把接口 1–5 的 difficulty 映射为 1–3 档，返回 {level,label}（易/中/难）。
   */
  function wzh_wb_difficulty(wzh_value) {
    var wzh_num = parseInt(wzh_value, 10);
    if (isNaN(wzh_num) || wzh_num < 1) wzh_num = 1;
    if (wzh_num <= 2) return { wzh_level: 1, wzh_label: '易' };
    if (wzh_num === 3) return { wzh_level: 2, wzh_label: '中' };
    return { wzh_level: 3, wzh_label: '难' };
  }

  /**
   * 功能名称：词书封面色
   * 功能简介：按 id 字符和取模 6，返回 wzh_cover_0 ~ wzh_cover_5 之一作封面渐变类。
   */
  function wzh_wb_cover_class(wzh_id) {
    var wzh_text = String(wzh_id || 'wzh');
    var wzh_sum = 0;
    for (var wzh_i = 0; wzh_i < wzh_text.length; wzh_i++) {
      wzh_sum += wzh_text.charCodeAt(wzh_i);
    }
    return 'wzh_cover_' + (wzh_sum % 6);
  }

  /**
   * 功能名称：数字滚动动画
   * 功能简介：用 requestAnimationFrame 在指定时长内把元素文本从当前值递增到目标值。
   */
  function wzh_wb_count_up(wzh_el, wzh_target, wzh_duration) {
    if (!wzh_el) return;
    var wzh_end = parseInt(wzh_target, 10);
    if (isNaN(wzh_end)) {
      wzh_el.textContent = String(wzh_target || 0);
      return;
    }
    var wzh_start = 0;
    var wzh_total = wzh_duration || 700;
    var wzh_begin = 0;
    /**
     * 功能名称：单帧数字递增
     * 功能简介：按三次缓出曲线计算当前值并写入元素，未结束时继续申请下一帧。
     */
    function wzh_step(wzh_time) {
      if (!wzh_begin) wzh_begin = wzh_time;
      var wzh_progress = Math.min((wzh_time - wzh_begin) / wzh_total, 1);
      var wzh_eased = 1 - Math.pow(1 - wzh_progress, 3);
      wzh_el.textContent = Math.round(wzh_start + (wzh_end - wzh_start) * wzh_eased);
      if (wzh_progress < 1) wzh_win.requestAnimationFrame(wzh_step);
    }
    wzh_win.requestAnimationFrame(wzh_step);
    /* 页面在后台或动画帧被暂停时，用定时器兜底写入最终值 */
    wzh_win.setTimeout(function () {
      wzh_el.textContent = String(wzh_end);
    }, wzh_total + 80);
  }

  /**
   * 功能名称：问候语
   * 功能简介：按当前小时返回早上好/上午好/中午好/下午好/晚上好。
   */
  function wzh_wb_greeting() {
    var wzh_hour = new Date().getHours();
    if (wzh_hour < 6) return '夜深了';
    if (wzh_hour < 9) return '早上好';
    if (wzh_hour < 12) return '上午好';
    if (wzh_hour < 14) return '中午好';
    if (wzh_hour < 18) return '下午好';
    return '晚上好';
  }

  /**
   * 功能名称：今日日期文本
   * 功能简介：返回“2026年12月2日 · 星期三”格式的中文日期，用于首页问候区。
   */
  function wzh_wb_today_text() {
    var wzh_date = new Date();
    var wzh_week = ['日', '一', '二', '三', '四', '五', '六'];
    return wzh_date.getFullYear() + '年' + (wzh_date.getMonth() + 1) + '月' +
      wzh_date.getDate() + '日 · 星期' + wzh_week[wzh_date.getDay()];
  }

  /**
   * 功能名称：朗读英文
   * 功能简介：用浏览器内置 SpeechSynthesis 朗读单词或例句；accent 为 uk 时用英音，
   *           否则用美音；浏览器不支持时提示换用 Chrome / Edge。
   */
  function wzh_wb_speak(wzh_text, wzh_accent) {
    var wzh_clean = String(wzh_text || '').trim();
    if (!wzh_clean) return;
    if (!('speechSynthesis' in wzh_win) || typeof wzh_win.SpeechSynthesisUtterance !== 'function') {
      wzh_wb_toast('当前浏览器不支持语音朗读，请换用 Chrome / Edge', 'info');
      return;
    }
    try {
      wzh_win.speechSynthesis.cancel();
      var wzh_utter = new wzh_win.SpeechSynthesisUtterance(wzh_clean);
      wzh_utter.lang = wzh_accent === 'uk' ? 'en-GB' : 'en-US';
      wzh_utter.rate = 0.9;
      wzh_win.speechSynthesis.speak(wzh_utter);
    } catch (wzh_err) {
      console.error('[wzh_wb] 语音朗读失败', wzh_err);
    }
  }

  /**
   * 功能名称：骨架屏占位
   * 功能简介：返回 n 行卡片骨架的 HTML 字符串，用于列表加载态。
   */
  function wzh_wb_skeleton_html(wzh_count) {
    var wzh_rows = wzh_count || 3;
    var wzh_html = '<div class="wzh_skeleton_list">';
    for (var wzh_i = 0; wzh_i < wzh_rows; wzh_i++) {
      wzh_html += '<div class="wzh_skeleton"><div class="wzh_skeleton_row">' +
        '<span class="wzh_skeleton_circle"></span>' +
        '<span class="wzh_skeleton_lines">' +
        '<span class="wzh_skeleton_line wzh_w70"></span>' +
        '<span class="wzh_skeleton_line"></span>' +
        '</span></div></div>';
    }
    wzh_html += '</div>';
    return wzh_html;
  }

  /**
   * 功能名称：空态 / 错误态卡片
   * 功能简介：生成带本地 SVG 图标的空数据或错误提示卡片；retry 为真时附带重试按钮。
   */
  function wzh_wb_state_html(wzh_kind, wzh_title, wzh_desc, wzh_retry) {
    var wzh_is_error = wzh_kind === 'error';
    var wzh_icon = wzh_is_error ? 'wb-word.svg' : 'wb-book.svg';
    var wzh_html = '<div class="' + (wzh_is_error ? 'wzh_error' : 'wzh_empty') + '">' +
      '<div class="wzh_state_icon"><img class="wzh_icon" src="images/icons/' + wzh_icon + '" alt=""></div>' +
      '<div class="wzh_state_title">' + wzh_wb_escape(wzh_title) + '</div>' +
      '<div class="wzh_state_desc">' + wzh_wb_escape(wzh_desc || '') + '</div>';
    if (wzh_retry) {
      wzh_html += '<button class="wzh_btn wzh_btn_soft wzh_btn_sm wzh_state_btn" type="button" data-wzh-retry="1">重新加载</button>';
    }
    wzh_html += '</div>';
    return wzh_html;
  }

  /**
   * 功能名称：按钮加载态
   * 功能简介：提交期间禁用按钮并显示旋转小图标，结束后恢复原文字。
   */
  function wzh_wb_btn_loading(wzh_btn, wzh_loading, wzh_text) {
    if (!wzh_btn) return;
    if (wzh_loading) {
      wzh_btn.wzh_text_backup = wzh_btn.textContent;
      wzh_btn.disabled = true;
      wzh_btn.innerHTML = '<span class="wzh_spinner"></span>' + wzh_wb_escape(wzh_text || '处理中');
    } else {
      wzh_btn.disabled = false;
      wzh_btn.textContent = wzh_btn.wzh_text_backup || wzh_text || '提交';
    }
  }

  /* ---------- 搜索历史 ---------- */

  /**
   * 功能名称：读取搜索历史
   * 功能简介：从 localStorage.wzh_wb_history 读取数组，过滤非字符串并截断到 8 条。
   */
  function wzh_wb_history_get() {
    var wzh_raw = wzh_wb_storage_get(wzh_KEY_HISTORY);
    if (!wzh_raw) return [];
    try {
      var wzh_list = JSON.parse(wzh_raw);
      if (!Array.isArray(wzh_list)) return [];
      return wzh_list.filter(function (wzh_item) {
        return typeof wzh_item === 'string' && wzh_item;
      }).slice(0, 8);
    } catch (wzh_err) {
      console.error('[wzh_wb] 搜索历史解析失败', wzh_err);
      return [];
    }
  }

  /**
   * 功能名称：追加搜索历史
   * 功能简介：去重后插入到最前面，最多保留 8 条并写回 wzh_wb_history，返回最新数组。
   */
  function wzh_wb_history_add(wzh_keyword) {
    var wzh_word = String(wzh_keyword || '').trim();
    if (!wzh_word) return wzh_wb_history_get();
    var wzh_list = wzh_wb_history_get().filter(function (wzh_item) {
      return wzh_item !== wzh_word;
    });
    wzh_list.unshift(wzh_word);
    wzh_list = wzh_list.slice(0, 8);
    wzh_wb_storage_set(wzh_KEY_HISTORY, JSON.stringify(wzh_list));
    return wzh_list;
  }

  /**
   * 功能名称：清空搜索历史
   * 功能简介：删除 localStorage 中的 wzh_wb_history。
   */
  function wzh_wb_history_clear() {
    wzh_wb_storage_remove(wzh_KEY_HISTORY);
  }

  /* ---------- 滚动监听与初始化 ---------- */

  /**
   * 功能名称：页头滚动监听
   * 功能简介：页面滚动超过 6px 时给 #wzh_page_head 加阴影类，形成吸顶层次反馈。
   */
  function wzh_wb_init_scroll() {
    var wzh_head = wzh_doc.getElementById('wzh_page_head');
    if (!wzh_head) return;
    /**
     * 功能名称：更新页头阴影
     * 功能简介：读取 scrollY，滚动超过 6px 时添加阴影类，否则移除。
     */
    function wzh_update() {
      if (wzh_win.scrollY > 6) {
        wzh_head.classList.add('wzh_head_scrolled');
      } else {
        wzh_head.classList.remove('wzh_head_scrolled');
      }
    }
    wzh_win.addEventListener('scroll', wzh_update, { passive: true });
    wzh_update();
  }

  /**
   * 功能名称：公共初始化
   * 功能简介：DOM 就绪后启动页头滚动监听；页面脚本自行调用导航与数据渲染。
   */
  function wzh_wb_init() {
    wzh_wb_show_static_banner();
    wzh_wb_init_scroll();
  }

  if (wzh_doc.readyState === 'loading') {
    wzh_doc.addEventListener('DOMContentLoaded', wzh_wb_init);
  } else {
    wzh_wb_init();
  }

  /* 暴露全局：函数保持 wzh_ 前缀，同时挂在 WZH_WB 命名空间下便于查阅 */
  wzh_win.wzh_wb_get = wzh_wb_get;
  wzh_win.wzh_wb_post = wzh_wb_post;
  wzh_win.wzh_wb_token_get = wzh_wb_token_get;
  wzh_win.wzh_wb_token_set = wzh_wb_token_set;
  wzh_win.wzh_wb_token_clear = wzh_wb_token_clear;
  wzh_win.wzh_wb_user_get = wzh_wb_user_get;
  wzh_win.wzh_wb_user_set = wzh_wb_user_set;
  wzh_win.wzh_wb_user_clear = wzh_wb_user_clear;
  wzh_win.wzh_wb_is_login = wzh_wb_is_login;
  wzh_win.wzh_wb_login_save = wzh_wb_login_save;
  wzh_win.wzh_wb_login_clear = wzh_wb_login_clear;
  wzh_win.wzh_wb_toast = wzh_wb_toast;
  wzh_win.wzh_wb_render_nav = wzh_wb_render_nav;
  wzh_win.wzh_wb_go_login = wzh_wb_go_login;
  wzh_win.wzh_wb_require_login = wzh_wb_require_login;
  wzh_win.wzh_wb_safe_redirect = wzh_wb_safe_redirect;
  wzh_win.wzh_wb_query = wzh_wb_query;
  wzh_win.wzh_wb_current_page = wzh_wb_current_page;
  wzh_win.wzh_wb_escape = wzh_wb_escape;
  wzh_win.wzh_wb_highlight = wzh_wb_highlight;
  wzh_win.wzh_wb_difficulty = wzh_wb_difficulty;
  wzh_win.wzh_wb_cover_class = wzh_wb_cover_class;
  wzh_win.wzh_wb_count_up = wzh_wb_count_up;
  wzh_win.wzh_wb_greeting = wzh_wb_greeting;
  wzh_win.wzh_wb_today_text = wzh_wb_today_text;
  wzh_win.wzh_wb_speak = wzh_wb_speak;
  wzh_win.wzh_wb_skeleton_html = wzh_wb_skeleton_html;
  wzh_win.wzh_wb_state_html = wzh_wb_state_html;
  wzh_win.wzh_wb_btn_loading = wzh_wb_btn_loading;
  wzh_win.wzh_wb_history_get = wzh_wb_history_get;
  wzh_win.wzh_wb_history_add = wzh_wb_history_add;
  wzh_win.wzh_wb_history_clear = wzh_wb_history_clear;
  wzh_win.wzh_wb_isStaticHost = wzh_wb_isStaticHost;
  wzh_win.wzh_wb_show_static_banner = wzh_wb_show_static_banner;

  wzh_win.WZH_WB = {
    wzh_get: wzh_wb_get,
    wzh_post: wzh_wb_post,
    wzh_token_get: wzh_wb_token_get,
    wzh_token_set: wzh_wb_token_set,
    wzh_token_clear: wzh_wb_token_clear,
    wzh_user_get: wzh_wb_user_get,
    wzh_user_set: wzh_wb_user_set,
    wzh_is_login: wzh_wb_is_login,
    wzh_toast: wzh_wb_toast,
    wzh_render_nav: wzh_wb_render_nav,
    wzh_go_login: wzh_wb_go_login,
    wzh_safe_redirect: wzh_wb_safe_redirect,
    wzh_query: wzh_wb_query,
    wzh_escape: wzh_wb_escape,
    wzh_difficulty: wzh_wb_difficulty,
    wzh_cover_class: wzh_wb_cover_class
  };
})(window, document);
