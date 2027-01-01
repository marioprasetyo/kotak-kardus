// Staging is a public test room with its own browser storage and no cloud saves.
export default {
  async fetch(request, env) {
    const url = new URL(request.url)
    if (url.protocol !== 'https:') {
      url.protocol = 'https:'
      return Response.redirect(url.href, 308)
    }
    const page = await env.ASSETS.fetch(request)
    const response = new Response(page.body, page)
    response.headers.set('X-Robots-Tag', 'noindex, nofollow')
    return response
  },
}
