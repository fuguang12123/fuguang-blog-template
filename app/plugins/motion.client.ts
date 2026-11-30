export default defineNuxtPlugin((nuxtApp) => {
  const { enabled, systemReduced, reduced } = useMotionPreference()
  const seen = new WeakSet<Element>()
  const drawn = new WeakSet<SVGGeometryElement>()
  const waiting = new Set<HTMLElement>()
  const jobs = new Set<Animation>()
  const preference = window.matchMedia('(prefers-reduced-motion: reduce)')
  let observer: IntersectionObserver | undefined
  let mutations: MutationObserver | undefined
  let scheduled = 0
  let mounted = false
  let keyboard = false
  let easing = ''

  function animate(node: HTMLElement | SVGElement, frames: Keyframe[], duration: number, delay = 0) {
    if (reduced.value || keyboard || document.hidden || !node.isConnected || !node.animate) return
    const animation = node.animate(frames, { duration, delay, easing, fill: 'backwards' })
    jobs.add(animation)
    const release = () => { jobs.delete(animation) }
    // Cancellation rejects finished; consume it when changing route or preference.
    void animation.finished.then(release, release)
  }

  function enter(node: HTMLElement, delay = 0) {
    const paper = node.dataset.reveal === 'paper'
    // Independent properties preserve the card's authored transform and hover.
    animate(node, [
      { opacity: 0, translate: `0 ${paper ? 8 : 12}px`, ...(paper ? { rotate: '-.45deg' } : {}) },
      { opacity: 1, translate: '0 0', ...(paper ? { rotate: '0deg' } : {}) },
    ], 280, delay)
  }

  function draw(root: Element, delay = 0) {
    root.querySelectorAll<SVGGeometryElement>('.draw path, .draw ellipse').forEach((path) => {
      if (drawn.has(path)) return
      drawn.add(path)
      if (reduced.value || keyboard || document.hidden) return
      let length = 0
      try { length = path.getTotalLength() } catch { return }
      if (!length) return
      // A small, once-only SVG ink effect; unlike card entry this needs paint.
      animate(path, [
        { strokeDasharray: `${length} ${length}`, strokeDashoffset: String(length) },
        { strokeDasharray: `${length} ${length}`, strokeDashoffset: '0' },
      ], 500, delay)
    })
  }

  function stop() {
    for (const animation of jobs) animation.cancel()
    jobs.clear()
    // Keep the observer usable for the next route and newly inserted content.
    for (const node of waiting) observer?.unobserve(node)
    waiting.clear()
  }

  function scan() {
    scheduled = 0
    const root = document.querySelector('.site')
    if (!root) return
    root.querySelectorAll<HTMLElement>('[data-enter]').forEach((node) => {
      if (seen.has(node)) return
      seen.add(node)
      const delay = Math.min(180, Math.max(0, Number(node.dataset.enter) || 0) * 1000)
      enter(node, delay)
      draw(node, delay + 60)
    })
    root.querySelectorAll<HTMLElement>('.reveal').forEach((node) => {
      if (seen.has(node)) return
      seen.add(node)
      if (reduced.value || keyboard || !observer) { draw(node); return }
      if (node.parentElement?.closest('.reveal')) { draw(node); return }
      // Content remains readable if observation is interrupted or JS stops.
      waiting.add(node)
      observer.observe(node)
    })
    root.querySelectorAll('.draw').forEach((svg) => {
      if (!svg.closest('.reveal') && !svg.closest('[data-enter]')) draw(svg.parentElement ?? svg)
    })
  }

  function queueScan() {
    if (!mounted || scheduled) return
    scheduled = requestAnimationFrame(scan)
  }

  const onPreference = () => { systemReduced.value = preference.matches }
  const onVisibility = () => { if (document.hidden) stop(); else queueScan() }
  const onKey = () => {
    keyboard = true
    document.documentElement.dataset.input = 'keyboard'
    stop()
  }
  const onPointer = () => {
    keyboard = false
    document.documentElement.dataset.input = 'pointer'
  }
  const stopWatch = watch(reduced, (value) => {
    document.documentElement.dataset.motion = value ? 'off' : 'on'
    if (value) stop()
    else queueScan()
  }, { flush: 'sync' })

  onNuxtReady(() => {
    mounted = true
    easing = getComputedStyle(document.documentElement).getPropertyValue('--ease-ui').trim()
    try { enabled.value = localStorage.getItem('blog-motion') !== 'off' } catch {}
    onPreference()
    document.documentElement.dataset.motion = reduced.value ? 'off' : 'on'
    if ('IntersectionObserver' in window) {
      observer = new IntersectionObserver((entries) => {
        let serial = 0
        for (const entry of entries) {
          const node = entry.target as HTMLElement
          if (!node.isConnected) { observer!.unobserve(node); waiting.delete(node); continue }
          if (!entry.isIntersecting) continue
          observer!.unobserve(node)
          waiting.delete(node)
          const delay = Math.min(serial++ * 40, 120)
          enter(node, delay)
          draw(node, delay + 60)
        }
      }, { threshold: .06, rootMargin: '0px 0px -24px 0px' })
    }
    preference.addEventListener('change', onPreference)
    document.addEventListener('visibilitychange', onVisibility)
    document.addEventListener('keydown', onKey, true)
    document.addEventListener('pointerdown', onPointer, true)
    mutations = new MutationObserver((records) => {
      if (records.some((record) => [...record.addedNodes].some((node) => node instanceof Element && (node.matches('.site, .reveal, .draw, [data-enter]') || node.querySelector('.reveal, .draw, [data-enter]'))))) queueScan()
    })
    mutations.observe(document.body, { childList: true, subtree: true })
    scan()
  })
  nuxtApp.hook('page:start', stop)
  nuxtApp.hook('page:finish', queueScan)

  function dispose() {
    mounted = false
    stop()
    observer?.disconnect()
    cancelAnimationFrame(scheduled)
    mutations?.disconnect()
    stopWatch()
    preference.removeEventListener('change', onPreference)
    document.removeEventListener('visibilitychange', onVisibility)
    document.removeEventListener('keydown', onKey, true)
    document.removeEventListener('pointerdown', onPointer, true)
  }
  if (import.meta.hot) import.meta.hot.dispose(dispose)
})
