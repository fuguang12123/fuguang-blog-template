<script setup lang="ts">
import type { BlogStats, PostSummary } from '~/types/blog'
const props = defineProps<{ posts: PostSummary[]; stats: BlogStats | null; failed?: boolean; statsFailed?: boolean }>()
const { author, stage } = useAppConfig()
const { applicationBoard } = useRuntimeConfig().public
const latest = computed(() => props.posts[0])
const more = computed(() => props.posts.slice(1, 4))
const { data: applications, error: stageError } = await useFetch('/api/stage', { key: 'stage-summary', immediate: applicationBoard })
</script>

<template>
<section id="now" class="wrap sec">
      <div class="sec-h reveal">
        <div>
          <span class="tagl wob">01 / 此刻</span><br />
          <h2 class="h2 disp">此刻<DoodleUnderline class="ac draw" /></h2>
        </div>
        <span class="hand sub">一点记录，一点热爱，一直向前</span>
      </div>

      <div class="wall">
        <NuxtLink v-if="latest" class="st bx sy s22 r1 reveal" :to="`/posts/${latest.slug}`">
          <span class="tape t2" />
          <span class="hn ac fresh">新鲜出炉！</span>
          <div class="lab"><span>最新文章</span><span>{{ fmtDate(latest.publishedAt, 'md') }}</span></div>
          <div class="cover-b" :class="{ has: latest.coverUrl }">
            <img v-if="latest.coverUrl" :src="latest.coverUrl" :srcset="srcsetFor(latest.coverUrl)" sizes="(max-width: 640px) 100vw, 600px" alt="" loading="lazy" decoding="async" />
            <template v-if="!latest.coverUrl"><div class="cover-issue mono">写给未来的自己</div><div class="cover-lettering kl">保持热爱<br /><span>继续向前</span></div><div class="cover-caption hand">慢慢来，也会很快。</div></template><span class="stamp hand wob">新作！</span>
          </div>
          <div class="ftitle disp">{{ latest.title }}</div>
          <div class="meta">{{ latest.readingMinutes }} 分钟 · {{ latest.likeCount }} 次点赞 · #{{ latest.category }}</div>
        </NuxtLink>
        <div v-else class="st bx sy s22 r1 reveal">
          <div class="lab"><span>最新文章</span></div>
          <div class="ftitle disp">{{ failed ? '文章暂时没加载出来' : '故事从第一篇开始' }}</div>
          <p class="meta">{{ failed ? '稍后刷新试试，文章还在这里。' : '这里会放下最新的思考和生活记录。' }}</p>
        </div>

        <NuxtLink v-if="applicationBoard" to="/stage" class="st bx w s21 r2 reveal"><div class="lab"><span>投递漏斗</span><span>看看进度 ↗</span></div><StageFunnel v-if="applications" :counts="applications.funnel" compact /><p v-else class="hand quiet-note">{{ stageError ? '看板暂时没加载出来' : '从第一条投递开始记录。' }}</p><div class="meta">{{ applications?.total ?? '—' }} 条可展示投递 · 公司默认匿名</div></NuxtLink>
        <div v-else class="st bx w s21 r2 reveal">
          <div class="lab"><span>在写什么</span><span>按分类</span></div>
          <div v-if="stats?.categories.length" class="fun">
            <template v-for="(c, i) in (stats?.categories ?? []).slice(0, 5)" :key="c.category">
              <span v-if="i" class="fa" aria-hidden="true">·</span>
              <NuxtLink class="fb" :class="{ win: c.category === stage.category }" :to="{ path: '/posts', query: { category: c.category } }">
                <b class="disp">{{ c.n }}</b><small>{{ c.category }}</small>
              </NuxtLink>
            </template>
          </div><p v-if="!stats?.categories.length" class="hand quiet-note">{{ statsFailed ? '统计暂时没加载出来' : '慢慢写，慢慢积累。' }}</p>
        </div>

        <div class="st bx sp r3 reveal">
          <div class="lab"><span>已发布</span></div>
          <div class="big disp">{{ stats?.posts ?? '—' }}</div>
          <div class="kl">篇文章</div>
          <span class="hn keep">继续写呀</span>
        </div>

        <div class="st bx sg r4 reveal">
          <div class="lab">
            <span>收到的赞</span>
            <DoodleFlame class="ac" width="18" height="22" />
          </div>
          <div class="big disp">{{ stats?.likes ?? '—' }}</div>
          <div class="kl">阅读 {{ stats?.views ?? '—' }} 次</div>
        </div>

        <div class="st bx sb s21 r2 reveal">
          <div class="lab"><span>还有这些</span><NuxtLink to="/posts" class="all">全部 →</NuxtLink></div>
          <ul class="mini">
            <li v-for="p in more" :key="p.slug">
              <NuxtLink :to="`/posts/${p.slug}`"><span class="mono">{{ fmtDate(p.publishedAt, 'md') }}</span>{{ p.title }}</NuxtLink>
            </li>
            <li v-if="!more.length" class="muted-li">更多文章正在路上…</li>
          </ul>
        </div>

        <a class="st bx w r1 reveal" href="/rss.xml">
          <div class="lab"><span>订阅</span><span>RSS</span></div>
          <div class="rss">
            <svg width="56" height="56" viewBox="0 0 24 24" class="ic" aria-hidden="true"><path d="M5 5a14 14 0 0 1 14 14M5 11a8 8 0 0 1 8 8" /><circle class="icf" cx="6" cy="18" r="1.8" /></svg>
            <span class="hand">新文章第一时间送到</span>
          </div>
        </a>

        <div class="st bx k r3 reveal">
          <div class="lab"><span>关于我</span><DoodleSmiley  width="30" height="30" /></div>
          <div class="kl about">{{ author.bio }}</div>
          <div class="tags links">
            <a v-for="(l, i) in author.links" :key="l.label" class="tag" :class="i % 2 ? 'wob2' : 'wob'" :href="l.href" :target="l.href.startsWith('http') ? '_blank' : undefined" rel="noopener">{{ l.label }}</a>
          </div>
        </div>
      </div>
    </section>
