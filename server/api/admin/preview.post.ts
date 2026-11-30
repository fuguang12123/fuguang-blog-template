import { z } from 'zod'

const Body = z.object({ mdSource: z.string().max(500_000) })

export default defineEventHandler(async (event) => {
  const { mdSource } = await readValidatedBody(event, Body.parse)
  const { html, toc, readingMinutes } = await renderMarkdown(mdSource)
  return { html, toc, readingMinutes }
})
