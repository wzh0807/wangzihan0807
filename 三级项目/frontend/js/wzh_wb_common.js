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
    { wzh_key: 'list', wzh_href: 'list.html', wzh_label: '词书', wzh_icon: 'images/icons/wb-book.svg' },
    { wzh_key: 'search', wzh_href: 'search.html', wzh_label: '搜索', wzh_icon: 'images/icons/wb-search.svg' },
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

  /* 内置演示数据：4 个分类、11 本词书、15 个常用词，字段与真实接口保持一致 */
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
      id: 'w001', word: 'candidate', phonetic_uk: '/ˈkændɪdət/', phonetic_us: '/ˈkændɪdət/',
      pos: ['n'], meaning: '候选人；应试者', meaning_short: '候选人',
      root: 'cand（白、光亮）→ 古罗马候选人穿白袍', derivatives: ['candidacy n. 候选资格', 'candid adj. 坦率的'],
      examples: [{ en: 'There are three candidates for the position.', cn: '这个职位有三名候选人。' }],
      frequency: 82, difficulty: 2, book_id: 'cet4'
    },
    {
      id: 'w002', word: 'benefit', phonetic_uk: '/ˈbenɪfɪt/', phonetic_us: '/ˈbenɪfɪt/',
      pos: ['n', 'v'], meaning: '利益，好处；有益于', meaning_short: '好处',
      root: 'bene（好）+ fit（做）', derivatives: ['beneficial adj. 有益的', 'beneficiary n. 受益人'],
      examples: [{ en: 'Regular exercise benefits both body and mind.', cn: '经常锻炼有益于身心。' }],
      frequency: 95, difficulty: 1, book_id: 'cet4'
    },
    {
      id: 'w003', word: 'abandon', phonetic_uk: '/əˈbændən/', phonetic_us: '/əˈbændən/',
      pos: ['v'], meaning: '放弃；抛弃；遗弃', meaning_short: '放弃',
      root: 'a-（加强）+ band（约束）→ 解除束缚', derivatives: ['abandonment n. 抛弃', 'abandoned adj. 被遗弃的'],
      examples: [{ en: 'They had to abandon the plan because of the storm.', cn: '因为暴风雨，他们不得不放弃这个计划。' }],
      frequency: 88, difficulty: 2, book_id: 'cet4'
    },
    {
      id: 'w004', word: 'ability', phonetic_uk: '/əˈbɪləti/', phonetic_us: '/əˈbɪləti/',
      pos: ['n'], meaning: '能力，才能', meaning_short: '能力',
      root: '-abil-（能够）', derivatives: ['able adj. 能够的', 'enable v. 使能够'],
      examples: [{ en: 'She has the ability to solve complex problems.', cn: '她有解决复杂问题的能力。' }],
      frequency: 91, difficulty: 1, book_id: 'cet4'
    },
    {
      id: 'w005', word: 'constant', phonetic_uk: '/ˈkɒnstənt/', phonetic_us: '/ˈkɑːnstənt/',
      pos: ['adj'], meaning: '持续的；不变的；忠实的', meaning_short: '持续的',
      root: 'st（站立）→ 始终站立不动', derivatives: ['constantly adv. 不断地', 'constancy n. 恒定'],
      examples: [{ en: 'The constant noise made it hard to concentrate.', cn: '持续的噪音让人难以集中注意力。' }],
      frequency: 76, difficulty: 2, book_id: 'cet4'
    },
    {
      id: 'w006', word: 'demonstrate', phonetic_uk: '/ˈdemənstreɪt/', phonetic_us: '/ˈdemənstreɪt/',
      pos: ['v'], meaning: '证明；演示；示威', meaning_short: '证明',
      root: 'monstr（显示）', derivatives: ['demonstration n. 演示', 'demonstrative adj. 说明的'],
      examples: [{ en: 'The experiment demonstrates how heat affects pressure.', cn: '这个实验证明了热量如何影响压力。' }],
      frequency: 70, difficulty: 3, book_id: 'cet4'
    },
    {
      id: 'w007', word: 'ambiguous', phonetic_uk: '/æmˈbɪɡjuəs/', phonetic_us: '/æmˈbɪɡjuəs/',
      pos: ['adj'], meaning: '模棱两可的；含糊不清的', meaning_short: '模糊的',
      root: 'ambi-（两个）+ ag（做）→ 可作两种解释', derivatives: ['ambiguity n. 歧义'],
      examples: [{ en: 'His answer was ambiguous and satisfied no one.', cn: '他的回答模棱两可，谁都不满意。' }],
      frequency: 61, difficulty: 4, book_id: 'cet6'
    },
    {
      id: 'w008', word: 'compromise', phonetic_uk: '/ˈkɒmprəmaɪz/', phonetic_us: '/ˈkɑːmprəmaɪz/',
      pos: ['n', 'v'], meaning: '妥协，折中；危及', meaning_short: '妥协',
      root: 'com-（共同）+ promise（承诺）', derivatives: ['compromising adj. 有损名誉的'],
      examples: [{ en: 'Both sides agreed to a compromise after long talks.', cn: '经过长时间谈判，双方同意折中。' }],
      frequency: 64, difficulty: 3, book_id: 'cet6'
    },
    {
      id: 'w009', word: 'accept', phonetic_uk: '/əkˈsept/', phonetic_us: '/əkˈsept/',
      pos: ['v'], meaning: '接受；承认；同意', meaning_short: '接受',
      root: 'cept（拿、取）', derivatives: ['acceptance n. 接受', 'acceptable adj. 可接受的'],
      examples: [{ en: 'She accepted the job offer without hesitation.', cn: '她毫不犹豫地接受了这份工作邀请。' }],
      frequency: 98, difficulty: 1, book_id: 'gaokao'
    },
    {
      id: 'w010', word: 'achieve', phonetic_uk: '/əˈtʃiːv/', phonetic_us: '/əˈtʃiːv/',
      pos: ['v'], meaning: '实现；达到；取得', meaning_short: '实现',
      root: 'chief（头）→ 达到顶点', derivatives: ['achievement n. 成就', 'achievable adj. 可实现的'],
      examples: [{ en: 'You can achieve your goals through steady effort.', cn: '通过持续努力，你能实现目标。' }],
      frequency: 93, difficulty: 2, book_id: 'gaokao'
    },
    {
      id: 'w011', word: 'acquire', phonetic_uk: '/əˈkwaɪə(r)/', phonetic_us: '/əˈkwaɪər/',
      pos: ['v'], meaning: '获得；学到；养成', meaning_short: '获得',
      root: 'quir（寻求）', derivatives: ['acquisition n. 获得', 'acquired adj. 后天获得的'],
      examples: [{ en: 'Children acquire language quickly in a good environment.', cn: '在良好环境中，孩子能快速习得语言。' }],
      frequency: 72, difficulty: 3, book_id: 'ielts'
    },
    {
      id: 'w012', word: 'coherent', phonetic_uk: '/kəʊˈhɪərənt/', phonetic_us: '/koʊˈhɪrənt/',
      pos: ['adj'], meaning: '连贯的；一致的；有条理的', meaning_short: '连贯的',
      root: 'her（粘着）→ 连在一起', derivatives: ['coherence n. 连贯性', 'coherently adv. 连贯地'],
      examples: [{ en: 'The essay presents a coherent argument.', cn: '这篇文章提出了连贯的论点。' }],
      frequency: 58, difficulty: 4, book_id: 'kaoyan'
    },
    {
      id: 'w013', word: 'negotiate', phonetic_uk: '/nɪˈɡəʊʃieɪt/', phonetic_us: '/nɪˈɡoʊʃieɪt/',
      pos: ['v'], meaning: '谈判；协商；顺利通过', meaning_short: '谈判',
      root: 'negoti（事务）', derivatives: ['negotiation n. 谈判', 'negotiator n. 谈判者'],
      examples: [{ en: 'We need to negotiate the price before signing.', cn: '签约前我们需要谈好价格。' }],
      frequency: 55, difficulty: 3, book_id: 'business'
    },
    {
      id: 'w014', word: 'hypothesis', phonetic_uk: '/haɪˈpɒθəsɪs/', phonetic_us: '/haɪˈpɑːθəsɪs/',
      pos: ['n'], meaning: '假设；假说', meaning_short: '假设',
      root: 'hypo-（下）+ thesis（放置）→ 基础命题', derivatives: ['hypothesize v. 假设', 'hypothetical adj. 假设的'],
      examples: [{ en: 'The data support the hypothesis.', cn: '数据支持这一假设。' }],
      frequency: 60, difficulty: 4, book_id: 'toefl'
    },
    {
      id: 'w015', word: 'pragmatic', phonetic_uk: '/præɡˈmætɪk/', phonetic_us: '/præɡˈmætɪk/',
      pos: ['adj'], meaning: '务实的；实用主义的', meaning_short: '务实的',
      root: 'pragma（行为、事情）', derivatives: ['pragmatism n. 实用主义', 'pragmatist n. 务实者'],
      examples: [{ en: 'She took a pragmatic approach to the problem.', cn: '她以务实的方式处理这个问题。' }],
      frequency: 52, difficulty: 5, book_id: 'gre'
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
      nickname: wzh_username === 'demo' ? '演示用户' : wzh_username,
      avatar: null,
      role: 'user'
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
    if (wzh_p === '/words/detail' && wzh_m === 'GET') return wzh_wb_demo_word_detail(wzh_payload);
    if (wzh_p === '/words/search' && wzh_m === 'GET') {
      var wzh_kw = String((wzh_payload && wzh_payload.kw) || '').trim();
      if (!wzh_kw) return wzh_wb_demo_fail('请输入搜索关键词 kw');
      return wzh_wb_demo_ok(wzh_wb_demo_words_list(wzh_payload));
    }
    if (wzh_p === '/stats' && wzh_m === 'GET') {
      return wzh_wb_demo_ok({ wordCount: 165, bookCount: 11, userCount: 2, favoriteCount: 4 });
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
