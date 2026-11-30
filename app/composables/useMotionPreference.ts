export function useMotionPreference() {
  const enabled = useState('motion-enabled', () => true)
  const systemReduced = useState('motion-system-reduced', () => false)
  const reduced = computed(() => !enabled.value || systemReduced.value)

  function toggle() {
    enabled.value = !enabled.value
    if (import.meta.client) {
      try { localStorage.setItem('blog-motion', enabled.value ? 'on' : 'off') } catch {}
    }
  }

  return { enabled, systemReduced, reduced, toggle }
}
