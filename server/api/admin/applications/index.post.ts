export default defineEventHandler(async (event) => {
  const input = await readValidatedBody(event, ApplicationInput.parse)
  const [row] = await useDb().insert(schema.applications).values(applicationValues(input)).returning()
  setResponseStatus(event, 201)
  return row!
})