</template>

<style scoped>
#now { border-top: 1px solid var(--hairline); }
.sub { font-size: 22px; color: var(--mute); transform: rotate(-2deg); }
.wall { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); grid-auto-rows: minmax(202px, auto); gap: 24px; }
.st { position: relative; display: block; min-width: 0; padding: 23px; transition: transform var(--motion-hover) var(--ease-ui); }
@media (hover: hover) and (pointer: fine) {
  a.st:hover { transform: translate(-2px, -3px) rotate(0deg); }
}
.r1 { transform: rotate(-1.2deg); }.r2 { transform: rotate(1.4deg); }.r3 { transform: rotate(-.8deg); }.r4 { transform: rotate(1deg); }
.s22 { grid-column: span 2; grid-row: span 2; }.s21 { grid-column: span 2; }
.lab { display: flex; justify-content: space-between; gap: 8px; align-items: center; font-weight: 700; font-size: 11px; letter-spacing: .045em; }
.t2 { left: 42%; top: -13px; transform: rotate(3deg); }.fresh { right: 18px; top: -30px; font-size: 23px; transform: rotate(6deg); }
.cover-b { position: relative; height: 205px; margin-top: 20px; overflow: hidden; border: 3px solid var(--line); border-radius: 16px 8px 18px 10px; background: var(--card); color: var(--ink); }
.cover-b:not(.has)::after { content: ''; position: absolute; width: 120px; height: 120px; right: -37px; top: -37px; background: var(--sp); border: 2px solid var(--line); border-radius: 50%; }
.cover-b:not(.has)::before { content: ''; position: absolute; width: 150px; height: 45px; bottom: -17px; right: -15px; border: 2px solid var(--line); background: repeating-linear-gradient(-45deg, var(--sg) 0 9px, var(--card) 9px 17px); rotate: -23deg; }
.cover-b img { width: 100%; height: 100%; object-fit: cover; }
.cover-issue { position: relative; z-index: 1; margin: 17px 21px 0; color: var(--mute); font-size: 10px; letter-spacing: .12em; }
.cover-lettering { position: relative; z-index: 1; margin: 12px 21px 0; font-size: clamp(28px, 3vw, 42px); line-height: 1.22; letter-spacing: .02em; }.cover-lettering span { color: var(--ay); -webkit-text-stroke: 1px var(--line); }
.cover-caption { position: absolute; left: 22px; bottom: 15px; font-size: 17px; color: var(--mute); }
.stamp { position: absolute; right: 19px; bottom: 47px; z-index: 2; padding: 2px 8px; background: var(--ay); color: var(--onA); border: 3px solid var(--line); transform: rotate(8deg); font-size: 18px; }
.ftitle { margin: 20px 0 6px; font-size: 25px; line-height: 1.45; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.fun { display: flex; align-items: center; gap: 7px; margin-top: 26px; flex-wrap: wrap; }
.fb { min-width: 0; flex: 1 50px; padding: 11px 6px; border: 2px solid var(--line); border-radius: var(--r-sm); background: var(--soft); color: var(--ink); text-align: center; transition: transform .15s; }
.fb b { display: block; font-size: 27px; line-height: 1; font-variant-numeric: tabular-nums; }.fb small { font-size: 10px; font-weight: 500; overflow-wrap: anywhere; }.fb.win { background: var(--ag); color: var(--onA); }
.fun > .fa { color: var(--mute); font-size: 12px; }
.big { font-size: 72px; line-height: 1; margin-top: 15px; font-variant-numeric: tabular-nums; }.big + .kl { font-size: 17px; }
html.dark .sp .big { color: var(--ap); }html.dark .sg .big { color: var(--ag); }
.keep { right: 14px; bottom: 12px; font-size: 21px; transform: rotate(-5deg); }
.mini { list-style: none; margin: 14px 0 0; padding: 0; display: grid; gap: 8px; }
.mini a { display: flex; gap: 10px; align-items: baseline; font-weight: 500; font-size: 15px; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }.mini a:hover { text-decoration: underline wavy; text-underline-offset: 4px; }.mini .mono { flex: none; font-size: 11px; }
.muted-li { color: var(--mute); }.all { letter-spacing: 0; }.quiet-note { color: var(--mute); font-size: 24px; }
.rss { display: flex; flex-direction: column; gap: 10px; margin-top: 16px; }.rss .hand { font-size: 24px; transform: rotate(-3deg); }
.about { font-size: 26px; margin-top: 10px; line-height: 1.25; }.links { margin-top: 14px; }.links .tag { background: transparent; color: inherit; border-color: currentColor; }
@media (max-width: 900px) { .wall { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
@media (max-width: 640px) { .sub { font-size: 19px; }.wall { grid-template-columns: minmax(0, 1fr); grid-auto-rows: auto; gap: 23px; }.s22, .s21 { grid-column: auto; grid-row: auto; }.st { min-height: 190px; padding: 21px; }.st.s22 { min-height: 385px; }.ftitle { font-size: 23px; }.cover-lettering { font-size: 39px; }.fb b { font-size: 24px; } }
</style>
