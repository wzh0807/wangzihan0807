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
   * 功能简介：同时移除 token 与 user，并清理后台管理员登录态，
   *           避免切换账号或退出后残留后台身份。
   */
  function wzh_wb_login_clear() {
    wzh_wb_token_clear();
    wzh_wb_user_clear();
    try {
      wzh_win.localStorage.removeItem('wzh_admin_token');
      wzh_win.localStorage.removeItem('wzh_admin_user');
    } catch (wzh_err) {
      console.error('[wzh_wb] 清理后台登录态失败', wzh_err);
    }
  }

  /* ---------- 静态托管演示模式 ---------- */

  // 静态预览模式下的内存收藏，刷新即清空；真实环境全部走 MySQL 收藏表
  var wzh_wb_demo_fav_ids = [];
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
      id: "w2108", word: "butter", phonetic_uk: "ˈbʌtə(r)", phonetic_us: "ˈbʌtər",
      pos: ["n","v"], meaning: "黄油；涂黄油于", meaning_short: "黄油",
      root: "源自拉丁语 butyrum，来自希腊语。", derivatives: ["butterfly 蝴蝶","buttery 涂黄油的面包"],
      examples: [{"en":"Spread butter on the toast.","cn":"在吐司上抹黄油。"}],
      frequency: 0, difficulty: 1, book_id: "business"
    },
    {
      id: "w2119", word: "bed", phonetic_uk: "bed", phonetic_us: "bed",
      pos: ["n","v"], meaning: "床；河床；安置", meaning_short: "床",
      root: "古英语 bedd，源自原始日耳曼语。", derivatives: ["bedroom 卧室","bedtime 就寝时间"],
      examples: [{"en":"I like sleeping in my bed.","cn":"我喜欢在我的床上睡觉。"}],
      frequency: 0, difficulty: 1, book_id: "business"
    },
    {
      id: "w2130", word: "degree", phonetic_uk: "/dɪˈɡriː/", phonetic_us: "/dɪˈɡriː/",
      pos: ["n"], meaning: "学位；程度；度数", meaning_short: "学位",
      root: "源自拉丁语 gradus “步骤”", derivatives: ["graduate n. 毕业生","postgraduate adj. 研究生的"],
      examples: [{"en":"He earned a bachelor's degree.","cn":"他获得了学士学位。"}],
      frequency: 0, difficulty: 2, book_id: "business"
    },
    {
      id: "w2141", word: "investment", phonetic_uk: "/ɪnˈvestmənt/", phonetic_us: "/ɪnˈvestmənt/",
      pos: ["n"], meaning: "投资；投入", meaning_short: "投资",
      root: "由 invest + -ment", derivatives: ["invest v. 投资","investor n. 投资者"],
      examples: [{"en":"Education is a good investment.","cn":"教育是良好的投资。"}],
      frequency: 0, difficulty: 2, book_id: "business"
    },
    {
      id: "w2152", word: "recruit", phonetic_uk: "/rɪˈkruːt/", phonetic_us: "/rɪˈkruːt/",
      pos: ["v","n"], meaning: "招聘；招募；新成员", meaning_short: "招聘",
      root: "源自法语 recrute “新兵”", derivatives: ["recruitment n. 招聘","recruiter n. 招聘者"],
      examples: [{"en":"We need to recruit more engineers.","cn":"我们需要招募更多工程师。"}],
      frequency: 0, difficulty: 2, book_id: "business"
    },
    {
      id: "w2163", word: "religion", phonetic_uk: "/rɪˈlɪdʒən/", phonetic_us: "/rɪˈlɪdʒən/",
      pos: ["n"], meaning: "宗教；宗教信仰；教派", meaning_short: "宗教",
      root: "relig-（约束、崇拜）+ -ion（名词后缀）", derivatives: ["religious 宗教的","religiously 虔诚地"],
      examples: [{"en":"Freedom of religion is a basic right.","cn":"宗教自由是一项基本权利。"}],
      frequency: 0, difficulty: 1, book_id: "business"
    },
    {
      id: "w2174", word: "global", phonetic_uk: "/ˈɡləʊbl/", phonetic_us: "/ˈɡloʊbl/",
      pos: ["adj"], meaning: "全球的；全局的；总体的", meaning_short: "全球的",
      root: "glob-（球）+ -al（形容词后缀）", derivatives: ["globalize 使全球化","globalization 全球化"],
      examples: [{"en":"Global warming is a serious issue.","cn":"全球变暖是一个严重问题。"}],
      frequency: 0, difficulty: 1, book_id: "business"
    },
    {
      id: "w2185", word: "cooperation", phonetic_uk: "/kəʊˌɒpəˈreɪʃn/", phonetic_us: "/koʊˌɑːpəˈreɪʃn/",
      pos: ["n"], meaning: "合作；协作；配合", meaning_short: "合作、协作",
      root: "co-（共同）+ oper-（工作）+ -ation（名词后缀）", derivatives: ["cooperate 合作","cooperative 合作的"],
      examples: [{"en":"International cooperation is vital for climate action.","cn":"国际合作对气候行动至关重要。"}],
      frequency: 0, difficulty: 1, book_id: "business"
    },
    {
      id: "w2196", word: "forest", phonetic_uk: "/ˈfɒrɪst/", phonetic_us: "/ˈfɔːrɪst/",
      pos: ["n"], meaning: "森林；林区", meaning_short: "森林",
      root: "forest-（森林）", derivatives: ["forestry 林业","forester 林务员"],
      examples: [{"en":"The Amazon forest is vital for the planet.","cn":"亚马逊森林对地球至关重要。"}],
      frequency: 0, difficulty: 1, book_id: "business"
    },
    {
      id: "w2207", word: "habitat", phonetic_uk: "/ˈhæbɪtæt/", phonetic_us: "/ˈhæbɪtæt/",
      pos: ["n"], meaning: "栖息地；住处", meaning_short: "栖息地",
      root: "habit-（居住）+ -at（名词后缀）", derivatives: ["habitation 居住","habitant 居民"],
      examples: [{"en":"Protecting the habitat is essential for survival.","cn":"保护栖息地对生存至关重要。"}],
      frequency: 0, difficulty: 1, book_id: "business"
    },
    {
      id: "w2218", word: "medicine", phonetic_uk: "/ˈmedɪsɪn/", phonetic_us: "/ˈmedɪsɪn/",
      pos: ["n"], meaning: "药；医学", meaning_short: "药；医学",
      root: "源自拉丁语 medicina，‘治疗的艺术’。", derivatives: ["medical 医学的","medicinal 药用的"],
      examples: [{"en":"Take this medicine three times a day.","cn":"这个药一天吃三次。"}],
      frequency: 0, difficulty: 1, book_id: "business"
    },
    {
      id: "w2229", word: "tour", phonetic_uk: "/tʊə/", phonetic_us: "/tʊr/",
      pos: ["n","v"], meaning: "旅游；观光", meaning_short: "旅游",
      root: "源自希腊语 tornos‘车床’，后指绕行。", derivatives: ["tourist 游客","tourism 旅游业"],
      examples: [{"en":"We took a guided tour of the city.","cn":"我们参加了城市导览游。"}],
      frequency: 0, difficulty: 1, book_id: "business"
    },
    {
      id: "w2240", word: "fever", phonetic_uk: "/ˈfiːvə/", phonetic_us: "/ˈfiːvər/",
      pos: ["n"], meaning: "发烧；发热", meaning_short: "发烧",
      root: "源自拉丁语 febris‘热’。", derivatives: ["feverish 发烧的","fever pitch 高度兴奋"],
      examples: [{"en":"He has a high fever.","cn":"他发高烧。"}],
      frequency: 0, difficulty: 1, book_id: "business"
    },
    {
      id: "w2251", word: "referee", phonetic_uk: "/ˌrefəˈriː/", phonetic_us: "/ˌrefəˈriː/",
      pos: ["n","v"], meaning: "裁判；仲裁人", meaning_short: "裁判",
      root: "refer（参考）+ee，被指定为参考的人。", derivatives: ["refereeing 裁判工作","referee's whistle 裁判哨"],
      examples: [{"en":"The referee blew the whistle.","cn":"裁判吹响了哨子。"}],
      frequency: 0, difficulty: 2, book_id: "business"
    },
    {
      id: "w2262", word: "camping", phonetic_uk: "/ˈkæmpɪŋ/", phonetic_us: "/ˈkæmpɪŋ/",
      pos: ["n"], meaning: "露营；野营", meaning_short: "露营",
      root: "camp（营地）的动名词形式。", derivatives: ["camper 露营者","campsite 露营地"],
      examples: [{"en":"We went camping in the mountains.","cn":"我们去山里露营了。"}],
      frequency: 0, difficulty: 1, book_id: "business"
    },
    {
      id: "w2273", word: "shy", phonetic_uk: "ʃaɪ", phonetic_us: "ʃaɪ",
      pos: ["adj"], meaning: "害羞的；胆怯的；（动物）易受惊的", meaning_short: "害羞的",
      root: "来自古英语 sceoh（惊恐的）", derivatives: ["shyness 名词，害羞","shyly 副词，害羞地"],
      examples: [{"en":"He is too shy to speak in public.","cn":"他太害羞了，不敢在公共场合讲话。"}],
      frequency: 0, difficulty: 1, book_id: "business"
    },
    {
      id: "w2284", word: "humble", phonetic_uk: "ˈhʌmbl", phonetic_us: "ˈhʌmbl",
      pos: ["adj"], meaning: "谦逊的；卑微的；简陋的", meaning_short: "谦逊的",
      root: "来自拉丁语 humilis（低的）", derivatives: ["humility 名词，谦逊","humbly 副词，谦逊地"],
      examples: [{"en":"He is humble despite his success.","cn":"尽管成功，他依然谦逊。"}],
      frequency: 0, difficulty: 2, book_id: "business"
    },
    {
      id: "w2295", word: "emotional", phonetic_uk: "ɪˈməʊʃənl", phonetic_us: "ɪˈmoʊʃənl",
      pos: ["adj"], meaning: "情感的；情绪化的；易动感情的", meaning_short: "情绪化的",
      root: "emotion（情感）+ -al 形容词后缀", derivatives: ["emotionally 副词，情绪上","emotionality 名词，情绪化"],
      examples: [{"en":"She got very emotional at the wedding.","cn":"她在婚礼上非常激动。"}],
      frequency: 0, difficulty: 2, book_id: "business"
    },
    {
      id: "w2306", word: "helpful", phonetic_uk: "ˈhelpfl", phonetic_us: "ˈhelpfl",
      pos: ["adj"], meaning: "有帮助的；乐于助人的；有益的", meaning_short: "有帮助的",
      root: "help（帮助）+ -ful 形容词后缀", derivatives: ["helpless 形容词，无助的","helpfully 副词，有帮助地"],
      examples: [{"en":"Thank you for your helpful advice.","cn":"感谢你提供的有帮助的建议。"}],
      frequency: 0, difficulty: 1, book_id: "business"
    },
    {
      id: "w2317", word: "sincere", phonetic_uk: "sɪnˈsɪə(r)", phonetic_us: "sɪnˈsɪr",
      pos: ["adj"], meaning: "真诚的；诚挚的；真心实意的", meaning_short: "真诚的",
      root: "来自拉丁语 sincerus（纯洁的）", derivatives: ["sincerely 副词，真诚地","sincerity 名词，真诚"],
      examples: [{"en":"Please accept my sincere apologies.","cn":"请接受我诚挚的道歉。"}],
      frequency: 0, difficulty: 2, book_id: "business"
    },
    {
      id: "w2328", word: "bad", phonetic_uk: "/bæd/", phonetic_us: "/bæd/",
      pos: ["adj"], meaning: "坏的；糟糕的；有害的；不适宜的", meaning_short: "坏的",
      root: "源自中古英语 badde", derivatives: ["badly 糟糕地","worse 更坏的"],
      examples: [{"en":"The weather is bad today.","cn":"今天天气很糟糕。"}],
      frequency: 0, difficulty: 1, book_id: "business"
    },
    {
      id: "w2339", word: "easy", phonetic_uk: "/ˈiːzi/", phonetic_us: "/ˈiːzi/",
      pos: ["adj","adv"], meaning: "容易的；舒适的；容易地", meaning_short: "容易的",
      root: "源自古法语 aisié", derivatives: ["easily 容易地","easiness 容易"],
      examples: [{"en":"This question is easy.","cn":"这个问题很容易。"}],
      frequency: 0, difficulty: 1, book_id: "business"
    },
    {
      id: "w2350", word: "ugly", phonetic_uk: "/ˈʌɡli/", phonetic_us: "/ˈʌɡli/",
      pos: ["adj"], meaning: "丑陋的；难看的；令人厌恶的", meaning_short: "丑陋的",
      root: "源自古诺斯语 uggligr", derivatives: ["ugliness 丑陋","uglier 更丑的"],
      examples: [{"en":"The building is ugly.","cn":"这座建筑很丑。"}],
      frequency: 0, difficulty: 2, book_id: "business"
    },
    {
      id: "w2360", word: "dishonest", phonetic_uk: "/dɪsˈɒnɪst/", phonetic_us: "/dɪsˈɑːnɪst/",
      pos: ["adj"], meaning: "不诚实的；欺诈的", meaning_short: "不诚实的",
      root: "dis- + honest", derivatives: ["dishonesty 不诚实","dishonestly 不诚实地"],
      examples: [{"en":"She is dishonest.","cn":"她不诚实。"}],
      frequency: 0, difficulty: 3, book_id: "business"
    },
    {
      id: "w2370", word: "clean", phonetic_uk: "/kliːn/", phonetic_us: "/kliːn/",
      pos: ["adj","v","adv"], meaning: "干净的；清洁的；打扫；完全地", meaning_short: "干净的",
      root: "源自古英语 clǣne", derivatives: ["cleaner 清洁工","cleanly 干净地"],
      examples: [{"en":"The room is clean.","cn":"房间很干净。"}],
      frequency: 0, difficulty: 1, book_id: "business"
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
      id: "w2109", word: "cheese", phonetic_uk: "tʃiːz", phonetic_us: "tʃiːz",
      pos: ["n"], meaning: "奶酪；干酪", meaning_short: "奶酪",
      root: "源自拉丁语 caseus，经古英语演变。", derivatives: ["cheeseburger 芝士汉堡","cheesy 俗气的；干酪味的"],
      examples: [{"en":"I like cheese on my pizza.","cn":"我喜欢披萨上的奶酪。"}],
      frequency: 0, difficulty: 1, book_id: "cet4"
    },
    {
      id: "w2120", word: "livingroom", phonetic_uk: "ˈlɪvɪŋ ruːm", phonetic_us: "ˈlɪvɪŋ ruːm",
      pos: ["n"], meaning: "客厅；起居室", meaning_short: "客厅",
      root: "living 生活 + room 房间。", derivatives: ["living space 居住空间","living area 生活区"],
      examples: [{"en":"We watch TV in the living room.","cn":"我们在客厅看电视。"}],
      frequency: 0, difficulty: 1, book_id: "cet4"
    },
    {
      id: "w2131", word: "develop", phonetic_uk: "/dɪˈveləp/", phonetic_us: "/dɪˈveləp/",
      pos: ["v"], meaning: "开发；发展；研制；成长", meaning_short: "开发",
      root: "源自法语 développer “展开”", derivatives: ["development n. 发展","developer n. 开发者"],
      examples: [{"en":"We need to develop new products.","cn":"我们需要开发新产品。"}],
      frequency: 0, difficulty: 2, book_id: "cet4"
    },
    {
      id: "w2142", word: "bonus", phonetic_uk: "/ˈbəʊnəs/", phonetic_us: "/ˈboʊnəs/",
      pos: ["n"], meaning: "奖金；红利；额外津贴", meaning_short: "奖金",
      root: "源自拉丁语 bonus “好的”", derivatives: ["bonus payment 奖金支付","bonus card 积分卡"],
      examples: [{"en":"She received a big bonus.","cn":"她得到了一笔大奖金。"}],
      frequency: 0, difficulty: 2, book_id: "cet4"
    },
    {
      id: "w2153", word: "promote", phonetic_uk: "/prəˈməʊt/", phonetic_us: "/prəˈmoʊt/",
      pos: ["v"], meaning: "促进；提升；推销", meaning_short: "促进",
      root: "源自拉丁语 promovere “向前移动”", derivatives: ["promotion n. 晋升；促销","promotional adj. 促销的"],
      examples: [{"en":"They plan to promote the product.","cn":"他们计划推销这个产品。"}],
      frequency: 0, difficulty: 2, book_id: "cet4"
    },
    {
      id: "w2164", word: "festival", phonetic_uk: "/ˈfestɪvl/", phonetic_us: "/ˈfestɪvl/",
      pos: ["n","adj"], meaning: "节日；节庆；喜庆", meaning_short: "节日、节庆",
      root: "fest-（庆祝）+ -ival（名词后缀）", derivatives: ["festive 节日的","festivity 欢庆"],
      examples: [{"en":"The Spring Festival is the most important holiday in China.","cn":"春节是中国最重要的节日。"}],
      frequency: 0, difficulty: 1, book_id: "cet4"
    },
    {
      id: "w2175", word: "local", phonetic_uk: "/ˈləʊkl/", phonetic_us: "/ˈloʊkl/",
      pos: ["adj","n"], meaning: "当地的；本地的；局部", meaning_short: "当地的、局部",
      root: "loc-（地方）+ -al（形容词后缀）", derivatives: ["location 位置","localize 使本地化"],
      examples: [{"en":"Support local businesses whenever possible.","cn":"尽可能支持本地企业。"}],
      frequency: 0, difficulty: 1, book_id: "cet4"
    },
    {
      id: "w2186", word: "social", phonetic_uk: "/ˈsəʊʃl/", phonetic_us: "/ˈsoʊʃl/",
      pos: ["adj"], meaning: "社会的；社交的；群居的", meaning_short: "社会的、社交",
      root: "soci-（同伴）+ -al（形容词后缀）", derivatives: ["socialize 社交","society 社会"],
      examples: [{"en":"Social media connects people worldwide.","cn":"社交媒体连接世界各地的人。"}],
      frequency: 0, difficulty: 1, book_id: "cet4"
    },
    {
      id: "w2197", word: "ocean", phonetic_uk: "/ˈəʊʃn/", phonetic_us: "/ˈoʊʃn/",
      pos: ["n"], meaning: "海洋；大海；大量", meaning_short: "海洋",
      root: "ocean-（海洋）", derivatives: ["oceanic 海洋的","oceanography 海洋学"],
      examples: [{"en":"The ocean covers most of Earth's surface.","cn":"海洋覆盖了地球大部分表面。"}],
      frequency: 0, difficulty: 1, book_id: "cet4"
    },
    {
      id: "w2208", word: "bus", phonetic_uk: "/bʌs/", phonetic_us: "/bʌs/",
      pos: ["n"], meaning: "公交车；公共汽车", meaning_short: "公交车",
      root: "源自拉丁语 omnibus，‘为所有人’。", derivatives: ["bus stop 公交站","busing 用公交车运送"],
      examples: [{"en":"I take the bus to work every day.","cn":"我每天坐公交车上班。"}],
      frequency: 0, difficulty: 1, book_id: "cet4"
    },
    {
      id: "w2219", word: "patient", phonetic_uk: "/ˈpeɪʃnt/", phonetic_us: "/ˈpeɪʃnt/",
      pos: ["n","adj"], meaning: "病人；耐心的", meaning_short: "病人；耐心",
      root: "源自拉丁语 pati‘忍受’，指‘忍受病痛的人’。", derivatives: ["patience 耐心","impatient 不耐烦的"],
      examples: [{"en":"The patient is recovering well.","cn":"病人恢复得很好。"}],
      frequency: 0, difficulty: 1, book_id: "cet4"
    },
    {
      id: "w2230", word: "ticket", phonetic_uk: "/ˈtɪkɪt/", phonetic_us: "/ˈtɪkɪt/",
      pos: ["n","v"], meaning: "票；罚单", meaning_short: "票；罚单",
      root: "源自法语 étiquette‘标签’，变体。", derivatives: ["ticket office 售票处","ticketing 售票"],
      examples: [{"en":"I bought a ticket for the concert.","cn":"我买了一张音乐会门票。"}],
      frequency: 0, difficulty: 1, book_id: "cet4"
    },
    {
      id: "w2241", word: "headache", phonetic_uk: "/ˈhedeɪk/", phonetic_us: "/ˈhedeɪk/",
      pos: ["n"], meaning: "头痛", meaning_short: "头痛",
      root: "head（头）+ache（痛）的组合。", derivatives: ["headachy 头痛的","headache pill 头痛药"],
      examples: [{"en":"I have a terrible headache.","cn":"我头痛得厉害。"}],
      frequency: 0, difficulty: 1, book_id: "cet4"
    },
    {
      id: "w2252", word: "coach", phonetic_uk: "/kəʊtʃ/", phonetic_us: "/koʊtʃ/",
      pos: ["n","v"], meaning: "教练；长途客车；指导", meaning_short: "教练；客车",
      root: "源自匈牙利语 kocsi‘马车’，后指运输和训练。", derivatives: ["coaching 辅导","head coach 主教练"],
      examples: [{"en":"Our coach trained us hard.","cn":"我们的教练训练我们很严格。"}],
      frequency: 0, difficulty: 1, book_id: "cet4"
    },
    {
      id: "w2263", word: "hiking", phonetic_uk: "/ˈhaɪkɪŋ/", phonetic_us: "/ˈhaɪkɪŋ/",
      pos: ["n","v"], meaning: "远足；徒步旅行", meaning_short: "远足",
      root: "hike（远足）的动名词形式。", derivatives: ["hiker 徒步者","hike trail 徒步小径"],
      examples: [{"en":"Hiking is a great way to stay fit.","cn":"远足是保持健康的好方式。"}],
      frequency: 0, difficulty: 1, book_id: "cet4"
    },
    {
      id: "w2274", word: "kind", phonetic_uk: "kaɪnd", phonetic_us: "kaɪnd",
      pos: ["adj","n"], meaning: "友善的；亲切的；种类；类似的人或事", meaning_short: "友善的",
      root: "来自古英语 cynd（出身、种类）", derivatives: ["kindness 名词，善良","kindly 副词/形容词，友善地/亲切的"],
      examples: [{"en":"She is a kind person who helps everyone.","cn":"她是个友善的人，帮助每个人。"}],
      frequency: 0, difficulty: 1, book_id: "cet4"
    },
    {
      id: "w2285", word: "confident", phonetic_uk: "ˈkɒnfɪdənt", phonetic_us: "ˈkɑːnfɪdənt",
      pos: ["adj"], meaning: "自信的；有把握的；确信的", meaning_short: "自信的",
      root: "con-（加强）+ fid（相信）+ -ent 形容词后缀", derivatives: ["confidence 名词，自信","confidently 副词，自信地"],
      examples: [{"en":"She is confident about her future.","cn":"她对未来充满信心。"}],
      frequency: 0, difficulty: 2, book_id: "cet4"
    },
    {
      id: "w2296", word: "sensitive", phonetic_uk: "ˈsensətɪv", phonetic_us: "ˈsensətɪv",
      pos: ["adj"], meaning: "敏感的；易受伤害的；灵敏的", meaning_short: "敏感的",
      root: "sense（感觉）+ -itive 形容词后缀", derivatives: ["sensitivity 名词，敏感","sensitively 副词，敏感地"],
      examples: [{"en":"Don't be so sensitive to criticism.","cn":"对批评别这么敏感。"}],
      frequency: 0, difficulty: 2, book_id: "cet4"
    },
    {
      id: "w2307", word: "respectful", phonetic_uk: "rɪˈspektfl", phonetic_us: "rɪˈspektfl",
      pos: ["adj"], meaning: "尊敬的；有礼貌的；恭敬的", meaning_short: "尊敬的",
      root: "respect（尊敬）+ -ful 形容词后缀", derivatives: ["respect 名词/动词，尊敬","respectfully 副词，恭敬地"],
      examples: [{"en":"Be respectful to your elders.","cn":"对长辈要尊敬。"}],
      frequency: 0, difficulty: 2, book_id: "cet4"
    },
    {
      id: "w2318", word: "modest", phonetic_uk: "ˈmɒdɪst", phonetic_us: "ˈmɑːdɪst",
      pos: ["adj"], meaning: "谦虚的；朴素的；适度的", meaning_short: "谦虚的",
      root: "来自拉丁语 modestus（有节制的）", derivatives: ["modesty 名词，谦虚","modestly 副词，谦虚地"],
      examples: [{"en":"She is modest about her achievements.","cn":"她对自己的成就很谦虚。"}],
      frequency: 0, difficulty: 2, book_id: "cet4"
    },
    {
      id: "w2329", word: "new", phonetic_uk: "/njuː/", phonetic_us: "/nuː/",
      pos: ["adj"], meaning: "新的；新鲜的；新近的", meaning_short: "新的",
      root: "源自古英语 nīwe", derivatives: ["newly 新近地","news 新闻"],
      examples: [{"en":"I bought a new car.","cn":"我买了一辆新车。"}],
      frequency: 0, difficulty: 1, book_id: "cet4"
    },
    {
      id: "w2340", word: "hard", phonetic_uk: "/hɑːd/", phonetic_us: "/hɑːrd/",
      pos: ["adj","adv"], meaning: "困难的；硬的；努力的；努力地", meaning_short: "困难的",
      root: "源自古英语 heard", derivatives: ["hardly 几乎不","harder 更努力的"],
      examples: [{"en":"The exam was hard.","cn":"考试很难。"}],
      frequency: 0, difficulty: 1, book_id: "cet4"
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
      id: "w2110", word: "chicken", phonetic_uk: "ˈtʃɪkɪn", phonetic_us: "ˈtʃɪkɪn",
      pos: ["n","adj"], meaning: "鸡；鸡肉；胆小的", meaning_short: "鸡；鸡肉",
      root: "古英语 cicen，指幼鸟。", derivatives: ["chickenpox 水痘","chickenhearted 胆小的"],
      examples: [{"en":"We had fried chicken for dinner.","cn":"晚餐我们吃了炸鸡。"}],
      frequency: 0, difficulty: 1, book_id: "cet6"
    },
    {
      id: "w2121", word: "window", phonetic_uk: "ˈwɪndəʊ", phonetic_us: "ˈwɪndoʊ",
      pos: ["n"], meaning: "窗户；窗口", meaning_short: "窗户",
      root: "古英语 windeage，意为风之眼。", derivatives: ["windowpane 窗玻璃","windowsill 窗台"],
      examples: [{"en":"Open the window, please.","cn":"请打开窗户。"}],
      frequency: 0, difficulty: 1, book_id: "cet6"
    },
    {
      id: "w2132", word: "program", phonetic_uk: "/ˈprəʊɡræm/", phonetic_us: "/ˈproʊɡræm/",
      pos: ["n","v"], meaning: "程序；项目；节目；编程", meaning_short: "程序；项目",
      root: "源自希腊语 programma “书写公告”", derivatives: ["programmer n. 程序员","programming n. 编程"],
      examples: [{"en":"He wrote a computer program.","cn":"他写了一个计算机程序。"}],
      frequency: 0, difficulty: 2, book_id: "cet6"
    },
    {
      id: "w2143", word: "goal", phonetic_uk: "/ɡəʊl/", phonetic_us: "/ɡoʊl/",
      pos: ["n"], meaning: "目标；球门；得分", meaning_short: "目标",
      root: "源自古英语 gol “边界”", derivatives: ["goalie n. 守门员","goal-oriented 目标导向的"],
      examples: [{"en":"Set realistic goals.","cn":"设定现实的目标。"}],
      frequency: 0, difficulty: 1, book_id: "cet6"
    },
    {
      id: "w2154", word: "collaborate", phonetic_uk: "/kəˈlæbəreɪt/", phonetic_us: "/kəˈlæbəreɪt/",
      pos: ["v"], meaning: "合作；协作", meaning_short: "合作",
      root: "源自拉丁语 collaborare “共同工作”", derivatives: ["collaboration n. 合作","collaborative adj. 协作的"],
      examples: [{"en":"The teams will collaborate on the project.","cn":"各团队将合作完成该项目。"}],
      frequency: 0, difficulty: 2, book_id: "cet6"
    },
    {
      id: "w2165", word: "art", phonetic_uk: "/ɑːt/", phonetic_us: "/ɑːrt/",
      pos: ["n"], meaning: "艺术；美术；技艺", meaning_short: "艺术、美术",
      root: "art-（技能、艺术）", derivatives: ["artistic 艺术的","artist 艺术家"],
      examples: [{"en":"She appreciates modern art.","cn":"她欣赏现代艺术。"}],
      frequency: 0, difficulty: 1, book_id: "cet6"
    },
    {
      id: "w2176", word: "urban", phonetic_uk: "/ˈɜːbən/", phonetic_us: "/ˈɜːrbən/",
      pos: ["adj"], meaning: "城市的；都市的", meaning_short: "城市的",
      root: "urb-（城市）+ -an（形容词后缀）", derivatives: ["urbanize 城市化","urbanism 都市化"],
      examples: [{"en":"Urban life can be fast-paced.","cn":"都市生活可能节奏快。"}],
      frequency: 0, difficulty: 1, book_id: "cet6"
    },
    {
      id: "w2187", word: "cultural", phonetic_uk: "/ˈkʌltʃərəl/", phonetic_us: "/ˈkʌltʃərəl/",
      pos: ["adj"], meaning: "文化的；教养的", meaning_short: "文化的",
      root: "cult-（培养）+ -ural（形容词后缀）", derivatives: ["culturally 文化上","culture 文化"],
      examples: [{"en":"Cultural exchange promotes understanding.","cn":"文化交流促进理解。"}],
      frequency: 0, difficulty: 1, book_id: "cet6"
    },
    {
      id: "w2198", word: "mountain", phonetic_uk: "/ˈmaʊntən/", phonetic_us: "/ˈmaʊntən/",
      pos: ["n"], meaning: "山；山脉；大量", meaning_short: "山、山脉",
      root: "mount-（上升）+ -ain（名词后缀）", derivatives: ["mountainous 多山的","mountaineer 登山者"],
      examples: [{"en":"The mountain is covered with snow.","cn":"这座山被雪覆盖。"}],
      frequency: 0, difficulty: 1, book_id: "cet6"
    },
    {
      id: "w2209", word: "car", phonetic_uk: "/kɑː/", phonetic_us: "/kɑːr/",
      pos: ["n"], meaning: "汽车；小轿车", meaning_short: "汽车",
      root: "源自拉丁语 carrum，意为‘四轮车’。", derivatives: ["car park 停车场","carwash 洗车"],
      examples: [{"en":"She bought a new car last week.","cn":"她上周买了辆新车。"}],
      frequency: 0, difficulty: 1, book_id: "cet6"
    },
    {
      id: "w2220", word: "surgery", phonetic_uk: "/ˈsɜːdʒəri/", phonetic_us: "/ˈsɜːrdʒəri/",
      pos: ["n"], meaning: "外科手术；诊所", meaning_short: "手术",
      root: "源自希腊语 cheirourgia‘手工作’。", derivatives: ["surgeon 外科医生","surgical 外科的"],
      examples: [{"en":"He underwent surgery on his knee.","cn":"他接受了膝盖手术。"}],
      frequency: 0, difficulty: 2, book_id: "cet6"
    },
    {
      id: "w2231", word: "passport", phonetic_uk: "/ˈpɑːspɔːt/", phonetic_us: "/ˈpæspɔːrt/",
      pos: ["n"], meaning: "护照", meaning_short: "护照",
      root: "pass（通过）+port（港口），通过港口的证件。", derivatives: ["passport control 护照检查","passport holder 护照持有者"],
      examples: [{"en":"You need a passport to travel abroad.","cn":"出国旅行需要护照。"}],
      frequency: 0, difficulty: 1, book_id: "cet6"
    },
    {
      id: "w2242", word: "stomach", phonetic_uk: "/ˈstʌmək/", phonetic_us: "/ˈstʌmək/",
      pos: ["n"], meaning: "胃；腹部", meaning_short: "胃",
      root: "源自希腊语 stomakhos‘食道’，后指胃。", derivatives: ["stomachache 胃痛","stomach ulcer 胃溃疡"],
      examples: [{"en":"My stomach hurts.","cn":"我胃痛。"}],
      frequency: 0, difficulty: 1, book_id: "cet6"
    },
    {
      id: "w2253", word: "competition", phonetic_uk: "/ˌkɒmpəˈtɪʃn/", phonetic_us: "/ˌkɑːmpəˈtɪʃn/",
      pos: ["n"], meaning: "竞赛；竞争", meaning_short: "竞赛",
      root: "拉丁语 competere‘共同追求’+tion。", derivatives: ["compete 竞争","competitive 竞争的"],
      examples: [{"en":"She won the swimming competition.","cn":"她赢得了游泳比赛。"}],
      frequency: 0, difficulty: 2, book_id: "cet6"
    },
    {
      id: "w2264", word: "cycling", phonetic_uk: "/ˈsaɪklɪŋ/", phonetic_us: "/ˈsaɪklɪŋ/",
      pos: ["n","v"], meaning: "骑自行车；骑行", meaning_short: "骑行",
      root: "cycle（车辆）的动名词形式。", derivatives: ["cyclist 骑手","cycle lane 自行车道"],
      examples: [{"en":"Cycling is popular in the city.","cn":"骑行在城市很受欢迎。"}],
      frequency: 0, difficulty: 1, book_id: "cet6"
    },
    {
      id: "w2275", word: "friendly", phonetic_uk: "ˈfrendli", phonetic_us: "ˈfrendli",
      pos: ["adj"], meaning: "友好的；友善的；亲切的", meaning_short: "友好的",
      root: "friend（朋友）+ -ly 形容词后缀", derivatives: ["friendliness 名词，友好","unfriendly 形容词，不友好的"],
      examples: [{"en":"The locals are very friendly to tourists.","cn":"当地人对游客很友好。"}],
      frequency: 0, difficulty: 1, book_id: "cet6"
    },
    {
      id: "w2286", word: "jealous", phonetic_uk: "ˈdʒeləs", phonetic_us: "ˈdʒeləs",
      pos: ["adj"], meaning: "嫉妒的；吃醋的；珍惜的", meaning_short: "嫉妒的",
      root: "来自希腊语 zelos（热情）", derivatives: ["jealousy 名词，嫉妒","jealously 副词，嫉妒地"],
      examples: [{"en":"He is jealous of his brother's success.","cn":"他嫉妒哥哥的成功。"}],
      frequency: 0, difficulty: 2, book_id: "cet6"
    },
    {
      id: "w2297", word: "stubborn", phonetic_uk: "ˈstʌbən", phonetic_us: "ˈstʌbərn",
      pos: ["adj"], meaning: "固执的；顽固的；难对付的", meaning_short: "固执的",
      root: "来自中古英语 stoburn（顽固）", derivatives: ["stubbornly 副词，固执地","stubbornness 名词，顽固"],
      examples: [{"en":"He is too stubborn to change his mind.","cn":"他太固执，不肯改变主意。"}],
      frequency: 0, difficulty: 2, book_id: "cet6"
    },
    {
      id: "w2308", word: "tolerant", phonetic_uk: "ˈtɒlərənt", phonetic_us: "ˈtɑːlərənt",
      pos: ["adj"], meaning: "宽容的；容忍的；有耐受力的", meaning_short: "宽容的",
      root: "来自拉丁语 tolerare（忍受），-ant 形容词后缀", derivatives: ["tolerance 名词，宽容","tolerantly 副词，宽容地"],
      examples: [{"en":"She is tolerant of different opinions.","cn":"她容忍不同意见。"}],
      frequency: 0, difficulty: 2, book_id: "cet6"
    },
    {
      id: "w2319", word: "arrogant", phonetic_uk: "ˈærəɡənt", phonetic_us: "ˈærəɡənt",
      pos: ["adj"], meaning: "傲慢的；自大的；目中无人的", meaning_short: "傲慢的",
      root: "来自拉丁语 arrogare（要求），-ant 形容词后缀", derivatives: ["arrogance 名词，傲慢","arrogantly 副词，傲慢地"],
      examples: [{"en":"His arrogant attitude annoyed everyone.","cn":"他傲慢的态度惹恼了大家。"}],
      frequency: 0, difficulty: 2, book_id: "cet6"
    },
    {
      id: "w2330", word: "old", phonetic_uk: "/əʊld/", phonetic_us: "/oʊld/",
      pos: ["adj"], meaning: "老的；旧的；古老的；年长的", meaning_short: "老的",
      root: "源自古英语 ald", derivatives: ["older 更老的","elder 年长者"],
      examples: [{"en":"This is an old book.","cn":"这是一本旧书。"}],
      frequency: 0, difficulty: 1, book_id: "cet6"
    },
    {
      id: "w2341", word: "early", phonetic_uk: "/ˈɜːli/", phonetic_us: "/ˈɜːrli/",
      pos: ["adj","adv"], meaning: "早的；早期的；提早地", meaning_short: "早的",
      root: "源自古英语 ǣrlīce", derivatives: ["earlier 更早的","earliest 最早的"],
      examples: [{"en":"She gets up early.","cn":"她起得很早。"}],
      frequency: 0, difficulty: 1, book_id: "cet6"
    },
    {
      id: "w2351", word: "busy", phonetic_uk: "/ˈbɪzi/", phonetic_us: "/ˈbɪzi/",
      pos: ["adj"], meaning: "忙碌的；热闹的；占线的", meaning_short: "忙碌的",
      root: "源自古英语 bisig", derivatives: ["business 生意","busily 忙碌地"],
      examples: [{"en":"I am busy now.","cn":"我现在很忙。"}],
      frequency: 0, difficulty: 1, book_id: "cet6"
    },
    {
      id: "w2361", word: "smart", phonetic_uk: "/smɑːt/", phonetic_us: "/smɑːrt/",
      pos: ["adj","v"], meaning: "聪明的；时髦的；刺痛", meaning_short: "聪明的",
      root: "源自古英语 smeart", derivatives: ["smartly 聪明地","smartness 聪明"],
      examples: [{"en":"He is a smart student.","cn":"他是个聪明的学生。"}],
      frequency: 0, difficulty: 1, book_id: "cet6"
    },
    {
      id: "w2371", word: "dirty", phonetic_uk: "/ˈdɜːti/", phonetic_us: "/ˈdɜːrti/",
      pos: ["adj","v"], meaning: "脏的；下流的；弄脏", meaning_short: "脏的",
      root: "源自古英语 dritan", derivatives: ["dirt 污垢","dirtiness 肮脏"],
      examples: [{"en":"His hands are dirty.","cn":"他的手很脏。"}],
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
      id: "w2111", word: "fish", phonetic_uk: "fɪʃ", phonetic_us: "fɪʃ",
      pos: ["n","v"], meaning: "鱼；鱼肉；钓鱼", meaning_short: "鱼；钓鱼",
      root: "古英语 fisc，源自原始日耳曼语。", derivatives: ["fisherman 渔夫","fishing 钓鱼"],
      examples: [{"en":"They went fishing in the lake.","cn":"他们去湖里钓鱼。"}],
      frequency: 0, difficulty: 1, book_id: "daily"
    },
    {
      id: "w2122", word: "door", phonetic_uk: "dɔː(r)", phonetic_us: "dɔːr",
      pos: ["n"], meaning: "门；门口；途径", meaning_short: "门",
      root: "古英语 duru，源自原始日耳曼语。", derivatives: ["doorbell 门铃","doorknob 门把手"],
      examples: [{"en":"Please close the door.","cn":"请关门。"}],
      frequency: 0, difficulty: 1, book_id: "daily"
    },
    {
      id: "w2133", word: "code", phonetic_uk: "/kəʊd/", phonetic_us: "/koʊd/",
      pos: ["n","v"], meaning: "代码；密码；编码", meaning_short: "代码",
      root: "源自拉丁语 codex “书”", derivatives: ["decode v. 解码","encode v. 编码"],
      examples: [{"en":"The code contains a bug.","cn":"代码中有一个错误。"}],
      frequency: 0, difficulty: 2, book_id: "daily"
    },
    {
      id: "w2144", word: "task", phonetic_uk: "/tɑːsk/", phonetic_us: "/tæsk/",
      pos: ["n","v"], meaning: "任务；工作；分派任务", meaning_short: "任务",
      root: "源自中世纪拉丁语 tasca “税、任务”", derivatives: ["task force 特别工作组","taskmaster n. 监工"],
      examples: [{"en":"Complete the task on time.","cn":"按时完成任务。"}],
      frequency: 0, difficulty: 1, book_id: "daily"
    },
    {
      id: "w2155", word: "communicate", phonetic_uk: "/kəˈmjuːnɪkeɪt/", phonetic_us: "/kəˈmjuːnɪkeɪt/",
      pos: ["v"], meaning: "沟通；交流；传达", meaning_short: "沟通",
      root: "源自拉丁语 communicare “分享”", derivatives: ["communication n. 交流","communicative adj. 健谈的"],
      examples: [{"en":"Good leaders communicate clearly.","cn":"好的领导者沟通清晰。"}],
      frequency: 0, difficulty: 2, book_id: "daily"
    },
    {
      id: "w2166", word: "music", phonetic_uk: "/ˈmjuːzɪk/", phonetic_us: "/ˈmjuːzɪk/",
      pos: ["n"], meaning: "音乐；乐曲；美妙的声音", meaning_short: "音乐",
      root: "mus-（缪斯）+ -ic（名词后缀）", derivatives: ["musical 音乐的","musician 音乐家"],
      examples: [{"en":"Music can soothe the soul.","cn":"音乐能抚慰灵魂。"}],
      frequency: 0, difficulty: 1, book_id: "daily"
    },
    {
      id: "w2177", word: "rural", phonetic_uk: "/ˈrʊərəl/", phonetic_us: "/ˈrʊrəl/",
      pos: ["adj"], meaning: "乡村的；农村的；田园的", meaning_short: "乡村的",
      root: "rur-（乡村）+ -al（形容词后缀）", derivatives: ["rurality 乡村性","ruralize 农村化"],
      examples: [{"en":"They moved from the city to a rural area.","cn":"他们从城市搬到了农村地区。"}],
      frequency: 0, difficulty: 1, book_id: "daily"
    },
    {
      id: "w2188", word: "natural", phonetic_uk: "/ˈnætʃrəl/", phonetic_us: "/ˈnætʃərəl/",
      pos: ["adj"], meaning: "自然的；天然的；天生的", meaning_short: "自然的、天然",
      root: "nat-（出生）+ -ural（形容词后缀）", derivatives: ["naturally 自然地","naturalize 使入籍"],
      examples: [{"en":"This is a natural phenomenon.","cn":"这是一种自然现象。"}],
      frequency: 0, difficulty: 1, book_id: "daily"
    },
    {
      id: "w2199", word: "river", phonetic_uk: "/ˈrɪvə(r)/", phonetic_us: "/ˈrɪvər/",
      pos: ["n"], meaning: "河流；江；水道", meaning_short: "河流",
      root: "riv-（河岸）+ -er（名词后缀）", derivatives: ["riverine 河边的","riverside 河畔"],
      examples: [{"en":"The river flows through the city.","cn":"这条河流经城市。"}],
      frequency: 0, difficulty: 1, book_id: "daily"
    },
    {
      id: "w2210", word: "train", phonetic_uk: "/treɪn/", phonetic_us: "/treɪn/",
      pos: ["n","v"], meaning: "火车；训练", meaning_short: "火车；训练",
      root: "源自拉丁语 trahere，‘拉、拖’；引申为‘一系列’。", derivatives: ["training 训练","trainer 教练"],
      examples: [{"en":"The train to London leaves at six.","cn":"去伦敦的火车六点出发。"}],
      frequency: 0, difficulty: 1, book_id: "daily"
    },
    {
      id: "w2221", word: "symptom", phonetic_uk: "/ˈsɪmptəm/", phonetic_us: "/ˈsɪmptəm/",
      pos: ["n"], meaning: "症状；征兆", meaning_short: "症状",
      root: "源自希腊语 symptoma‘偶然发生的事’。", derivatives: ["symptomatic 有症状的","asymptomatic 无症状的"],
      examples: [{"en":"Fever is a common symptom of the flu.","cn":"发烧是流感的常见症状。"}],
      frequency: 0, difficulty: 2, book_id: "daily"
    },
    {
      id: "w2232", word: "luggage", phonetic_uk: "/ˈlʌɡɪdʒ/", phonetic_us: "/ˈlʌɡɪdʒ/",
      pos: ["n"], meaning: "行李", meaning_short: "行李",
      root: "源自 lug（拖拽）+age，拖着的物品。", derivatives: ["luggage rack 行李架","luggage cart 行李车"],
      examples: [{"en":"Where is my luggage?","cn":"我的行李在哪里？"}],
      frequency: 0, difficulty: 1, book_id: "daily"
    },
    {
      id: "w2243", word: "dentist", phonetic_uk: "/ˈdentɪst/", phonetic_us: "/ˈdentɪst/",
      pos: ["n"], meaning: "牙医", meaning_short: "牙医",
      root: "源自拉丁语 dens‘牙齿’+ist（人）。", derivatives: ["dentistry 牙科","dental 牙齿的"],
      examples: [{"en":"I need to see a dentist.","cn":"我需要看牙医。"}],
      frequency: 0, difficulty: 1, book_id: "daily"
    },
    {
      id: "w2254", word: "score", phonetic_uk: "/skɔː/", phonetic_us: "/skɔːr/",
      pos: ["n","v"], meaning: "比分；得分；乐谱", meaning_short: "得分",
      root: "源自古挪威语 skor‘刻痕’，记录比赛。", derivatives: ["scorer 得分者","scoreboard 记分牌"],
      examples: [{"en":"What's the score?","cn":"比分是多少？"}],
      frequency: 0, difficulty: 1, book_id: "daily"
    },
    {
      id: "w2265", word: "happy", phonetic_uk: "ˈhæpi", phonetic_us: "ˈhæpi",
      pos: ["adj"], meaning: "高兴的；幸福的；幸运的", meaning_short: "高兴的",
      root: "来自古英语 hap（运气），-y 形容词后缀", derivatives: ["happily 副词，快乐地","happiness 名词，幸福"],
      examples: [{"en":"She felt happy after hearing the good news.","cn":"听到好消息后她感到很高兴。"}],
      frequency: 0, difficulty: 1, book_id: "daily"
    },
    {
      id: "w2276", word: "polite", phonetic_uk: "pəˈlaɪt", phonetic_us: "pəˈlaɪt",
      pos: ["adj"], meaning: "有礼貌的；客气的；文雅的", meaning_short: "有礼貌的",
      root: "来自拉丁语 politus（打磨过的）", derivatives: ["politely 副词，有礼貌地","politeness 名词，礼貌"],
      examples: [{"en":"It's polite to say thank you.","cn":"说谢谢是礼貌的。"}],
      frequency: 0, difficulty: 1, book_id: "daily"
    },
    {
      id: "w2287", word: "impatient", phonetic_uk: "ɪmˈpeɪʃnt", phonetic_us: "ɪmˈpeɪʃnt",
      pos: ["adj"], meaning: "不耐烦的；急躁的；渴望的", meaning_short: "不耐烦的",
      root: "im-（否定）+ patient（耐心的）", derivatives: ["impatience 名词，不耐烦","impatiently 副词，不耐烦地"],
      examples: [{"en":"He became impatient waiting for the bus.","cn":"等公车时他不耐烦了。"}],
      frequency: 0, difficulty: 2, book_id: "daily"
    },
    {
      id: "w2298", word: "optimistic", phonetic_uk: "ˌɒptɪˈmɪstɪk", phonetic_us: "ˌɑːptɪˈmɪstɪk",
      pos: ["adj"], meaning: "乐观的；积极向上的", meaning_short: "乐观的",
      root: "来自拉丁语 optimus（最好的），-istic 形容词后缀", derivatives: ["optimism 名词，乐观","optimistically 副词，乐观地"],
      examples: [{"en":"She is optimistic about the future.","cn":"她对未来很乐观。"}],
      frequency: 0, difficulty: 2, book_id: "daily"
    },
    {
      id: "w2309", word: "grateful", phonetic_uk: "ˈɡreɪtfl", phonetic_us: "ˈɡreɪtfl",
      pos: ["adj"], meaning: "感激的；感谢的；令人愉快的", meaning_short: "感激的",
      root: "来自拉丁语 gratus（感激的），-ful 形容词后缀", derivatives: ["gratefully 副词，感激地","gratitude 名词，感激"],
      examples: [{"en":"I am grateful for your help.","cn":"我很感激你的帮助。"}],
      frequency: 0, difficulty: 1, book_id: "daily"
    },
    {
      id: "w2320", word: "cynical", phonetic_uk: "ˈsɪnɪkl", phonetic_us: "ˈsɪnɪkl",
      pos: ["adj"], meaning: "愤世嫉俗的；冷嘲热讽的；怀疑的", meaning_short: "愤世嫉俗的",
      root: "来自希腊语 kynikos（犬儒的）", derivatives: ["cynicism 名词，犬儒主义","cynically 副词，愤世嫉俗地"],
      examples: [{"en":"He has a cynical view of politics.","cn":"他对政治持愤世嫉俗的观点。"}],
      frequency: 0, difficulty: 3, book_id: "daily"
    },
    {
      id: "w2331", word: "big", phonetic_uk: "/bɪɡ/", phonetic_us: "/bɪɡ/",
      pos: ["adj"], meaning: "大的；重大的；重要的", meaning_short: "大的",
      root: "源自中古英语 bigge", derivatives: ["bigger 更大的","biggest 最大的"],
      examples: [{"en":"He has a big house.","cn":"他有一栋大房子。"}],
      frequency: 0, difficulty: 1, book_id: "daily"
    },
    {
      id: "w2342", word: "late", phonetic_uk: "/leɪt/", phonetic_us: "/leɪt/",
      pos: ["adj","adv"], meaning: "迟的；晚的；已故的；迟地", meaning_short: "迟的",
      root: "源自古英语 læt", derivatives: ["later 更晚的","latest 最新的"],
      examples: [{"en":"He came late.","cn":"他来晚了。"}],
      frequency: 0, difficulty: 1, book_id: "daily"
    },
    {
      id: "w2352", word: "free", phonetic_uk: "/friː/", phonetic_us: "/friː/",
      pos: ["adj","adv","v"], meaning: "自由的；免费的；空闲的；自由地；释放", meaning_short: "自由的",
      root: "源自古英语 frēo", derivatives: ["freedom 自由","freely 自由地"],
      examples: [{"en":"Are you free tomorrow?","cn":"你明天有空吗？"}],
      frequency: 0, difficulty: 1, book_id: "daily"
    },
    {
      id: "w2362", word: "foolish", phonetic_uk: "/ˈfuːlɪʃ/", phonetic_us: "/ˈfuːlɪʃ/",
      pos: ["adj"], meaning: "愚蠢的；傻的；可笑的", meaning_short: "愚蠢的",
      root: "fool + -ish", derivatives: ["foolishly 愚蠢地","foolishness 愚蠢"],
      examples: [{"en":"It was a foolish mistake.","cn":"那是一个愚蠢的错误。"}],
      frequency: 0, difficulty: 2, book_id: "daily"
    },
    {
      id: "w2372", word: "hot", phonetic_uk: "/hɒt/", phonetic_us: "/hɑːt/",
      pos: ["adj","v"], meaning: "热的；辣的；热门的；加热", meaning_short: "热的",
      root: "源自古英语 hāt", derivatives: ["heat 热","hotter 更热的"],
      examples: [{"en":"The soup is hot.","cn":"汤很烫。"}],
      frequency: 0, difficulty: 1, book_id: "daily"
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
      id: "w2112", word: "meal", phonetic_uk: "miːl", phonetic_us: "miːl",
      pos: ["n"], meaning: "一餐；膳食；粗粉", meaning_short: "一餐",
      root: "古英语 mæl，意为用餐时间。", derivatives: ["meal ticket 饭票","mealtime 进餐时间"],
      examples: [{"en":"We enjoy a big meal on weekends.","cn":"周末我们享用大餐。"}],
      frequency: 0, difficulty: 1, book_id: "gaokao"
    },
    {
      id: "w2123", word: "garden", phonetic_uk: "ˈɡɑːdn", phonetic_us: "ˈɡɑːrdn",
      pos: ["n","v"], meaning: "花园；菜园；从事园艺", meaning_short: "花园",
      root: "源自日耳曼语 gart，意为围篱。", derivatives: ["gardener 园丁","gardening 园艺"],
      examples: [{"en":"My mother has a rose garden.","cn":"我妈妈有一个玫瑰园。"}],
      frequency: 0, difficulty: 1, book_id: "gaokao"
    },
    {
      id: "w2134", word: "system", phonetic_uk: "/ˈsɪstəm/", phonetic_us: "/ˈsɪstəm/",
      pos: ["n"], meaning: "系统；体系；制度", meaning_short: "系统",
      root: "源自希腊语 systema “组合”", derivatives: ["systematic adj. 系统的","ecosystem n. 生态系统"],
      examples: [{"en":"The new system is efficient.","cn":"新系统效率很高。"}],
      frequency: 0, difficulty: 2, book_id: "gaokao"
    },
    {
      id: "w2145", word: "deadline", phonetic_uk: "/ˈdedlaɪn/", phonetic_us: "/ˈdedlaɪn/",
      pos: ["n"], meaning: "截止日期；最后期限", meaning_short: "截止日期",
      root: "dead + line，原指囚犯越线即死", derivatives: ["deadline-driven 以截止日期为导向的","miss deadline 错过截止日期"],
      examples: [{"en":"The deadline is tomorrow.","cn":"截止日期是明天。"}],
      frequency: 0, difficulty: 2, book_id: "gaokao"
    },
    {
      id: "w2156", word: "nature", phonetic_uk: "/ˈneɪtʃə(r)/", phonetic_us: "/ˈneɪtʃər/",
      pos: ["n"], meaning: "自然；自然界；天性；本性", meaning_short: "自然、天性",
      root: "nat-（出生、产生）+ -ure（名词后缀）", derivatives: ["natural 自然的","naturally 自然地"],
      examples: [{"en":"We should protect nature for future generations.","cn":"我们应该为后代保护自然。"}],
      frequency: 0, difficulty: 1, book_id: "gaokao"
    },
    {
      id: "w2167", word: "literature", phonetic_uk: "/ˈlɪtrətʃə(r)/", phonetic_us: "/ˈlɪtərətʃər/",
      pos: ["n"], meaning: "文学；文献；著作", meaning_short: "文学、文献",
      root: "liter-（字母、文字）+ -ature（名词后缀）", derivatives: ["literary 文学的","literate 有文化的"],
      examples: [{"en":"He studied English literature at university.","cn":"他在大学学习英国文学。"}],
      frequency: 0, difficulty: 1, book_id: "gaokao"
    },
    {
      id: "w2178", word: "population", phonetic_uk: "/ˌpɒpjuˈleɪʃn/", phonetic_us: "/ˌpɑːpjuˈleɪʃn/",
      pos: ["n"], meaning: "人口；种群；全体居民", meaning_short: "人口",
      root: "popul-（人民）+ -ation（名词后缀）", derivatives: ["populate 居住于","popular 受欢迎的"],
      examples: [{"en":"The population of the city is growing fast.","cn":"这个城市的人口增长很快。"}],
      frequency: 0, difficulty: 1, book_id: "gaokao"
    },
    {
      id: "w2189", word: "environmental", phonetic_uk: "/ɪnˌvaɪrənˈmentl/", phonetic_us: "/ɪnˌvaɪrənˈmentl/",
      pos: ["adj"], meaning: "环境的；有关环境的", meaning_short: "环境的",
      root: "environ（环绕）+ -mental（形容词后缀）", derivatives: ["environmentally 环境上","environment 环境"],
      examples: [{"en":"We face serious environmental problems.","cn":"我们面临严重的环境问题。"}],
      frequency: 0, difficulty: 1, book_id: "gaokao"
    },
    {
      id: "w2200", word: "biodiversity", phonetic_uk: "/ˌbaɪəʊdaɪˈvɜːsəti/", phonetic_us: "/ˌbaɪoʊdaɪˈvɜːrsəti/",
      pos: ["n"], meaning: "生物多样性", meaning_short: "生物多样性",
      root: "bio-（生命）+ diversity（多样性）", derivatives: ["biodiverse 生物多样化的","biodiversity-rich 生物多样性丰富的"],
      examples: [{"en":"Biodiversity is essential for ecosystem health.","cn":"生物多样性对生态系统健康至关重要。"}],
      frequency: 0, difficulty: 1, book_id: "gaokao"
    },
    {
      id: "w2211", word: "airplane", phonetic_uk: "/ˈeəpleɪn/", phonetic_us: "/ˈerpleɪn/",
      pos: ["n"], meaning: "飞机", meaning_short: "飞机",
      root: "air-（空气）+plane（平面，机翼），指飞行器。", derivatives: ["airport 机场","airline 航空公司"],
      examples: [{"en":"The airplane landed safely.","cn":"飞机安全着陆了。"}],
      frequency: 0, difficulty: 1, book_id: "gaokao"
    },
    {
      id: "w2222", word: "exercises", phonetic_uk: "/ˈeksəsaɪzɪz/", phonetic_us: "/ˈeksərsaɪzɪz/",
      pos: ["n","v"], meaning: "运动；练习（exercise的复数/第三人称）", meaning_short: "运动；练习",
      root: "源自拉丁语 exercitium‘操练’。", derivatives: ["exercise 锻炼","exercising 锻炼（动名词）"],
      examples: [{"en":"Daily exercises keep you healthy.","cn":"日常锻炼让你健康。"}],
      frequency: 0, difficulty: 1, book_id: "gaokao"
    },
    {
      id: "w2233", word: "hotel", phonetic_uk: "/həʊˈtel/", phonetic_us: "/hoʊˈtel/",
      pos: ["n"], meaning: "旅馆；酒店", meaning_short: "酒店",
      root: "源自古法语 hostel‘招待所’的变体。", derivatives: ["hotelier 旅馆老板","hotel chain 连锁酒店"],
      examples: [{"en":"We stayed at a five-star hotel.","cn":"我们住在一家五星级酒店。"}],
      frequency: 0, difficulty: 1, book_id: "gaokao"
    },
    {
      id: "w2244", word: "camera", phonetic_uk: "/ˈkæmərə/", phonetic_us: "/ˈkæmərə/",
      pos: ["n"], meaning: "照相机；摄像机", meaning_short: "相机",
      root: "源自拉丁语 camera obscura‘暗室’，转义为相机。", derivatives: ["cameraman 摄影师","camera work 摄影技巧"],
      examples: [{"en":"She took a photo with her camera.","cn":"她用相机拍了张照片。"}],
      frequency: 0, difficulty: 1, book_id: "gaokao"
    },
    {
      id: "w2255", word: "win", phonetic_uk: "/wɪn/", phonetic_us: "/wɪn/",
      pos: ["v","n"], meaning: "赢；胜利", meaning_short: "赢",
      root: "源自古英语 winnan‘奋斗、征服’。", derivatives: ["winner 获胜者","winning 获胜的"],
      examples: [{"en":"Our team won the game.","cn":"我们队赢了比赛。"}],
      frequency: 0, difficulty: 1, book_id: "gaokao"
    },
    {
      id: "w2266", word: "sad", phonetic_uk: "sæd", phonetic_us: "sæd",
      pos: ["adj"], meaning: "悲伤的；令人难过的；糟糕的", meaning_short: "悲伤的",
      root: "来自古英语 sæd（满足的），后转义为悲伤", derivatives: ["sadness 名词，悲伤","sadly 副词，悲伤地"],
      examples: [{"en":"He was sad because his dog died.","cn":"他因为狗死了而悲伤。"}],
      frequency: 0, difficulty: 1, book_id: "gaokao"
    },
    {
      id: "w2277", word: "honest", phonetic_uk: "ˈɒnɪst", phonetic_us: "ˈɑːnɪst",
      pos: ["adj"], meaning: "诚实的；正直的；坦率的", meaning_short: "诚实的",
      root: "来自拉丁语 honestus（荣誉的）", derivatives: ["honesty 名词，诚实","honestly 副词，诚实地"],
      examples: [{"en":"He is honest and never lies.","cn":"他诚实，从不说谎。"}],
      frequency: 0, difficulty: 1, book_id: "gaokao"
    },
    {
      id: "w2288", word: "reliable", phonetic_uk: "rɪˈlaɪəbl", phonetic_us: "rɪˈlaɪəbl",
      pos: ["adj"], meaning: "可靠的；可信赖的；可信的", meaning_short: "可靠的",
      root: "rely（依赖）+ -able 形容词后缀", derivatives: ["reliability 名词，可靠性","reliably 副词，可靠地"],
      examples: [{"en":"She is a reliable friend.","cn":"她是个可靠的朋友。"}],
      frequency: 0, difficulty: 2, book_id: "gaokao"
    },
    {
      id: "w2299", word: "pessimistic", phonetic_uk: "ˌpesɪˈmɪstɪk", phonetic_us: "ˌpesɪˈmɪstɪk",
      pos: ["adj"], meaning: "悲观的；消极的", meaning_short: "悲观的",
      root: "来自拉丁语 pessimus（最坏的），-istic 形容词后缀", derivatives: ["pessimism 名词，悲观","pessimistically 副词，悲观地"],
      examples: [{"en":"Don't be so pessimistic; things will improve.","cn":"别这么悲观，事情会好转的。"}],
      frequency: 0, difficulty: 2, book_id: "gaokao"
    },
    {
      id: "w2310", word: "trusting", phonetic_uk: "ˈtrʌstɪŋ", phonetic_us: "ˈtrʌstɪŋ",
      pos: ["adj"], meaning: "信任的；轻信的；不怀疑的", meaning_short: "信任的",
      root: "trust（信任）+ -ing 形容词后缀", derivatives: ["trust 名词/动词，信任","trustfully 副词，信任地"],
      examples: [{"en":"She has a trusting nature.","cn":"她天性信任别人。"}],
      frequency: 0, difficulty: 2, book_id: "gaokao"
    },
    {
      id: "w2321", word: "affectionate", phonetic_uk: "əˈfekʃənət", phonetic_us: "əˈfekʃənət",
      pos: ["adj"], meaning: "深情的；温柔的；慈爱的", meaning_short: "深情的",
      root: "affection（感情）+ -ate 形容词后缀", derivatives: ["affection 名词，感情","affectionately 副词，深情地"],
      examples: [{"en":"She gave her son an affectionate hug.","cn":"她深情地拥抱了儿子。"}],
      frequency: 0, difficulty: 2, book_id: "gaokao"
    },
    {
      id: "w2332", word: "small", phonetic_uk: "/smɔːl/", phonetic_us: "/smɔːl/",
      pos: ["adj"], meaning: "小的；少的；小型的", meaning_short: "小的",
      root: "源自古英语 smæl", derivatives: ["smaller 更小的","smallest 最小的"],
      examples: [{"en":"She lives in a small town.","cn":"她住在一个小镇上。"}],
      frequency: 0, difficulty: 1, book_id: "gaokao"
    },
    {
      id: "w2343", word: "near", phonetic_uk: "/nɪə/", phonetic_us: "/nɪr/",
      pos: ["adj","adv","prep"], meaning: "近的；亲近的；在附近；接近", meaning_short: "近的",
      root: "源自古英语 nēar", derivatives: ["nearby 附近的","nearly 几乎"],
      examples: [{"en":"The store is near my house.","cn":"商店在我家附近。"}],
      frequency: 0, difficulty: 1, book_id: "gaokao"
    },
    {
      id: "w2353", word: "important", phonetic_uk: "/ɪmˈpɔːtnt/", phonetic_us: "/ɪmˈpɔːrtnt/",
      pos: ["adj"], meaning: "重要的；重大的；有势力的", meaning_short: "重要的",
      root: "源自拉丁语 importare", derivatives: ["importance 重要性","importantly 重要地"],
      examples: [{"en":"This is an important meeting.","cn":"这是一个重要的会议。"}],
      frequency: 0, difficulty: 2, book_id: "gaokao"
    },
    {
      id: "w2363", word: "rich", phonetic_uk: "/rɪtʃ/", phonetic_us: "/rɪtʃ/",
      pos: ["adj","n"], meaning: "富有的；丰富的；富饶的；富人", meaning_short: "富有的",
      root: "源自古英语 rīce", derivatives: ["riches 财富","richly 丰富地"],
      examples: [{"en":"He is very rich.","cn":"他很富有。"}],
      frequency: 0, difficulty: 1, book_id: "gaokao"
    },
    {
      id: "w2373", word: "cold", phonetic_uk: "/kəʊld/", phonetic_us: "/koʊld/",
      pos: ["adj","n"], meaning: "冷的；寒冷的；冷淡的；感冒", meaning_short: "冷的",
      root: "源自古英语 cald", derivatives: ["coldness 寒冷","coldly 冷淡地"],
      examples: [{"en":"It is cold outside.","cn":"外面很冷。"}],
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
      id: "w2113", word: "pizza", phonetic_uk: "ˈpiːtsə", phonetic_us: "ˈpiːtsə",
      pos: ["n"], meaning: "披萨；比萨饼", meaning_short: "披萨",
      root: "源自意大利语 pizza，可能来自拉丁语。", derivatives: ["pizza dough 披萨面团","pizza parlor 披萨店"],
      examples: [{"en":"We ordered a pizza for dinner.","cn":"我们晚餐点了一份披萨。"}],
      frequency: 0, difficulty: 1, book_id: "gre"
    },
    {
      id: "w2124", word: "campus", phonetic_uk: "ˈkæmpəs", phonetic_us: "ˈkæmpəs",
      pos: ["n"], meaning: "校园；大学校区", meaning_short: "校园",
      root: "源自拉丁语 campus，意为田野。", derivatives: ["campus life 校园生活","campus tour 校园参观"],
      examples: [{"en":"The campus is beautiful in autumn.","cn":"秋天的校园很美。"}],
      frequency: 0, difficulty: 1, book_id: "gre"
    },
    {
      id: "w2135", word: "process", phonetic_uk: "/ˈprəʊses/", phonetic_us: "/ˈprɑːses/",
      pos: ["n","v"], meaning: "过程；流程；处理", meaning_short: "过程",
      root: "源自拉丁语 processus “前进”", derivatives: ["processing n. 处理","procession n. 行列"],
      examples: [{"en":"The data is processed daily.","cn":"数据每天处理。"}],
      frequency: 0, difficulty: 2, book_id: "gre"
    },
    {
      id: "w2146", word: "schedule", phonetic_uk: "/ˈʃedjuːl/", phonetic_us: "/ˈskedʒuːl/",
      pos: ["n","v"], meaning: "时间表；日程；安排", meaning_short: "日程",
      root: "源自拉丁语 schedula “小纸片”", derivatives: ["scheduled adj. 预定的","scheduling n. 调度"],
      examples: [{"en":"Let's check the schedule.","cn":"让我们看看日程安排。"}],
      frequency: 0, difficulty: 2, book_id: "gre"
    },
    {
      id: "w2157", word: "environment", phonetic_uk: "/ɪnˈvaɪrənmənt/", phonetic_us: "/ɪnˈvaɪrənmənt/",
      pos: ["n"], meaning: "环境；周围状况；自然环境", meaning_short: "环境",
      root: "environ（环绕）+ -ment（名词后缀）", derivatives: ["environmental 环境的","environmentally 环境上地"],
      examples: [{"en":"Pollution is damaging the environment.","cn":"污染正在破坏环境。"}],
      frequency: 0, difficulty: 1, book_id: "gre"
    },
    {
      id: "w2168", word: "climate", phonetic_uk: "/ˈklaɪmət/", phonetic_us: "/ˈklaɪmət/",
      pos: ["n"], meaning: "气候；风气；潮流", meaning_short: "气候、风气",
      root: "clim-（倾斜、地区）+ -ate（名词后缀）", derivatives: ["climatic 气候的","climatology 气候学"],
      examples: [{"en":"Climate change is a global challenge.","cn":"气候变化是一项全球性挑战。"}],
      frequency: 0, difficulty: 1, book_id: "gre"
    },
    {
      id: "w2179", word: "diversity", phonetic_uk: "/daɪˈvɜːsəti/", phonetic_us: "/daɪˈvɜːrsəti/",
      pos: ["n"], meaning: "多样性；差异；不同", meaning_short: "多样性",
      root: "di-（分开）+ vers-（转）+ -ity（名词后缀）", derivatives: ["diverse 多样的","diversify 使多样化"],
      examples: [{"en":"Cultural diversity enriches our society.","cn":"文化多样性丰富了我们的社会。"}],
      frequency: 0, difficulty: 1, book_id: "gre"
    },
    {
      id: "w2190", word: "sustainable", phonetic_uk: "/səˈsteɪnəbl/", phonetic_us: "/səˈsteɪnəbl/",
      pos: ["adj"], meaning: "可持续的；合理利用的", meaning_short: "可持续的",
      root: "sustain（维持）+ -able（可……的）", derivatives: ["sustainability 可持续性","sustainably 可持续地"],
      examples: [{"en":"Sustainable development is a global goal.","cn":"可持续发展是一项全球目标。"}],
      frequency: 0, difficulty: 1, book_id: "gre"
    },
    {
      id: "w2201", word: "ecosystem", phonetic_uk: "/ˈiːkəʊsɪstəm/", phonetic_us: "/ˈiːkoʊsɪstəm/",
      pos: ["n"], meaning: "生态系统", meaning_short: "生态系统",
      root: "eco-（生态）+ system（系统）", derivatives: ["ecological 生态的","ecologically 生态上"],
      examples: [{"en":"Coral reefs are a fragile ecosystem.","cn":"珊瑚礁是一个脆弱的生态系统。"}],
      frequency: 0, difficulty: 1, book_id: "gre"
    },
    {
      id: "w2212", word: "taxi", phonetic_uk: "/ˈtæksi/", phonetic_us: "/ˈtæksi/",
      pos: ["n"], meaning: "出租车；计程车", meaning_short: "出租车",
      root: "源于 taximeter（计程表）的简写。", derivatives: ["taxicab 出租汽车","taximeter 计程器"],
      examples: [{"en":"Let's take a taxi to the hotel.","cn":"我们打车去酒店吧。"}],
      frequency: 0, difficulty: 1, book_id: "gre"
    },
    {
      id: "w2223", word: "sport", phonetic_uk: "/spɔːt/", phonetic_us: "/spɔːrt/",
      pos: ["n","v"], meaning: "体育运动；炫耀", meaning_short: "体育运动",
      root: "源自拉丁语 disportare‘消遣’，去掉dis-。", derivatives: ["sportsman 运动员","sporting 有体育精神的"],
      examples: [{"en":"Football is a popular sport.","cn":"足球是一项受欢迎的运动。"}],
      frequency: 0, difficulty: 1, book_id: "gre"
    },
    {
      id: "w2234", word: "beach", phonetic_uk: "/biːtʃ/", phonetic_us: "/biːtʃ/",
      pos: ["n","v"], meaning: "海滩；沙滩", meaning_short: "海滩",
      root: "源自古英语 bece，可能源自凯尔特语。", derivatives: ["beach ball 沙滩球","beachfront 海滨地区"],
      examples: [{"en":"We spent the day at the beach.","cn":"我们在海滩度过了一天。"}],
      frequency: 0, difficulty: 1, book_id: "gre"
    },
    {
      id: "w2245", word: "map", phonetic_uk: "/mæp/", phonetic_us: "/mæp/",
      pos: ["n","v"], meaning: "地图；绘制地图", meaning_short: "地图",
      root: "源自拉丁语 mappa‘布、餐巾’，后指地图。", derivatives: ["mapping 绘制地图","map reader 地图阅读器"],
      examples: [{"en":"Let's look at the map.","cn":"我们看看地图。"}],
      frequency: 0, difficulty: 1, book_id: "gre"
    },
    {
      id: "w2256", word: "lose", phonetic_uk: "/luːz/", phonetic_us: "/luːz/",
      pos: ["v"], meaning: "失去；输掉", meaning_short: "输；失去",
      root: "源自古英语 losian‘丢失’。", derivatives: ["loser 失败者","loss 损失"],
      examples: [{"en":"Don't lose hope.","cn":"不要失去希望。"}],
      frequency: 0, difficulty: 1, book_id: "gre"
    },
    {
      id: "w2267", word: "angry", phonetic_uk: "ˈæŋɡri", phonetic_us: "ˈæŋɡri",
      pos: ["adj"], meaning: "生气的；愤怒的；（伤口）发炎的", meaning_short: "生气的",
      root: "来自 anger（愤怒）+ -y 形容词后缀", derivatives: ["angrily 副词，愤怒地","anger 名词，愤怒"],
      examples: [{"en":"Don't be angry with me, I didn't mean it.","cn":"别生我的气，我不是故意的。"}],
      frequency: 0, difficulty: 1, book_id: "gre"
    },
    {
      id: "w2278", word: "lazy", phonetic_uk: "ˈleɪzi", phonetic_us: "ˈleɪzi",
      pos: ["adj"], meaning: "懒惰的；慵懒的；缓慢的", meaning_short: "懒惰的",
      root: "可能来自低地德语 lasich（懒散的）", derivatives: ["laziness 名词，懒惰","lazily 副词，懒惰地"],
      examples: [{"en":"She is too lazy to get up early.","cn":"她太懒了，起不来早。"}],
      frequency: 0, difficulty: 1, book_id: "gre"
    },
    {
      id: "w2289", word: "thoughtful", phonetic_uk: "ˈθɔːtfl", phonetic_us: "ˈθɔːtfl",
      pos: ["adj"], meaning: "体贴的；深思的；周到的", meaning_short: "体贴的",
      root: "thought（思想）+ -ful 形容词后缀", derivatives: ["thoughtfully 副词，体贴地","thoughtfulness 名词，体贴"],
      examples: [{"en":"It was thoughtful of you to bring flowers.","cn":"你带花来真是体贴。"}],
      frequency: 0, difficulty: 2, book_id: "gre"
    },
    {
      id: "w2300", word: "anxious", phonetic_uk: "ˈæŋkʃəs", phonetic_us: "ˈæŋkʃəs",
      pos: ["adj"], meaning: "焦虑的；担忧的；渴望的", meaning_short: "焦虑的",
      root: "来自拉丁语 anxius（忧虑的）", derivatives: ["anxiety 名词，焦虑","anxiously 副词，焦虑地"],
      examples: [{"en":"He was anxious about the exam results.","cn":"他很担心考试成绩。"}],
      frequency: 0, difficulty: 2, book_id: "gre"
    },
    {
      id: "w2311", word: "spoiled", phonetic_uk: "spɔɪld", phonetic_us: "spɔɪld",
      pos: ["adj"], meaning: "被宠坏的；被惯坏的；变质了的", meaning_short: "被宠坏的",
      root: "spoil（溺爱）+ -ed 形容词后缀", derivatives: ["spoil 动词，溺爱","spoiling 名词，溺爱"],
      examples: [{"en":"That child is spoiled by his parents.","cn":"那孩子被父母宠坏了。"}],
      frequency: 0, difficulty: 1, book_id: "gre"
    },
    {
      id: "w2322", word: "caring", phonetic_uk: "ˈkeərɪŋ", phonetic_us: "ˈkerɪŋ",
      pos: ["adj"], meaning: "关心的；有爱心的；体贴的", meaning_short: "关心的",
      root: "care（关心）+ -ing 形容词后缀", derivatives: ["care 动词/名词，关心","caregiver 名词，照护者"],
      examples: [{"en":"He is a caring husband.","cn":"他是个体贴的丈夫。"}],
      frequency: 0, difficulty: 1, book_id: "gre"
    },
    {
      id: "w2333", word: "long", phonetic_uk: "/lɒŋ/", phonetic_us: "/lɔːŋ/",
      pos: ["adj","adv"], meaning: "长的；长期的；长久", meaning_short: "长的",
      root: "源自古英语 lang", derivatives: ["length 长度","longer 更长的"],
      examples: [{"en":"This is a long road.","cn":"这是一条长路。"}],
      frequency: 0, difficulty: 1, book_id: "gre"
    },
    {
      id: "w2344", word: "far", phonetic_uk: "/fɑː/", phonetic_us: "/fɑːr/",
      pos: ["adj","adv"], meaning: "远的；遥远的；远地", meaning_short: "远的",
      root: "源自古英语 feorr", derivatives: ["farther 更远的","farthest 最远的"],
      examples: [{"en":"The school is far from here.","cn":"学校离这里很远。"}],
      frequency: 0, difficulty: 1, book_id: "gre"
    },
    {
      id: "w2354", word: "possible", phonetic_uk: "/ˈpɒsəbl/", phonetic_us: "/ˈpɑːsəbl/",
      pos: ["adj"], meaning: "可能的；潜在的；合理的", meaning_short: "可能的",
      root: "源自拉丁语 possibilis", derivatives: ["possibility 可能性","possibly 可能地"],
      examples: [{"en":"It is possible to succeed.","cn":"成功是可能的。"}],
      frequency: 0, difficulty: 2, book_id: "gre"
    },
    {
      id: "w2364", word: "poor", phonetic_uk: "/pɔː/", phonetic_us: "/pʊr/",
      pos: ["adj"], meaning: "贫穷的；可怜的；贫乏的", meaning_short: "贫穷的",
      root: "源自古法语 povre", derivatives: ["poverty 贫穷","poorly 贫乏地"],
      examples: [{"en":"They are poor.","cn":"他们很穷。"}],
      frequency: 0, difficulty: 1, book_id: "gre"
    },
    {
      id: "w2374", word: "warm", phonetic_uk: "/wɔːm/", phonetic_us: "/wɔːrm/",
      pos: ["adj","v"], meaning: "温暖的；热情的；使温暖", meaning_short: "温暖的",
      root: "源自古英语 wearm", derivatives: ["warmth 温暖","warmly 温暖地"],
      examples: [{"en":"The room is warm.","cn":"房间很暖和。"}],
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
      id: "w2114", word: "sandwich", phonetic_uk: "ˈsænwɪtʃ", phonetic_us: "ˈsænwɪtʃ",
      pos: ["n","v"], meaning: "三明治；夹在其中", meaning_short: "三明治",
      root: "以 Sandwich 伯爵命名。", derivatives: ["sandwich bar 三明治店","sandwiched 夹在中间的"],
      examples: [{"en":"He made a ham sandwich.","cn":"他做了一个火腿三明治。"}],
      frequency: 0, difficulty: 1, book_id: "ielts"
    },
    {
      id: "w2125", word: "leader", phonetic_uk: "/ˈliːdə/", phonetic_us: "/ˈliːdər/",
      pos: ["n"], meaning: "领导者；领袖；首领", meaning_short: "领导者",
      root: "由 lead + -er 构成", derivatives: ["lead v. 领导","leadership n. 领导力"],
      examples: [{"en":"She is a natural leader.","cn":"她天生是个领导者。"}],
      frequency: 0, difficulty: 1, book_id: "ielts"
    },
    {
      id: "w2136", word: "management", phonetic_uk: "/ˈmænɪdʒmənt/", phonetic_us: "/ˈmænɪdʒmənt/",
      pos: ["n"], meaning: "管理；经营；管理层", meaning_short: "管理",
      root: "由 manage + -ment", derivatives: ["manage v. 管理","manager n. 经理"],
      examples: [{"en":"Good management is vital.","cn":"良好的管理至关重要。"}],
      frequency: 0, difficulty: 2, book_id: "ielts"
    },
    {
      id: "w2147", word: "efficient", phonetic_uk: "/ɪˈfɪʃnt/", phonetic_us: "/ɪˈfɪʃnt/",
      pos: ["adj"], meaning: "高效的；有效率的", meaning_short: "高效",
      root: "源自拉丁语 efficere “完成”", derivatives: ["efficiency n. 效率","inefficient adj. 低效的"],
      examples: [{"en":"This method is efficient.","cn":"这个方法很高效。"}],
      frequency: 0, difficulty: 2, book_id: "ielts"
    },
    {
      id: "w2158", word: "community", phonetic_uk: "/kəˈmjuːnəti/", phonetic_us: "/kəˈmjuːnəti/",
      pos: ["n"], meaning: "社区；社会；团体；共同体", meaning_short: "社区、团体",
      root: "commun-（共同的）+ -ity（名词后缀）", derivatives: ["communal 公共的","community-based 以社区为基础的"],
      examples: [{"en":"The community came together to clean the park.","cn":"社区居民一起清理公园。"}],
      frequency: 0, difficulty: 1, book_id: "ielts"
    },
    {
      id: "w2169", word: "pollution", phonetic_uk: "/pəˈluːʃn/", phonetic_us: "/pəˈluːʃn/",
      pos: ["n"], meaning: "污染；污染物；玷污", meaning_short: "污染",
      root: "pollut-（弄脏）+ -ion（名词后缀）", derivatives: ["pollute 污染","pollutant 污染物"],
      examples: [{"en":"Air pollution harms our health.","cn":"空气污染危害我们的健康。"}],
      frequency: 0, difficulty: 1, book_id: "ielts"
    },
    {
      id: "w2180", word: "equality", phonetic_uk: "/iˈkwɒləti/", phonetic_us: "/iˈkwɑːləti/",
      pos: ["n"], meaning: "平等；相等；均等", meaning_short: "平等",
      root: "equ-（相等）+ -ality（名词后缀）", derivatives: ["equal 平等的","egalitarian 平等主义"],
      examples: [{"en":"Equality of opportunity is important.","cn":"机会平等很重要。"}],
      frequency: 0, difficulty: 1, book_id: "ielts"
    },
    {
      id: "w2191", word: "renewable", phonetic_uk: "/rɪˈnjuːəbl/", phonetic_us: "/rɪˈnuːəbl/",
      pos: ["adj"], meaning: "可再生的；可更新的", meaning_short: "可再生的",
      root: "re-（重新）+ new（新的）+ -able（可）", derivatives: ["renew 更新","renewably 可再生地"],
      examples: [{"en":"Renewable energy includes solar and wind power.","cn":"可再生能源包括太阳能和风能。"}],
      frequency: 0, difficulty: 1, book_id: "ielts"
    },
    {
      id: "w2202", word: "carbon", phonetic_uk: "/ˈkɑːbən/", phonetic_us: "/ˈkɑːrbən/",
      pos: ["n"], meaning: "碳；炭；复写纸", meaning_short: "碳",
      root: "carbon-（碳）", derivatives: ["carbonate 碳酸盐","carboniferous 含碳的"],
      examples: [{"en":"We need to cut carbon emissions.","cn":"我们需要减少碳排放。"}],
      frequency: 0, difficulty: 1, book_id: "ielts"
    },
    {
      id: "w2213", word: "subway", phonetic_uk: "/ˈsʌbweɪ/", phonetic_us: "/ˈsʌbweɪ/",
      pos: ["n"], meaning: "地铁；地下通道", meaning_short: "地铁",
      root: "sub-（下）+way（路），地下之路。", derivatives: ["subway station 地铁站","subway line 地铁线路"],
      examples: [{"en":"The subway is crowded during rush hour.","cn":"高峰时段地铁很拥挤。"}],
      frequency: 0, difficulty: 1, book_id: "ielts"
    },
    {
      id: "w2224", word: "gym", phonetic_uk: "/dʒɪm/", phonetic_us: "/dʒɪm/",
      pos: ["n"], meaning: "健身房；体育馆", meaning_short: "健身房",
      root: "源自 gymnasium 的缩写，希腊语‘锻炼的地方’。", derivatives: ["gymnastics 体操","gymnasium 体育馆"],
      examples: [{"en":"I go to the gym every morning.","cn":"我每天早上去健身房。"}],
      frequency: 0, difficulty: 1, book_id: "ielts"
    },
    {
      id: "w2235", word: "traffic", phonetic_uk: "/ˈtræfɪk/", phonetic_us: "/ˈtræfɪk/",
      pos: ["n"], meaning: "交通；流动的车辆", meaning_short: "交通",
      root: "源自法语 trafique‘贸易’，后指道路使用。", derivatives: ["traffic jam 交通堵塞","traffic light 红绿灯"],
      examples: [{"en":"There is heavy traffic on the highway.","cn":"高速公路上交通拥堵。"}],
      frequency: 0, difficulty: 1, book_id: "ielts"
    },
    {
      id: "w2246", word: "guidance", phonetic_uk: "/ˈɡaɪdns/", phonetic_us: "/ˈɡaɪdns/",
      pos: ["n"], meaning: "指导；引导", meaning_short: "指导",
      root: "guide（指导）+ance，名词后缀。", derivatives: ["guide 向导","guideline 指导方针"],
      examples: [{"en":"You need some guidance for this task.","cn":"你完成这个任务需要一些指导。"}],
      frequency: 0, difficulty: 2, book_id: "ielts"
    },
    {
      id: "w2257", word: "health", phonetic_uk: "/helθ/", phonetic_us: "/helθ/",
      pos: ["n"], meaning: "健康；卫生", meaning_short: "健康",
      root: "源自古英语 hælth，与 whole（完整）相关。", derivatives: ["healthy 健康的","healthcare 医疗保健"],
      examples: [{"en":"Health is more important than money.","cn":"健康比金钱重要。"}],
      frequency: 0, difficulty: 1, book_id: "ielts"
    },
    {
      id: "w2268", word: "afraid", phonetic_uk: "əˈfreɪd", phonetic_us: "əˈfreɪd",
      pos: ["adj"], meaning: "害怕的；担心的；恐怕", meaning_short: "害怕的",
      root: "来自古法语 esfreer（使害怕），前缀 a-", derivatives: ["fear 名词/动词，恐惧","fearful 形容词，害怕的"],
      examples: [{"en":"I am afraid of spiders.","cn":"我害怕蜘蛛。"}],
      frequency: 0, difficulty: 1, book_id: "ielts"
    },
    {
      id: "w2279", word: "brave", phonetic_uk: "breɪv", phonetic_us: "breɪv",
      pos: ["adj","v"], meaning: "勇敢的；无畏的；勇敢面对", meaning_short: "勇敢的",
      root: "来自意大利语 bravo（勇敢的）", derivatives: ["bravery 名词，勇敢","bravely 副词，勇敢地"],
      examples: [{"en":"The brave firefighter saved the child.","cn":"勇敢的消防员救出了孩子。"}],
      frequency: 0, difficulty: 1, book_id: "ielts"
    },
    {
      id: "w2290", word: "rude", phonetic_uk: "ruːd", phonetic_us: "ruːd",
      pos: ["adj"], meaning: "粗鲁的；无礼的；简陋的", meaning_short: "粗鲁的",
      root: "来自拉丁语 rudis（未加工的）", derivatives: ["rudely 副词，粗鲁地","rudeness 名词，粗鲁"],
      examples: [{"en":"It's rude to interrupt others.","cn":"打断别人是不礼貌的。"}],
      frequency: 0, difficulty: 1, book_id: "ielts"
    },
    {
      id: "w2301", word: "depressed", phonetic_uk: "dɪˈprest", phonetic_us: "dɪˈprest",
      pos: ["adj"], meaning: "沮丧的；抑郁的；萧条的", meaning_short: "沮丧的",
      root: "de-（向下）+ press（压）+ -ed 形容词后缀", derivatives: ["depression 名词，抑郁","depress 动词，使沮丧"],
      examples: [{"en":"She felt depressed after losing her job.","cn":"失业后她感到沮丧。"}],
      frequency: 0, difficulty: 2, book_id: "ielts"
    },
    {
      id: "w2312", word: "competitive", phonetic_uk: "kəmˈpetətɪv", phonetic_us: "kəmˈpetətɪv",
      pos: ["adj"], meaning: "竞争的；好竞争的；有竞争力的", meaning_short: "好竞争的",
      root: "compete（竞争）+ -itive 形容词后缀", derivatives: ["competition 名词，竞争","competitively 副词，竞争地"],
      examples: [{"en":"He is very competitive in sports.","cn":"他在运动方面非常好胜。"}],
      frequency: 0, difficulty: 2, book_id: "ielts"
    },
    {
      id: "w2323", word: "selfless", phonetic_uk: "ˈselfləs", phonetic_us: "ˈselfləs",
      pos: ["adj"], meaning: "无私的；忘我的；只顾他人的", meaning_short: "无私的",
      root: "self（自己）+ -less 否定后缀", derivatives: ["selflessly 副词，无私地","selflessness 名词，无私"],
      examples: [{"en":"Her selfless act saved the child.","cn":"她无私的行为救了孩子。"}],
      frequency: 0, difficulty: 2, book_id: "ielts"
    },
    {
      id: "w2334", word: "short", phonetic_uk: "/ʃɔːt/", phonetic_us: "/ʃɔːrt/",
      pos: ["adj","adv"], meaning: "短的；矮的；不足的；短暂地", meaning_short: "短的",
      root: "源自古英语 sceort", derivatives: ["shortness 短小","shortly 不久"],
      examples: [{"en":"He is short.","cn":"他个子矮。"}],
      frequency: 0, difficulty: 1, book_id: "ielts"
    },
    {
      id: "w2345", word: "right", phonetic_uk: "/raɪt/", phonetic_us: "/raɪt/",
      pos: ["adj","adv","n"], meaning: "正确的；右边的；权利；正确地", meaning_short: "正确的",
      root: "源自古英语 riht", derivatives: ["rightly 正确地","rightness 正义"],
      examples: [{"en":"You are right.","cn":"你是对的。"}],
      frequency: 0, difficulty: 1, book_id: "ielts"
    },
    {
      id: "w2355", word: "impossible", phonetic_uk: "/ɪmˈpɒsəbl/", phonetic_us: "/ɪmˈpɑːsəbl/",
      pos: ["adj"], meaning: "不可能的；难以忍受的", meaning_short: "不可能的",
      root: "im-（不）+ possible", derivatives: ["impossibility 不可能","impossibly 不可能地"],
      examples: [{"en":"That seems impossible.","cn":"那似乎不可能。"}],
      frequency: 0, difficulty: 2, book_id: "ielts"
    },
    {
      id: "w2365", word: "strong", phonetic_uk: "/strɒŋ/", phonetic_us: "/strɔːŋ/",
      pos: ["adj"], meaning: "强壮的；强大的；坚强的", meaning_short: "强壮的",
      root: "源自古英语 strang", derivatives: ["strength 力量","strongly 强烈地"],
      examples: [{"en":"He is strong.","cn":"他很强壮。"}],
      frequency: 0, difficulty: 1, book_id: "ielts"
    },
    {
      id: "w2375", word: "cool", phonetic_uk: "/kuːl/", phonetic_us: "/kuːl/",
      pos: ["adj","v","adv"], meaning: "凉爽的；酷的；冷静的；使变凉", meaning_short: "凉爽的",
      root: "源自古英语 cōl", derivatives: ["coolness 凉爽","cooler 更凉爽的"],
      examples: [{"en":"It's cool today.","cn":"今天很凉爽。"}],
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
      id: "w2115", word: "homework", phonetic_uk: "ˈhəʊmwɜːk", phonetic_us: "ˈhoʊmwɜːrk",
      pos: ["n"], meaning: "家庭作业", meaning_short: "作业",
      root: "home 家 + work 工作。", derivatives: ["homework help 作业帮助","homework assignment 作业任务"],
      examples: [{"en":"I do my homework after dinner.","cn":"晚饭后我做作业。"}],
      frequency: 0, difficulty: 1, book_id: "kaoyan"
    },
    {
      id: "w2126", word: "employee", phonetic_uk: "/ɪmˈplɔɪiː/", phonetic_us: "/ɪmˈplɔɪiː/",
      pos: ["n"], meaning: "雇员；员工", meaning_short: "员工",
      root: "由 employ + -ee 构成", derivatives: ["employ v. 雇用","employer n. 雇主"],
      examples: [{"en":"The company has 500 employees.","cn":"这家公司有500名员工。"}],
      frequency: 0, difficulty: 2, book_id: "kaoyan"
    },
    {
      id: "w2137", word: "strategy", phonetic_uk: "/ˈstrætədʒi/", phonetic_us: "/ˈstrætədʒi/",
      pos: ["n"], meaning: "战略；策略；计谋", meaning_short: "策略",
      root: "源自希腊语 strategia “将军之艺”", derivatives: ["strategic adj. 战略的","strategist n. 战略家"],
      examples: [{"en":"They developed a marketing strategy.","cn":"他们制定了一项营销策略。"}],
      frequency: 0, difficulty: 2, book_id: "kaoyan"
    },
    {
      id: "w2148", word: "productive", phonetic_uk: "/prəˈdʌktɪv/", phonetic_us: "/prəˈdʌktɪv/",
      pos: ["adj"], meaning: "多产的；富有成效的", meaning_short: "多产",
      root: "源自拉丁语 productivus", derivatives: ["productivity n. 生产力","unproductive adj. 非生产性的"],
      examples: [{"en":"The meeting was productive.","cn":"会议富有成效。"}],
      frequency: 0, difficulty: 2, book_id: "kaoyan"
    },
    {
      id: "w2159", word: "modern", phonetic_uk: "/ˈmɒdn/", phonetic_us: "/ˈmɑːdərn/",
      pos: ["adj"], meaning: "现代的；近代的；新式的", meaning_short: "现代的、新式",
      root: "mod-（方式、模式）+ -ern（形容词后缀）", derivatives: ["modernize 使现代化","modernity 现代性"],
      examples: [{"en":"Modern technology has changed our lives.","cn":"现代技术改变了我们的生活。"}],
      frequency: 0, difficulty: 1, book_id: "kaoyan"
    },
    {
      id: "w2170", word: "protect", phonetic_uk: "/prəˈtekt/", phonetic_us: "/prəˈtekt/",
      pos: ["v"], meaning: "保护；防护；维护", meaning_short: "保护",
      root: "pro-（在前）+ tect-（遮盖）", derivatives: ["protection 保护","protective 保护的"],
      examples: [{"en":"We must protect endangered species.","cn":"我们必须保护濒危物种。"}],
      frequency: 0, difficulty: 1, book_id: "kaoyan"
    },
    {
      id: "w2181", word: "justice", phonetic_uk: "/ˈdʒʌstɪs/", phonetic_us: "/ˈdʒʌstɪs/",
      pos: ["n"], meaning: "正义；公正；司法", meaning_short: "正义、公正",
      root: "just-（正义）+ -ice（名词后缀）", derivatives: ["just 公正的","justify 证明正当"],
      examples: [{"en":"The court seeks to deliver justice.","cn":"法院力求伸张正义。"}],
      frequency: 0, difficulty: 1, book_id: "kaoyan"
    },
    {
      id: "w2192", word: "waste", phonetic_uk: "/weɪst/", phonetic_us: "/weɪst/",
      pos: ["n","v","adj"], meaning: "浪费；废物；废弃的", meaning_short: "浪费、废物",
      root: "wast-（浪费）", derivatives: ["wasteful 浪费的","wastage 浪费量"],
      examples: [{"en":"We should reduce household waste.","cn":"我们应该减少家庭垃圾。"}],
      frequency: 0, difficulty: 1, book_id: "kaoyan"
    },
    {
      id: "w2203", word: "emission", phonetic_uk: "/ɪˈmɪʃn/", phonetic_us: "/ɪˈmɪʃn/",
      pos: ["n"], meaning: "排放；排放物；发射", meaning_short: "排放、排放物",
      root: "e-（出）+ miss-（发送）+ -ion（名词后缀）", derivatives: ["emit 排放","emissive 发射的"],
      examples: [{"en":"Carbon emissions contribute to global warming.","cn":"碳排放导致全球变暖。"}],
      frequency: 0, difficulty: 1, book_id: "kaoyan"
    },
    {
      id: "w2214", word: "bicycle", phonetic_uk: "/ˈbaɪsɪkl/", phonetic_us: "/ˈbaɪsɪkl/",
      pos: ["n"], meaning: "自行车；脚踏车", meaning_short: "自行车",
      root: "bi-（二）+cycle（轮子），两个轮子的车。", derivatives: ["cyclist 骑自行车的人","bike path 自行车道"],
      examples: [{"en":"He rides his bicycle to school.","cn":"他骑自行车上学。"}],
      frequency: 0, difficulty: 1, book_id: "kaoyan"
    },
    {
      id: "w2225", word: "swimming", phonetic_uk: "/ˈswɪmɪŋ/", phonetic_us: "/ˈswɪmɪŋ/",
      pos: ["n","v"], meaning: "游泳；游泳运动", meaning_short: "游泳",
      root: "swim 的动名词形式。", derivatives: ["swimmer 游泳者","swimsuit 泳衣"],
      examples: [{"en":"Swimming is good for your back.","cn":"游泳对背部有好处。"}],
      frequency: 0, difficulty: 1, book_id: "kaoyan"
    },
    {
      id: "w2236", word: "ambulance", phonetic_uk: "/ˈæmbjələns/", phonetic_us: "/ˈæmbjələns/",
      pos: ["n"], meaning: "救护车", meaning_short: "救护车",
      root: "源自拉丁语 ambulare‘行走’，原指野战医院。", derivatives: ["ambulance driver 救护车司机","ambulance service 救护服务"],
      examples: [{"en":"The ambulance arrived quickly.","cn":"救护车很快到达。"}],
      frequency: 0, difficulty: 2, book_id: "kaoyan"
    },
    {
      id: "w2247", word: "journey", phonetic_uk: "/ˈdʒɜːni/", phonetic_us: "/ˈdʒɜːrni/",
      pos: ["n","v"], meaning: "旅行；旅程", meaning_short: "旅程",
      root: "源自古法语 journee‘一天的路程’，从 jour（天）来。", derivatives: ["journeyer 旅行者","journeying 旅行（现在分词）"],
      examples: [{"en":"The journey took six hours.","cn":"旅程花了六个小时。"}],
      frequency: 0, difficulty: 1, book_id: "kaoyan"
    },
    {
      id: "w2258", word: "accident", phonetic_uk: "/ˈæksɪdənt/", phonetic_us: "/ˈæksɪdənt/",
      pos: ["n"], meaning: "事故；意外", meaning_short: "事故",
      root: "源自拉丁语 accidere‘发生’+ent。", derivatives: ["accidental 意外的","accidentally 意外地"],
      examples: [{"en":"There was a car accident on the road.","cn":"路上发生了一起车祸。"}],
      frequency: 0, difficulty: 1, book_id: "kaoyan"
    },
    {
      id: "w2269", word: "excited", phonetic_uk: "ɪkˈsaɪtɪd", phonetic_us: "ɪkˈsaɪtɪd",
      pos: ["adj"], meaning: "兴奋的；激动的；活跃的", meaning_short: "兴奋的",
      root: "excite（使兴奋）+ -ed 形容词后缀", derivatives: ["exciting 形容词，令人兴奋的","excitement 名词，兴奋"],
      examples: [{"en":"The children were excited about the trip.","cn":"孩子们对这次旅行很兴奋。"}],
      frequency: 0, difficulty: 1, book_id: "kaoyan"
    },
    {
      id: "w2280", word: "careful", phonetic_uk: "ˈkeəfl", phonetic_us: "ˈkerfl",
      pos: ["adj"], meaning: "小心的；仔细的；细致的", meaning_short: "小心的",
      root: "care（小心）+ -ful 形容词后缀", derivatives: ["carefully 副词，小心地","carefulness 名词，仔细"],
      examples: [{"en":"Be careful when crossing the road.","cn":"过马路时要小心。"}],
      frequency: 0, difficulty: 1, book_id: "kaoyan"
    },
    {
      id: "w2291", word: "sympathetic", phonetic_uk: "ˌsɪmpəˈθetɪk", phonetic_us: "ˌsɪmpəˈθetɪk",
      pos: ["adj"], meaning: "同情的；赞同的；让人有好感的", meaning_short: "同情的",
      root: "sym-（共同）+ path（感情）+ -etic 形容词后缀", derivatives: ["sympathetically 副词，同情地","sympathy 名词，同情"],
      examples: [{"en":"She was sympathetic to his problems.","cn":"她对她的问题表示同情。"}],
      frequency: 0, difficulty: 3, book_id: "kaoyan"
    },
    {
      id: "w2302", word: "lonely", phonetic_uk: "ˈləʊnli", phonetic_us: "ˈloʊnli",
      pos: ["adj"], meaning: "孤独的；寂寞的；偏僻的", meaning_short: "孤独的",
      root: "lone（孤独）+ -ly 形容词后缀", derivatives: ["loneliness 名词，孤独","loner 名词，不合群的人"],
      examples: [{"en":"He felt lonely in the big city.","cn":"在大城市里他感到孤独。"}],
      frequency: 0, difficulty: 1, book_id: "kaoyan"
    },
    {
      id: "w2313", word: "cooperative", phonetic_uk: "kəʊˈɒpərətɪv", phonetic_us: "koʊˈɑːpərətɪv",
      pos: ["adj"], meaning: "合作的；配合的；协作的", meaning_short: "合作的",
      root: "co-（共同）+ operate（操作）+ -ive 形容词后缀", derivatives: ["cooperate 动词，合作","cooperation 名词，合作"],
      examples: [{"en":"The team was cooperative and finished early.","cn":"团队合作良好，提前完成了。"}],
      frequency: 0, difficulty: 2, book_id: "kaoyan"
    },
    {
      id: "w2324", word: "independent", phonetic_uk: "ˌɪndɪˈpendənt", phonetic_us: "ˌɪndɪˈpendənt",
      pos: ["adj"], meaning: "独立的；自主的；不受约束的", meaning_short: "独立的",
      root: "in-（否定）+ depend（依赖）+ -ent 形容词后缀", derivatives: ["independence 名词，独立","independently 副词，独立地"],
      examples: [{"en":"She is an independent woman.","cn":"她是个独立的女性。"}],
      frequency: 0, difficulty: 2, book_id: "kaoyan"
    },
    {
      id: "w2335", word: "high", phonetic_uk: "/haɪ/", phonetic_us: "/haɪ/",
      pos: ["adj","adv","n"], meaning: "高的；高度的；高处；高高地", meaning_short: "高的",
      root: "源自古英语 hēah", derivatives: ["height 高度","higher 更高的"],
      examples: [{"en":"The mountain is very high.","cn":"这座山非常高。"}],
      frequency: 0, difficulty: 1, book_id: "kaoyan"
    },
    {
      id: "w2346", word: "wrong", phonetic_uk: "/rɒŋ/", phonetic_us: "/rɔːŋ/",
      pos: ["adj","adv","n"], meaning: "错误的；不适当的；错事；错误地", meaning_short: "错误的",
      root: "源自古诺斯语 rangr", derivatives: ["wrongly 错误地","wrongness 错误"],
      examples: [{"en":"He gave a wrong answer.","cn":"他给出了错误的答案。"}],
      frequency: 0, difficulty: 1, book_id: "kaoyan"
    },
    {
      id: "w2356", word: "interesting", phonetic_uk: "/ˈɪntrəstɪŋ/", phonetic_us: "/ˈɪntrəstɪŋ/",
      pos: ["adj"], meaning: "有趣的；引起兴趣的", meaning_short: "有趣的",
      root: "interest + -ing", derivatives: ["interest 兴趣","interested 感兴趣的"],
      examples: [{"en":"This book is interesting.","cn":"这本书很有趣。"}],
      frequency: 0, difficulty: 2, book_id: "kaoyan"
    },
    {
      id: "w2366", word: "weak", phonetic_uk: "/wiːk/", phonetic_us: "/wiːk/",
      pos: ["adj"], meaning: "虚弱的；无力的；薄弱的", meaning_short: "虚弱的",
      root: "源自古诺斯语 veikr", derivatives: ["weakness 弱点","weakly 虚弱地"],
      examples: [{"en":"She felt weak.","cn":"她感到虚弱。"}],
      frequency: 0, difficulty: 1, book_id: "kaoyan"
    },
    {
      id: "w2376", word: "bright", phonetic_uk: "/braɪt/", phonetic_us: "/braɪt/",
      pos: ["adj","adv"], meaning: "明亮的；聪明的；鲜艳的；明亮地", meaning_short: "明亮的",
      root: "源自古英语 beorht", derivatives: ["brightness 明亮","brightly 明亮地"],
      examples: [{"en":"The sun is bright.","cn":"太阳很明亮。"}],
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
      id: "w2116", word: "ruler", phonetic_uk: "ˈruːlə(r)", phonetic_us: "ˈruːlər",
      pos: ["n"], meaning: "尺子；统治者", meaning_short: "尺子",
      root: "rule 统治/测量 + -er。", derivatives: ["ruler of state 国家统治者","ruler measurement 尺子量度"],
      examples: [{"en":"Use a ruler to draw a line.","cn":"用尺子画直线。"}],
      frequency: 0, difficulty: 1, book_id: "tem4"
    },
    {
      id: "w2127", word: "software", phonetic_uk: "/ˈsɒftweə/", phonetic_us: "/ˈsɔːftwer/",
      pos: ["n"], meaning: "软件", meaning_short: "软件",
      root: "soft + ware，与 hardware 相对", derivatives: ["hardware n. 硬件","software engineer 软件工程师"],
      examples: [{"en":"We need to install new software.","cn":"我们需要安装新软件。"}],
      frequency: 0, difficulty: 2, book_id: "tem4"
    },
    {
      id: "w2138", word: "client", phonetic_uk: "/ˈklaɪənt/", phonetic_us: "/ˈklaɪənt/",
      pos: ["n"], meaning: "客户；委托人；当事人", meaning_short: "客户",
      root: "源自拉丁语 cliens “追随者”", derivatives: ["clientele n. 客户群","client-server 客户端-服务器"],
      examples: [{"en":"Our client approved the proposal.","cn":"我们的客户批准了提案。"}],
      frequency: 0, difficulty: 2, book_id: "tem4"
    },
    {
      id: "w2149", word: "intelligence", phonetic_uk: "/ɪnˈtelɪdʒəns/", phonetic_us: "/ɪnˈtelɪdʒəns/",
      pos: ["n"], meaning: "智力；情报；智能", meaning_short: "智力",
      root: "源自拉丁语 intellegentia “理解”", derivatives: ["intelligent adj. 聪明的","artificial intelligence 人工智能"],
      examples: [{"en":"Artificial intelligence is advancing.","cn":"人工智能正在进步。"}],
      frequency: 0, difficulty: 2, book_id: "tem4"
    },
    {
      id: "w2160", word: "ancient", phonetic_uk: "/ˈeɪnʃənt/", phonetic_us: "/ˈeɪnʃənt/",
      pos: ["adj","n"], meaning: "古代的；古老的；年老的", meaning_short: "古代的、古老",
      root: "anci-（古老）+ -ent（形容词后缀）", derivatives: ["anciently 在古代","ancientry 古风"],
      examples: [{"en":"There are many ancient ruins in this country.","cn":"这个国家有许多古代遗迹。"}],
      frequency: 0, difficulty: 1, book_id: "tem4"
    },
    {
      id: "w2171", word: "resource", phonetic_uk: "/rɪˈsɔːs/", phonetic_us: "/ˈriːsɔːrs/",
      pos: ["n"], meaning: "资源；财力；办法", meaning_short: "资源、办法",
      root: "re-（再）+ source（来源）", derivatives: ["resourceful 足智多谋的","resource-based 基于资源的"],
      examples: [{"en":"Water is a precious natural resource.","cn":"水是宝贵的自然资源。"}],
      frequency: 0, difficulty: 1, book_id: "tem4"
    },
    {
      id: "w2182", word: "freedom", phonetic_uk: "/ˈfriːdəm/", phonetic_us: "/ˈfriːdəm/",
      pos: ["n"], meaning: "自由；自主；免除", meaning_short: "自由",
      root: "free（自由）+ -dom（名词后缀）", derivatives: ["free 自由的","freely 自由地"],
      examples: [{"en":"Freedom of speech is a fundamental right.","cn":"言论自由是一项基本权利。"}],
      frequency: 0, difficulty: 1, book_id: "tem4"
    },
    {
      id: "w2193", word: "recycle", phonetic_uk: "/ˌriːˈsaɪkl/", phonetic_us: "/ˌriːˈsaɪkl/",
      pos: ["v"], meaning: "回收利用；再循环", meaning_short: "回收利用",
      root: "re-（再次）+ cycle（循环）", derivatives: ["recycling 回收利用","recyclable 可回收的"],
      examples: [{"en":"Please recycle your plastic bottles.","cn":"请回收利用你的塑料瓶。"}],
      frequency: 0, difficulty: 1, book_id: "tem4"
    },
    {
      id: "w2204", word: "greenhouse", phonetic_uk: "/ˈɡriːnhaʊs/", phonetic_us: "/ˈɡriːnhaʊs/",
      pos: ["n"], meaning: "温室；暖房", meaning_short: "温室",
      root: "green（绿色）+ house（房子）", derivatives: ["greenhouse effect 温室效应","greenhousing 温室栽培"],
      examples: [{"en":"The greenhouse effect is caused by gases.","cn":"温室效应由气体引起。"}],
      frequency: 0, difficulty: 1, book_id: "tem4"
    },
    {
      id: "w2215", word: "hospital", phonetic_uk: "/ˈhɒspɪtl/", phonetic_us: "/ˈhɑːspɪtl/",
      pos: ["n"], meaning: "医院", meaning_short: "医院",
      root: "源自拉丁语 hospes‘客人’；原指接待旅人的场所。", derivatives: ["hospitalize 送医","hospitality 好客"],
      examples: [{"en":"She works at the city hospital.","cn":"她在市医院工作。"}],
      frequency: 0, difficulty: 1, book_id: "tem4"
    },
    {
      id: "w2226", word: "running", phonetic_uk: "/ˈrʌnɪŋ/", phonetic_us: "/ˈrʌnɪŋ/",
      pos: ["n","v"], meaning: "跑步；奔跑", meaning_short: "跑步",
      root: "run 的动名词形式。", derivatives: ["runner 跑步者","runway 跑道"],
      examples: [{"en":"Running in the park is relaxing.","cn":"在公园跑步很放松。"}],
      frequency: 0, difficulty: 1, book_id: "tem4"
    },
    {
      id: "w2237", word: "injury", phonetic_uk: "/ˈɪndʒəri/", phonetic_us: "/ˈɪndʒəri/",
      pos: ["n"], meaning: "伤害；损伤", meaning_short: "伤害",
      root: "源自拉丁语 injuria‘不公正’，后指身体伤害。", derivatives: ["injured 受伤的","injure 伤害"],
      examples: [{"en":"He suffered a serious injury.","cn":"他受了重伤。"}],
      frequency: 0, difficulty: 2, book_id: "tem4"
    },
    {
      id: "w2248", word: "vehicle", phonetic_uk: "/ˈviːɪkl/", phonetic_us: "/ˈviːhɪkl/",
      pos: ["n"], meaning: "车辆；交通工具", meaning_short: "车辆",
      root: "源自拉丁语 vehiculum‘运载工具’。", derivatives: ["vehicular 车辆的","electric vehicle 电动车"],
      examples: [{"en":"This road is for vehicles only.","cn":"这条路只供车辆通行。"}],
      frequency: 0, difficulty: 2, book_id: "tem4"
    },
    {
      id: "w2259", word: "emergency", phonetic_uk: "/ɪˈmɜːdʒənsi/", phonetic_us: "/ɪˈmɜːrdʒənsi/",
      pos: ["n"], meaning: "紧急情况；突发事件", meaning_short: "紧急情况",
      root: "源自拉丁语 emergere‘浮出’+ency。", derivatives: ["emergent 紧急的","emergency room 急诊室"],
      examples: [{"en":"Call the police in an emergency.","cn":"紧急情况下报警。"}],
      frequency: 0, difficulty: 2, book_id: "tem4"
    },
    {
      id: "w2270", word: "calm", phonetic_uk: "kɑːm", phonetic_us: "kɑːm",
      pos: ["adj","v","n"], meaning: "平静的；镇静的；使平静；平静", meaning_short: "平静的",
      root: "来自希腊语 kauma（热），后转义为宁静", derivatives: ["calmly 副词，平静地","calmness 名词，平静"],
      examples: [{"en":"Try to stay calm in an emergency.","cn":"紧急情况下尽量保持镇静。"}],
      frequency: 0, difficulty: 1, book_id: "tem4"
    },
    {
      id: "w2281", word: "careless", phonetic_uk: "ˈkeələs", phonetic_us: "ˈkerləs",
      pos: ["adj"], meaning: "粗心的；疏忽的；不关心的", meaning_short: "粗心的",
      root: "care（小心）+ -less 否定后缀", derivatives: ["carelessly 副词，粗心地","carelessness 名词，粗心"],
      examples: [{"en":"His careless mistake caused a big accident.","cn":"他的粗心错误导致了大事故。"}],
      frequency: 0, difficulty: 1, book_id: "tem4"
    },
    {
      id: "w2292", word: "trustworthy", phonetic_uk: "ˈtrʌstwɜːði", phonetic_us: "ˈtrʌstwɜːrði",
      pos: ["adj"], meaning: "值得信赖的；可靠的", meaning_short: "可信赖的",
      root: "trust（信任）+ worthy（值得的）", derivatives: ["trustworthiness 名词，可信赖","trustworthily 副词，可信赖地"],
      examples: [{"en":"He is a trustworthy leader.","cn":"他是位值得信赖的领导。"}],
      frequency: 0, difficulty: 2, book_id: "tem4"
    },
    {
      id: "w2303", word: "weird", phonetic_uk: "wɪəd", phonetic_us: "wɪrd",
      pos: ["adj"], meaning: "奇怪的；古怪的；怪异的", meaning_short: "奇怪的",
      root: "来自古英语 wyrd（命运），后转义为怪异", derivatives: ["weirdly 副词，奇怪地","weirdness 名词，怪异"],
      examples: [{"en":"That's a weird sound.","cn":"那是个奇怪的声音。"}],
      frequency: 0, difficulty: 1, book_id: "tem4"
    },
    {
      id: "w2314", word: "dependable", phonetic_uk: "dɪˈpendəbl", phonetic_us: "dɪˈpendəbl",
      pos: ["adj"], meaning: "可靠的；可信赖的；可依赖的", meaning_short: "可靠的",
      root: "depend（依赖）+ -able 形容词后缀", derivatives: ["dependability 名词，可靠性","dependably 副词，可靠地"],
      examples: [{"en":"He is a dependable worker.","cn":"他是个可靠的工人。"}],
      frequency: 0, difficulty: 2, book_id: "tem4"
    },
    {
      id: "w2325", word: "bossy", phonetic_uk: "ˈbɒsi", phonetic_us: "ˈbɔːsi",
      pos: ["adj"], meaning: "专横的；爱指挥人的；霸道的", meaning_short: "专横的",
      root: "boss（老板）+ -y 形容词后缀", derivatives: ["bossiness 名词，专横","boss 名词，老板"],
      examples: [{"en":"She is a bit bossy at work.","cn":"她工作时有点专横。"}],
      frequency: 0, difficulty: 1, book_id: "tem4"
    },
    {
      id: "w2336", word: "low", phonetic_uk: "/ləʊ/", phonetic_us: "/loʊ/",
      pos: ["adj","adv"], meaning: "低的；矮的；低落的；低地", meaning_short: "低的",
      root: "源自古诺斯语 lágr", derivatives: ["lower 更低的","lowest 最低的"],
      examples: [{"en":"The price is low.","cn":"价格很低。"}],
      frequency: 0, difficulty: 1, book_id: "tem4"
    },
    {
      id: "w2347", word: "true", phonetic_uk: "/truː/", phonetic_us: "/truː/",
      pos: ["adj","adv"], meaning: "真实的；正确的；忠诚的；真实地", meaning_short: "真实的",
      root: "源自古英语 trēowe", derivatives: ["truth 真相","truly 真正地"],
      examples: [{"en":"That is a true story.","cn":"那是一个真实的故事。"}],
      frequency: 0, difficulty: 1, book_id: "tem4"
    },
    {
      id: "w2357", word: "boring", phonetic_uk: "/ˈbɔːrɪŋ/", phonetic_us: "/ˈbɔːrɪŋ/",
      pos: ["adj"], meaning: "无聊的；令人厌烦的", meaning_short: "无聊的",
      root: "bore + -ing", derivatives: ["bored 感到无聊的","boredom 无聊"],
      examples: [{"en":"The movie was boring.","cn":"这部电影很无聊。"}],
      frequency: 0, difficulty: 2, book_id: "tem4"
    },
    {
      id: "w2367", word: "healthy", phonetic_uk: "/ˈhelθi/", phonetic_us: "/ˈhelθi/",
      pos: ["adj"], meaning: "健康的；有益健康的", meaning_short: "健康的",
      root: "health + -y", derivatives: ["health 健康","healthily 健康地"],
      examples: [{"en":"Eating vegetables is healthy.","cn":"吃蔬菜有益健康。"}],
      frequency: 0, difficulty: 1, book_id: "tem4"
    },
    {
      id: "w2377", word: "dark", phonetic_uk: "/dɑːk/", phonetic_us: "/dɑːrk/",
      pos: ["adj","n"], meaning: "黑暗的；深色的；暗处", meaning_short: "黑暗的",
      root: "源自古英语 deorc", derivatives: ["darkness 黑暗","darkly 黑暗地"],
      examples: [{"en":"The room is dark.","cn":"房间很暗。"}],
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
      id: "w2117", word: "bag", phonetic_uk: "bæɡ", phonetic_us: "bæɡ",
      pos: ["n","v"], meaning: "包；袋子；捕捉", meaning_short: "包",
      root: "古英语 bæg，可能源自斯堪的纳维亚语。", derivatives: ["handbag 手提包","schoolbag 书包"],
      examples: [{"en":"I carry my bag to school.","cn":"我背着书包去上学。"}],
      frequency: 0, difficulty: 1, book_id: "toefl"
    },
    {
      id: "w2128", word: "hardware", phonetic_uk: "/ˈhɑːdweə/", phonetic_us: "/ˈhɑːrdwer/",
      pos: ["n"], meaning: "硬件；五金器具", meaning_short: "硬件",
      root: "hard + ware", derivatives: ["software n. 软件","hardware store 五金店"],
      examples: [{"en":"The hardware is outdated.","cn":"硬件过时了。"}],
      frequency: 0, difficulty: 2, book_id: "toefl"
    },
    {
      id: "w2139", word: "economic", phonetic_uk: "/ˌiːkəˈnɒmɪk/", phonetic_us: "/ˌiːkəˈnɑːmɪk/",
      pos: ["adj"], meaning: "经济的；经济学的；合算的", meaning_short: "经济的",
      root: "源自希腊语 oikonomia “家庭管理”", derivatives: ["economy n. 经济","economist n. 经济学家"],
      examples: [{"en":"Economic growth is slowing.","cn":"经济增长正在放缓。"}],
      frequency: 0, difficulty: 2, book_id: "toefl"
    },
    {
      id: "w2150", word: "innovation", phonetic_uk: "/ˌɪnəˈveɪʃn/", phonetic_us: "/ˌɪnəˈveɪʃn/",
      pos: ["n"], meaning: "创新；革新；新方法", meaning_short: "创新",
      root: "源自拉丁语 innovatio “更新”", derivatives: ["innovate v. 创新","innovative adj. 创新的"],
      examples: [{"en":"Innovation drives growth.","cn":"创新推动增长。"}],
      frequency: 0, difficulty: 2, book_id: "toefl"
    },
    {
      id: "w2161", word: "government", phonetic_uk: "/ˈɡʌvənmənt/", phonetic_us: "/ˈɡʌvərnmənt/",
      pos: ["n"], meaning: "政府；政体；治理", meaning_short: "政府、治理",
      root: "govern（统治）+ -ment（名词后缀）", derivatives: ["governmental 政府的","govern 统治"],
      examples: [{"en":"The government is implementing new policies.","cn":"政府正在实施新政策。"}],
      frequency: 0, difficulty: 1, book_id: "toefl"
    },
    {
      id: "w2172", word: "energy", phonetic_uk: "/ˈenədʒi/", phonetic_us: "/ˈenərdʒi/",
      pos: ["n"], meaning: "能量；能源；活力", meaning_short: "能量、活力",
      root: "en-（在内）+ erg-（工作）+ -y（名词后缀）", derivatives: ["energetic 精力充沛的","energy-efficient 节能的"],
      examples: [{"en":"Solar energy is clean and renewable.","cn":"太阳能是清洁且可再生的。"}],
      frequency: 0, difficulty: 1, book_id: "toefl"
    },
    {
      id: "w2183", word: "peace", phonetic_uk: "/piːs/", phonetic_us: "/piːs/",
      pos: ["n"], meaning: "和平；安宁；平静", meaning_short: "和平、安宁",
      root: "pac-（和平）+ -e（词尾）", derivatives: ["peaceful 和平的","peaceably 和平地"],
      examples: [{"en":"We all long for peace in the world.","cn":"我们都渴望世界和平。"}],
      frequency: 0, difficulty: 1, book_id: "toefl"
    },
    {
      id: "w2194", word: "conservation", phonetic_uk: "/ˌkɒnsəˈveɪʃn/", phonetic_us: "/ˌkɑːnsərˈveɪʃn/",
      pos: ["n"], meaning: "保护；保存；节约", meaning_short: "保护、节约",
      root: "con-（完全）+ serv-（保持）+ -ation（名词后缀）", derivatives: ["conserve 保护","conservationist 环保主义者"],
      examples: [{"en":"Wildlife conservation is crucial.","cn":"野生动物保护至关重要。"}],
      frequency: 0, difficulty: 1, book_id: "toefl"
    },
    {
      id: "w2205", word: "fossil", phonetic_uk: "/ˈfɒsl/", phonetic_us: "/ˈfɑːsl/",
      pos: ["n","adj"], meaning: "化石；僵化的；化石的", meaning_short: "化石",
      root: "foss-（挖掘）+ -il（名词后缀）", derivatives: ["fossilize 使成化石","fossil-fuel 化石燃料"],
      examples: [{"en":"Burning fossil fuels releases carbon dioxide.","cn":"燃烧化石燃料释放二氧化碳。"}],
      frequency: 0, difficulty: 1, book_id: "toefl"
    },
    {
      id: "w2216", word: "doctor", phonetic_uk: "/ˈdɒktə/", phonetic_us: "/ˈdɑːktər/",
      pos: ["n","v"], meaning: "医生；博士；医治", meaning_short: "医生",
      root: "源自拉丁语 docere‘教学’，指‘有学问的人’。", derivatives: ["doctorate 博士学位","doctoring 行医"],
      examples: [{"en":"You should see a doctor.","cn":"你应该去看医生。"}],
      frequency: 0, difficulty: 1, book_id: "toefl"
    },
    {
      id: "w2227", word: "travel", phonetic_uk: "/ˈtrævl/", phonetic_us: "/ˈtrævl/",
      pos: ["v","n"], meaning: "旅行；行进", meaning_short: "旅行",
      root: "源自法语 travailler‘劳动’，旧时旅行辛苦。", derivatives: ["traveler 旅行者","traveling 旅行（现在分词）"],
      examples: [{"en":"They plan to travel around the world.","cn":"他们计划环游世界。"}],
      frequency: 0, difficulty: 1, book_id: "toefl"
    },
    {
      id: "w2238", word: "vaccine", phonetic_uk: "/ˈvæksiːn/", phonetic_us: "/vækˈsiːn/",
      pos: ["n"], meaning: "疫苗", meaning_short: "疫苗",
      root: "源自拉丁语 vacca‘奶牛’，最初用牛痘疫苗。", derivatives: ["vaccination 接种疫苗","vaccinate 给…接种疫苗"],
      examples: [{"en":"The new vaccine is effective.","cn":"新疫苗很有效。"}],
      frequency: 0, difficulty: 2, book_id: "toefl"
    },
    {
      id: "w2249", word: "fuel", phonetic_uk: "/ˈfjuːəl/", phonetic_us: "/ˈfjuːəl/",
      pos: ["n","v"], meaning: "燃料；加油", meaning_short: "燃料",
      root: "源自古法语 feuaille‘柴火’，与法语 feu（火）相关。", derivatives: ["fuel tank 燃料箱","refuel 补充燃料"],
      examples: [{"en":"The car needs more fuel.","cn":"这辆车需要更多燃料。"}],
      frequency: 0, difficulty: 2, book_id: "toefl"
    },
    {
      id: "w2260", word: "volunteer", phonetic_uk: "/ˌvɒlənˈtɪə/", phonetic_us: "/ˌvɑːlənˈtɪr/",
      pos: ["n","v"], meaning: "志愿者；自愿做", meaning_short: "志愿者",
      root: "源自拉丁语 voluntas‘意志’，自愿者。", derivatives: ["voluntary 自愿的","volunteering 志愿服务"],
      examples: [{"en":"He volunteered to help the sick.","cn":"他自愿帮助病人。"}],
      frequency: 0, difficulty: 2, book_id: "toefl"
    },
    {
      id: "w2271", word: "nervous", phonetic_uk: "ˈnɜːvəs", phonetic_us: "ˈnɜːrvəs",
      pos: ["adj"], meaning: "紧张的；神经质的；焦虑的", meaning_short: "紧张的",
      root: "来自拉丁语 nervus（神经），-ous 形容词后缀", derivatives: ["nervously 副词，紧张地","nervousness 名词，紧张"],
      examples: [{"en":"She felt nervous before the interview.","cn":"面试前她感到紧张。"}],
      frequency: 0, difficulty: 1, book_id: "toefl"
    },
    {
      id: "w2282", word: "generous", phonetic_uk: "ˈdʒenərəs", phonetic_us: "ˈdʒenərəs",
      pos: ["adj"], meaning: "慷慨的；大方的；丰富的", meaning_short: "慷慨的",
      root: "来自拉丁语 generosus（出身高贵的）", derivatives: ["generosity 名词，慷慨","generously 副词，慷慨地"],
      examples: [{"en":"He is generous with his money.","cn":"他花钱很大方。"}],
      frequency: 0, difficulty: 2, book_id: "toefl"
    },
    {
      id: "w2293", word: "outgoing", phonetic_uk: "ˌaʊtˈɡəʊɪŋ", phonetic_us: "ˌaʊtˈɡoʊɪŋ",
      pos: ["adj"], meaning: "外向的；开朗的；即将离任的", meaning_short: "外向的",
      root: "out（向外）+ going（去）", derivatives: ["outgoingness 名词，外向","outgo 动词，超出"],
      examples: [{"en":"Her outgoing personality makes her popular.","cn":"她外向的性格使她受欢迎。"}],
      frequency: 0, difficulty: 1, book_id: "toefl"
    },
    {
      id: "w2304", word: "funny", phonetic_uk: "ˈfʌni", phonetic_us: "ˈfʌni",
      pos: ["adj"], meaning: "有趣的；滑稽的；爱开玩笑的", meaning_short: "有趣的",
      root: "fun（乐趣）+ -ny 形容词后缀", derivatives: ["funnily 副词，滑稽地","funniness 名词，滑稽"],
      examples: [{"en":"He told a funny joke.","cn":"他讲了个有趣的笑话。"}],
      frequency: 0, difficulty: 1, book_id: "toefl"
    },
    {
      id: "w2315", word: "considerate", phonetic_uk: "kənˈsɪdərət", phonetic_us: "kənˈsɪdərət",
      pos: ["adj"], meaning: "体贴的；考虑周到的；为他人着想的", meaning_short: "体贴的",
      root: "consider（考虑）+ -ate 形容词后缀", derivatives: ["considerately 副词，体贴地","consideration 名词，考虑"],
      examples: [{"en":"It was very considerate of you to call.","cn":"你打电话来真是考虑周到。"}],
      frequency: 0, difficulty: 2, book_id: "toefl"
    },
    {
      id: "w2326", word: "charming", phonetic_uk: "ˈtʃɑːmɪŋ", phonetic_us: "ˈtʃɑːrmɪŋ",
      pos: ["adj"], meaning: "迷人的；有魅力的；令人喜欢的", meaning_short: "迷人的",
      root: "charm（魅力）+ -ing 形容词后缀", derivatives: ["charm 名词/动词，魅力/迷住","charmingly 副词，迷人地"],
      examples: [{"en":"He gave her a charming smile.","cn":"他给了她一个迷人的微笑。"}],
      frequency: 0, difficulty: 2, book_id: "toefl"
    },
    {
      id: "w2337", word: "fast", phonetic_uk: "/fɑːst/", phonetic_us: "/fæst/",
      pos: ["adj","adv"], meaning: "快的；迅速的；牢固的；快速地", meaning_short: "快的",
      root: "源自古英语 fæst", derivatives: ["faster 更快的","fastest 最快的"],
      examples: [{"en":"He runs fast.","cn":"他跑得很快。"}],
      frequency: 0, difficulty: 1, book_id: "toefl"
    },
    {
      id: "w2348", word: "false", phonetic_uk: "/fɔːls/", phonetic_us: "/fɔːls/",
      pos: ["adj"], meaning: "虚假的；错误的；伪造的", meaning_short: "虚假的",
      root: "源自拉丁语 falsus", derivatives: ["falsely 虚假地","falsehood 谎言"],
      examples: [{"en":"He gave a false name.","cn":"他报了一个假名字。"}],
      frequency: 0, difficulty: 1, book_id: "toefl"
    },
    {
      id: "w2358", word: "easygoing", phonetic_uk: "/ˌiːziˈɡəʊɪŋ/", phonetic_us: "/ˌiːziˈɡoʊɪŋ/",
      pos: ["adj"], meaning: "随和的；悠闲的；不慌不忙的", meaning_short: "随和的",
      root: "easy + going", derivatives: ["easygoingness 随和","easy goers 随和的人"],
      examples: [{"en":"He is an easygoing person.","cn":"他是一个随和的人。"}],
      frequency: 0, difficulty: 3, book_id: "toefl"
    },
    {
      id: "w2368", word: "sick", phonetic_uk: "/sɪk/", phonetic_us: "/sɪk/",
      pos: ["adj","n"], meaning: "生病的；恶心的；厌倦的", meaning_short: "生病的",
      root: "源自古英语 sēoc", derivatives: ["sickness 疾病","sickly 多病的"],
      examples: [{"en":"I am sick today.","cn":"我今天病了。"}],
      frequency: 0, difficulty: 1, book_id: "toefl"
    },
    {
      id: "w2378", word: "trade", phonetic_uk: "treɪd", phonetic_us: "treɪd",
      pos: ["n","v"], meaning: "贸易；交易；行业；进行交易", meaning_short: "贸易",
      root: "源自古英语 trad（道路）", derivatives: ["trader 商人","trading 贸易"],
      examples: [{"en":"International trade has increased.","cn":"国际贸易增加了。"}],
      frequency: 0, difficulty: 1, book_id: "toefl"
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
      id: "w2118", word: "friend", phonetic_uk: "frend", phonetic_us: "frend",
      pos: ["n","v"], meaning: "朋友；友人", meaning_short: "朋友",
      root: "古英语 freond，意为爱者。", derivatives: ["friendly 友好的","friendship 友谊"],
      examples: [{"en":"She is my best friend.","cn":"她是我最好的朋友。"}],
      frequency: 0, difficulty: 1, book_id: "zhongkao"
    },
    {
      id: "w2129", word: "internet", phonetic_uk: "/ˈɪntənet/", phonetic_us: "/ˈɪntərnet/",
      pos: ["n"], meaning: "互联网；因特网", meaning_short: "互联网",
      root: "international network 的缩写", derivatives: ["intranet n. 内网","internet access 互联网接入"],
      examples: [{"en":"The internet connects people worldwide.","cn":"互联网连接了世界各地的人们。"}],
      frequency: 0, difficulty: 1, book_id: "zhongkao"
    },
    {
      id: "w2140", word: "budget", phonetic_uk: "/ˈbʌdʒɪt/", phonetic_us: "/ˈbʌdʒɪt/",
      pos: ["n","v"], meaning: "预算；安排预算", meaning_short: "预算",
      root: "源自法语 bougette “小袋子”", derivatives: ["budgetary adj. 预算的","budgeting n. 编制预算"],
      examples: [{"en":"We have a limited budget.","cn":"我们预算有限。"}],
      frequency: 0, difficulty: 2, book_id: "zhongkao"
    },
    {
      id: "w2151", word: "startup", phonetic_uk: "/ˈstɑːtʌp/", phonetic_us: "/ˈstɑːrtʌp/",
      pos: ["n"], meaning: "初创公司；启动", meaning_short: "初创公司",
      root: "由 start + up 构成", derivatives: ["startup culture 创业文化","startup company 创业公司"],
      examples: [{"en":"The startup raised millions.","cn":"这家初创公司筹集了数百万。"}],
      frequency: 0, difficulty: 2, book_id: "zhongkao"
    },
    {
      id: "w2162", word: "politics", phonetic_uk: "/ˈpɒlətɪks/", phonetic_us: "/ˈpɑːlətɪks/",
      pos: ["n"], meaning: "政治；政治学；政见", meaning_short: "政治、政见",
      root: "polit-（城市、公民）+ -ics（学科后缀）", derivatives: ["political 政治的","politician 政治家"],
      examples: [{"en":"She is interested in international politics.","cn":"她对国际政治感兴趣。"}],
      frequency: 0, difficulty: 1, book_id: "zhongkao"
    },
    {
      id: "w2173", word: "sustain", phonetic_uk: "/səˈsteɪn/", phonetic_us: "/səˈsteɪn/",
      pos: ["v"], meaning: "维持；支撑；供养", meaning_short: "维持、支撑",
      root: "sus-（在下）+ tain-（保持）", derivatives: ["sustainable 可持续的","sustainability 可持续性"],
      examples: [{"en":"We need to sustain the environment for future generations.","cn":"我们需要为子孙后代维持环境。"}],
      frequency: 0, difficulty: 1, book_id: "zhongkao"
    },
    {
      id: "w2184", word: "conflict", phonetic_uk: "/ˈkɒnflɪkt/", phonetic_us: "/ˈkɑːnflɪkt/",
      pos: ["n","v"], meaning: "冲突；矛盾；斗争", meaning_short: "冲突、矛盾",
      root: "con-（一起）+ flict-（打击）", derivatives: ["conflicting 矛盾的","conflictual 冲突的"],
      examples: [{"en":"The conflict between the two nations lasted decades.","cn":"两国之间的冲突持续了数十年。"}],
      frequency: 0, difficulty: 1, book_id: "zhongkao"
    },
    {
      id: "w2195", word: "wildlife", phonetic_uk: "/ˈwaɪldlaɪf/", phonetic_us: "/ˈwaɪldlaɪf/",
      pos: ["n"], meaning: "野生动物；野生动植物", meaning_short: "野生动物",
      root: "wild（野生的）+ life（生命）", derivatives: ["wild 野生的","lifespan 寿命"],
      examples: [{"en":"The national park protects wildlife.","cn":"国家公园保护野生动物。"}],
      frequency: 0, difficulty: 1, book_id: "zhongkao"
    },
    {
      id: "w2206", word: "species", phonetic_uk: "/ˈspiːʃiːz/", phonetic_us: "/ˈspiːʃiːz/",
      pos: ["n"], meaning: "物种；种类", meaning_short: "物种",
      root: "speci-（种类）+ -es（复数后缀）", derivatives: ["speciate 物种形成","speciation 物种形成"],
      examples: [{"en":"Many species are threatened by habitat loss.","cn":"许多物种受到栖息地丧失的威胁。"}],
      frequency: 0, difficulty: 1, book_id: "zhongkao"
    },
    {
      id: "w2217", word: "nurse", phonetic_uk: "/nɜːs/", phonetic_us: "/nɜːrs/",
      pos: ["n","v"], meaning: "护士；看护", meaning_short: "护士",
      root: "源自拉丁语 nutricius‘喂养’，原指照料婴儿的人。", derivatives: ["nursing 护理","nursery 托儿所"],
      examples: [{"en":"The nurse checked my temperature.","cn":"护士量了我的体温。"}],
      frequency: 0, difficulty: 1, book_id: "zhongkao"
    },
    {
      id: "w2228", word: "trip", phonetic_uk: "/trɪp/", phonetic_us: "/trɪp/",
      pos: ["n","v"], meaning: "旅行；绊倒", meaning_short: "旅行；绊倒",
      root: "源自古荷兰语 trippen‘踏、跳’。", derivatives: ["tripper 远足者","tripping 绊倒的"],
      examples: [{"en":"We had a wonderful trip to France.","cn":"我们去法国旅行很愉快。"}],
      frequency: 0, difficulty: 1, book_id: "zhongkao"
    },
    {
      id: "w2239", word: "cough", phonetic_uk: "/kɒf/", phonetic_us: "/kɔːf/",
      pos: ["n","v"], meaning: "咳嗽", meaning_short: "咳嗽",
      root: "拟声词，模仿咳嗽声音。", derivatives: ["coughing 咳嗽声","cough syrup 止咳糖浆"],
      examples: [{"en":"She has a bad cough.","cn":"她咳嗽得厉害。"}],
      frequency: 0, difficulty: 1, book_id: "zhongkao"
    },
    {
      id: "w2250", word: "helmet", phonetic_uk: "/ˈhelmɪt/", phonetic_us: "/ˈhelmɪt/",
      pos: ["n"], meaning: "头盔", meaning_short: "头盔",
      root: "源自古法语 heaume，源自日耳曼语‘保护’。", derivatives: ["helmeted 戴头盔的","safety helmet 安全帽"],
      examples: [{"en":"Wear a helmet when riding a bike.","cn":"骑自行车时戴头盔。"}],
      frequency: 0, difficulty: 1, book_id: "zhongkao"
    },
    {
      id: "w2261", word: "paddling", phonetic_uk: "/ˈpædlɪŋ/", phonetic_us: "/ˈpædlɪŋ/",
      pos: ["n","v"], meaning: "划桨；涉水", meaning_short: "划桨",
      root: "paddle（桨）的动名词形式。", derivatives: ["paddle 桨","canoe paddle 独木舟桨"],
      examples: [{"en":"Paddling in the lake is fun.","cn":"在湖上划桨很有趣。"}],
      frequency: 0, difficulty: 2, book_id: "zhongkao"
    },
    {
      id: "w2272", word: "proud", phonetic_uk: "praʊd", phonetic_us: "praʊd",
      pos: ["adj"], meaning: "自豪的；骄傲的；自尊的", meaning_short: "自豪的",
      root: "来自古英语 prud（勇敢的）", derivatives: ["pride 名词，骄傲","proudly 副词，自豪地"],
      examples: [{"en":"Her parents were proud of her success.","cn":"她的父母为她的成功感到自豪。"}],
      frequency: 0, difficulty: 1, book_id: "zhongkao"
    },
    {
      id: "w2283", word: "selfish", phonetic_uk: "ˈselfɪʃ", phonetic_us: "ˈselfɪʃ",
      pos: ["adj"], meaning: "自私的；利己的", meaning_short: "自私的",
      root: "self（自己）+ -ish 形容词后缀", derivatives: ["selfishly 副词，自私地","selfishness 名词，自私"],
      examples: [{"en":"Don't be selfish; share your toys.","cn":"别自私，分享你的玩具。"}],
      frequency: 0, difficulty: 1, book_id: "zhongkao"
    },
    {
      id: "w2294", word: "introverted", phonetic_uk: "ˈɪntrəvɜːtɪd", phonetic_us: "ˈɪntrəvɜːrtɪd",
      pos: ["adj"], meaning: "内向的；不喜欢社交的", meaning_short: "内向的",
      root: "intro（向内）+ vert（转）+ -ed 形容词后缀", derivatives: ["introvert 名词，内向的人","introversion 名词，内向性"],
      examples: [{"en":"He is introverted and prefers to be alone.","cn":"他很内向，喜欢独自待着。"}],
      frequency: 0, difficulty: 2, book_id: "zhongkao"
    },
    {
      id: "w2305", word: "serious", phonetic_uk: "ˈsɪəriəs", phonetic_us: "ˈsɪriəs",
      pos: ["adj"], meaning: "严肃的；认真的；严重的", meaning_short: "严肃的",
      root: "来自拉丁语 serius（严肃的）", derivatives: ["seriously 副词，严肃地","seriousness 名词，严肃"],
      examples: [{"en":"This is a serious problem.","cn":"这是个严重的问题。"}],
      frequency: 0, difficulty: 1, book_id: "zhongkao"
    },
    {
      id: "w2316", word: "diplomatic", phonetic_uk: "ˌdɪpləˈmætɪk", phonetic_us: "ˌdɪpləˈmætɪk",
      pos: ["adj"], meaning: "外交的；有策略的；圆滑的", meaning_short: "圆滑的",
      root: "来自拉丁语 diploma（公文），-tic 形容词后缀", derivatives: ["diplomacy 名词，外交","diplomat 名词，外交官"],
      examples: [{"en":"She gave a diplomatic answer to avoid conflict.","cn":"她给了个圆滑的答复以避免冲突。"}],
      frequency: 0, difficulty: 3, book_id: "zhongkao"
    },
    {
      id: "w2327", word: "good", phonetic_uk: "/ɡʊd/", phonetic_us: "/ɡʊd/",
      pos: ["adj","n"], meaning: "好的；优质的；擅长的；好处", meaning_short: "好的",
      root: "源自古英语 gōd", derivatives: ["goodness 善良；美德","better 更好的"],
      examples: [{"en":"She is a good teacher.","cn":"她是一位好老师。"}],
      frequency: 0, difficulty: 1, book_id: "zhongkao"
    },
    {
      id: "w2338", word: "slow", phonetic_uk: "/sləʊ/", phonetic_us: "/sloʊ/",
      pos: ["adj","adv","v"], meaning: "慢的；迟钝的；缓慢地；放慢", meaning_short: "慢的",
      root: "源自古英语 slāw", derivatives: ["slowly 缓慢地","slower 更慢的"],
      examples: [{"en":"The train is slow.","cn":"火车很慢。"}],
      frequency: 0, difficulty: 1, book_id: "zhongkao"
    },
    {
      id: "w2349", word: "beautiful", phonetic_uk: "/ˈbjuːtɪfl/", phonetic_us: "/ˈbjuːtɪfl/",
      pos: ["adj"], meaning: "美丽的；漂亮的；出色的", meaning_short: "美丽的",
      root: "由 beauty + -ful 构成", derivatives: ["beauty 美","beautifully 美丽地"],
      examples: [{"en":"She has a beautiful smile.","cn":"她有一个美丽的微笑。"}],
      frequency: 0, difficulty: 2, book_id: "zhongkao"
    },
    {
      id: "w2359", word: "cruel", phonetic_uk: "/ˈkruːəl/", phonetic_us: "/ˈkruːəl/",
      pos: ["adj"], meaning: "残酷的；残忍的；无情的", meaning_short: "残酷的",
      root: "源自拉丁语 crudelis", derivatives: ["cruelty 残酷","cruelly 残酷地"],
      examples: [{"en":"The king was cruel.","cn":"国王很残暴。"}],
      frequency: 0, difficulty: 2, book_id: "zhongkao"
    },
    {
      id: "w2369", word: "tired", phonetic_uk: "/ˈtaɪəd/", phonetic_us: "/ˈtaɪərd/",
      pos: ["adj"], meaning: "疲倦的；厌倦的", meaning_short: "疲倦的",
      root: "tire + -ed", derivatives: ["tire 使疲倦","tiring 令人疲倦的"],
      examples: [{"en":"He is tired after work.","cn":"他下班后很累。"}],
      frequency: 0, difficulty: 1, book_id: "zhongkao"
    },
    {
      id: "w2379", word: "tax", phonetic_uk: "tæks", phonetic_us: "tæks",
      pos: ["n","v"], meaning: "税；税额；对…征税", meaning_short: "税",
      root: "源自拉丁语 taxare（评估）", derivatives: ["taxation 征税","taxpayer 纳税人"],
      examples: [{"en":"The government increased taxes.","cn":"政府增加了税收。"}],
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
   * 功能名称：读取演示收藏
   * 功能简介：返回静态预览模式下的收藏 id 数组；只存在内存中，
   *           刷新页面即清空，不写入 localStorage。
   */
  function wzh_wb_demo_fav_read() {
    return wzh_wb_demo_fav_ids.slice();
  }

  /**
   * 功能名称：写入演示收藏
   * 功能简介：把单词 id 数组保存到内存变量，供静态预览的收藏列表临时使用。
   */
  function wzh_wb_demo_fav_write(wzh_list) {
    wzh_wb_demo_fav_ids = Array.isArray(wzh_list) ? wzh_list.slice() : [];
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

  /**
   * 功能名称：PUT 请求封装
   * 功能简介：wzh_wb_put(path, body) 返回 Promise，用于整行保存设置、计划与笔记。
   */
  function wzh_wb_put(wzh_path, wzh_body) {
    return wzh_wb_request('PUT', wzh_path, wzh_body || {});
  }

  /**
   * 功能名称：DELETE 请求封装
   * 功能简介：wzh_wb_del(path) 返回 Promise，用于删除生词、笔记、词书与搜索历史。
   */
  function wzh_wb_del(wzh_path) {
    return wzh_wb_request('DELETE', wzh_path, null);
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

  /* ---------- 搜索历史（MySQL 同步） ---------- */

  /**
   * 功能名称：读取搜索历史
   * 功能简介：从状态缓存读取当前用户的搜索关键词，最多返回 8 条；未登录时返回空数组。
   */
  function wzh_wb_history_get() {
    var wzh_list = wzh_state_get().history;
    return Array.isArray(wzh_list) ? wzh_list.slice(0, 8) : [];
  }

  /**
   * 功能名称：追加搜索历史
   * 功能简介：去重后插入到最前面并同步写入状态缓存，同时异步保存到 MySQL
   *           （POST /history，服务端只保留最近 8 条）；返回最新数组。
   */
  function wzh_wb_history_add(wzh_keyword) {
    var wzh_word = String(wzh_keyword || '').trim();
    if (!wzh_word) return wzh_wb_history_get();

    var wzh_list = wzh_wb_history_get().filter(function (wzh_item) {
      return wzh_item !== wzh_word;
    });
    wzh_list.unshift(wzh_word);
    wzh_list = wzh_list.slice(0, 8);
    wzh_state_get().history = wzh_list;

    if (!wzh_wb_is_login()) return wzh_list;
    wzh_wb_post('/history', { keyword: wzh_word }).then(function (wzh_data) {
      if (wzh_data && Array.isArray(wzh_data.history)) wzh_state_get().history = wzh_data.history;
    }).catch(function (wzh_err) {
      console.error('[wzh_wb] 搜索历史写入 MySQL 失败', wzh_err);
    });
    return wzh_list;
  }

  /**
   * 功能名称：清空搜索历史
   * 功能简介：先清空状态缓存，再异步调用 DELETE /history 删除数据库记录。
   */
  function wzh_wb_history_clear() {
    wzh_state_get().history = [];
    if (!wzh_wb_is_login()) return;
    wzh_wb_del('/history').catch(function (wzh_err) {
      console.error('[wzh_wb] 搜索历史清空失败', wzh_err);
    });
  }

  /* ---------- 学习数据状态缓存（MySQL 单一数据源） ---------- */

  // 学习设置与偏好的默认值，与后端 wzh_progressModel 的默认值保持一致
  var wzh_state_default_settings = {
    accent: 'us', rate: 0.9, theme: 'paper', remind: true, remindTime: '20:00', newPerDay: 20
  };
  var wzh_state_default_prefs = {
    autoSpeak: true, spellHint: true, listenType: false,
    splitMnemonic: true, confuse: true, reviewLimit: 20
  };

  var wzh_state_data = null;      // 最近一次 GET /state 的快照
  var wzh_state_loading = null;   // 加载中的 Promise，避免同一页面重复请求
  var wzh_state_guest = false;    // 当前是否处于未登录状态
  var wzh_state_error = '';       // 最近一次加载失败的原因

  /**
   * 功能名称：空状态
   * 功能简介：返回一份结构与 GET /state 完全一致的空快照，
   *           未登录、加载失败或首屏渲染前都用它兜底，避免各处判空。
   */
  function wzh_state_empty() {
    return {
      plan: null,
      records: {},
      days: {},
      settings: {
        accent: wzh_state_default_settings.accent,
        rate: wzh_state_default_settings.rate,
        theme: wzh_state_default_settings.theme,
        remind: wzh_state_default_settings.remind,
        remindTime: wzh_state_default_settings.remindTime,
        newPerDay: wzh_state_default_settings.newPerDay
      },
      prefs: {
        autoSpeak: wzh_state_default_prefs.autoSpeak,
        spellHint: wzh_state_default_prefs.spellHint,
        listenType: wzh_state_default_prefs.listenType,
        splitMnemonic: wzh_state_default_prefs.splitMnemonic,
        confuse: wzh_state_default_prefs.confuse,
        reviewLimit: wzh_state_default_prefs.reviewLimit
      },
      checkins: [],
      wordbook: {},
      mastered: {},
      notes: {},
      books: [],
      sentences: [],
      history: [],
      gameBest: 0
    };
  }

  /**
   * 功能名称：读取状态快照
   * 功能简介：返回内存中的状态对象（首次调用时初始化为空快照）；
   *           返回的是同一引用，调用方修改嵌套字段会直接更新缓存，
   *           顶层集合可用 wzh_state_set 整体替换。
   */
  function wzh_state_get() {
    if (!wzh_state_data) wzh_state_data = wzh_state_empty();
    return wzh_state_data;
  }

  /**
   * 功能名称：写入状态字段
   * 功能简介：整体替换快照中的某个顶层字段（如 history、wordbook、gameBest）。
   */
  function wzh_state_set(wzh_key, wzh_value) {
    wzh_state_get()[wzh_key] = wzh_value;
  }

  /**
   * 功能名称：后端快照归一化
   * 功能简介：把 GET /state 的返回与本地默认值合并，补齐缺失字段并做类型纠正，
   *           保证页面拿到的结构与空快照一致。
   */
  function wzh_state_normalize(wzh_data) {
    var wzh_base = wzh_state_empty();
    var wzh_src = wzh_data || {};

    if (wzh_src.plan && wzh_src.plan.bookId) {
      wzh_base.plan = {
        bookId: String(wzh_src.plan.bookId),
        newPerDay: Number(wzh_src.plan.newPerDay) || 20,
        reviewLimit: Number(wzh_src.plan.reviewLimit) || 60
      };
    }
    if (wzh_src.records && typeof wzh_src.records === 'object') wzh_base.records = wzh_src.records;
    if (wzh_src.days && typeof wzh_src.days === 'object') wzh_base.days = wzh_src.days;
    if (wzh_src.checkins && Array.isArray(wzh_src.checkins)) wzh_base.checkins = wzh_src.checkins;
    if (wzh_src.wordbook && typeof wzh_src.wordbook === 'object') wzh_base.wordbook = wzh_src.wordbook;
    if (wzh_src.mastered && typeof wzh_src.mastered === 'object') wzh_base.mastered = wzh_src.mastered;
    if (wzh_src.notes && typeof wzh_src.notes === 'object') wzh_base.notes = wzh_src.notes;
    if (Array.isArray(wzh_src.books)) wzh_base.books = wzh_src.books;
    if (Array.isArray(wzh_src.sentences)) wzh_base.sentences = wzh_src.sentences;
    if (Array.isArray(wzh_src.history)) wzh_base.history = wzh_src.history.slice(0, 8);
    if (wzh_src.gameBest !== undefined) wzh_base.gameBest = Number(wzh_src.gameBest) || 0;

    var wzh_set = wzh_src.settings || {};
    wzh_base.settings = {
      accent: wzh_set.accent === 'uk' ? 'uk' : 'us',
      rate: Number(wzh_set.rate) || wzh_state_default_settings.rate,
      theme: wzh_set.theme === 'night' ? 'night' : 'paper',
      remind: wzh_set.remind !== false,
      remindTime: /^\d{2}:\d{2}$/.test(wzh_set.remindTime || '') ? wzh_set.remindTime : '20:00',
      newPerDay: Number(wzh_set.newPerDay) || 20
    };

    var wzh_pref = wzh_src.prefs || {};
    wzh_base.prefs = {
      autoSpeak: wzh_pref.autoSpeak !== false,
      spellHint: wzh_pref.spellHint !== false,
      listenType: wzh_pref.listenType === true,
      splitMnemonic: wzh_pref.splitMnemonic !== false,
      confuse: wzh_pref.confuse !== false,
      reviewLimit: Number(wzh_pref.reviewLimit) || 20
    };

    return wzh_base;
  }

  /**
   * 功能名称：加载用户状态
   * 功能简介：已登录时请求 GET /api/wb/state 拉取 MySQL 中的学习计划、记忆记录、
   *           统计、设置、生词本、笔记、自定义词书等全部数据并写入内存缓存；
   *           未登录时直接使用空快照。返回的 Promise 永不 reject，页面初始化可直接 then。
   *           force 为 true 时强制重新请求。
   */
  function wzh_state_load(wzh_force) {
    if (wzh_state_loading && !wzh_force) return wzh_state_loading;

    if (!wzh_wb_is_login()) {
      wzh_state_data = wzh_state_empty();
      wzh_state_guest = true;
      wzh_state_error = '';
      wzh_state_loading = Promise.resolve(wzh_state_data);
      return wzh_state_loading;
    }

    wzh_state_guest = false;
    wzh_state_loading = wzh_wb_get('/state').then(function (wzh_data) {
      wzh_state_data = wzh_state_normalize(wzh_data);
      wzh_state_error = '';
      // 拿到设置后立即应用主题，避免夜间模式页面闪白
      wzh_wb_apply_theme();
      return wzh_state_data;
    }, function (wzh_err) {
      wzh_state_error = (wzh_err && wzh_err.message) || '学习数据加载失败';
      console.error('[wzh_wb] 学习数据加载失败', wzh_err);
      // 只有鉴权失败才清理登录态；网络异常保留 token，刷新后可重试
      if (wzh_err && wzh_err.wzh_code === 401) {
        wzh_wb_login_clear();
        wzh_state_guest = true;
      }
      wzh_state_data = wzh_state_empty();
      wzh_wb_apply_theme();
      return wzh_state_data;
    });
    return wzh_state_loading;
  }

  /**
   * 功能名称：刷新用户状态
   * 功能简介：强制重新拉取一次 GET /state，用于登录后或数据变更后的整体校准。
   */
  function wzh_state_refresh() {
    return wzh_state_load(true);
  }

  /**
   * 功能名称：是否未登录
   * 功能简介：返回加载状态时是否识别为未登录（含 token 失效），
   *           学习页据此展示登录引导而不是空白数据。
   */
  function wzh_state_is_guest() {
    return wzh_state_guest;
  }

  /**
   * 功能名称：读取最近一次加载错误
   * 功能简介：返回错误文案，成功或未登录时为空字符串。
   */
  function wzh_state_last_error() {
    return wzh_state_error;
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
   * 功能简介：DOM 就绪后启动页头滚动监听，并拉取当前用户的学习数据快照；
   *           数据到达后重新应用主题，让夜间模式在所有页面生效。
   */
  function wzh_wb_init() {
    wzh_wb_show_static_banner();
    wzh_wb_init_scroll();
    wzh_wb_apply_theme();
    wzh_state_load().then(wzh_wb_apply_theme);
  }

  /**
   * 功能名称：应用主题
   * 功能简介：读取 MySQL 同步来的学习设置里的 theme 字段，为 body 切换夜间主题类，
   *           让未加载学习引擎的页面（词书、详情、搜索、我的等）也保持主题一致。
   */
  function wzh_wb_apply_theme() {
    var wzh_settings = wzh_state_get().settings || {};
    if (wzh_doc.body) {
      wzh_doc.body.classList.toggle('wzh_theme_night', wzh_settings.theme === 'night');
    }
  }

  if (wzh_doc.readyState === 'loading') {
    wzh_doc.addEventListener('DOMContentLoaded', wzh_wb_init);
  } else {
    wzh_wb_init();
  }

  /* 暴露全局：函数保持 wzh_ 前缀，同时挂在 WZH_WB 命名空间下便于查阅 */
  wzh_win.wzh_wb_get = wzh_wb_get;
  wzh_win.wzh_wb_post = wzh_wb_post;
  wzh_win.wzh_wb_put = wzh_wb_put;
  wzh_win.wzh_wb_del = wzh_wb_del;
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

  // 学习数据状态缓存：页面初始化与学习引擎共用同一份 MySQL 快照
  wzh_win.wzh_state_get = wzh_state_get;
  wzh_win.wzh_state_set = wzh_state_set;
  wzh_win.wzh_state_load = wzh_state_load;
  wzh_win.wzh_state_refresh = wzh_state_refresh;
  wzh_win.wzh_state_is_guest = wzh_state_is_guest;
  wzh_win.wzh_state_last_error = wzh_state_last_error;
  wzh_win.wzh_state_ready = wzh_state_load();

  wzh_win.WZH_WB = {
    wzh_get: wzh_wb_get,
    wzh_post: wzh_wb_post,
    wzh_put: wzh_wb_put,
    wzh_del: wzh_wb_del,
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
