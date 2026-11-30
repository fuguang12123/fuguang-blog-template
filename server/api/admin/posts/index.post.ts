export default defineEventHandler(async (event) => {
  const input = await readValidatedBody(event, PostInput.parse)
  const values = await buildPostValues(input)
  try {
    const [row] = await useDb().insert(schema.posts).values(values).returning({ id: schema.posts.id, slug: schema.posts.slug })
    setResponseStatus(event, 201)
    return row
  } catch (err) {
    rethrowSlugConflict(err)
  }
})
