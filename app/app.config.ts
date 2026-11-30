export default defineAppConfig({
  author: {
    name: '博主',
    initial: 'B',
    role: '这里是我的个人博客',
    bio: '记录项目、学习和日常。',
    now: [
      { k: '在写', v: '技术与随笔' },
      { k: '在做', v: '记录手边的小项目' },
    ],
    mood: '今天也写一点。',
    links: [
      { label: 'RSS', href: '/rss.xml' },
    ],
  },
  stage: {
    label: '正在记录',
    title: '投递看板',
    category: '随笔',
  },
  ticker: ['写代码，也写生活', '项目 · 学习 · 日常', 'RSS 订阅已开启'],
})
