// Guest saves belong to one browser origin. Canonicalize the entry pages
// before any game code runs. Cloudflare serves heavy assets directly.
export default {
  fetch(request, env) {
    const url = new URL(request.url)
    if (url.origin !== 'https://lifeinalbums.lol') {
      url.protocol = 'https:'
      url.hostname = 'lifeinalbums.lol'
      url.port = ''
      return Response.redirect(url.href, 308)
    }
    return env.ASSETS.fetch(request)
  },
}
