export default defineEventHandler(async (event) => {
  const body = await readBody(event)

  try {
    return await djangoFetch(event, '/api/admin/change-password/', {
      method: 'POST',
      body: {
        current_password: body?.current_password,
        new_password: body?.new_password,
      },
    })
  } catch (e: any) {
    console.error('[change-password]', e?.statusCode, e?.statusMessage ?? e)

    throw createError({
      statusCode: e?.statusCode || 500,
      statusMessage: e?.statusMessage,
      data: { error: e?.statusMessage },
    })
  }
})