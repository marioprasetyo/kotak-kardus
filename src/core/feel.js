// How things move. Every spring here behaves the same on a slow and on a fast screen. Only numbers, tested without a browser.

export const clamp = (n, least, most) => Math.max(least, Math.min(most, n))
// Part of the way from x to y, and exactly y once it is close.
export const ease = (x, y, a) => (Math.abs(x - y) < 0.0003 ? y : x + (y - x) * a)

// Glides to its goal without overshooting. s = [value, speed]. A larger w is quicker.
export function glide(s, goal, w, dt) {
  const off = s[0] - goal,
    b = s[1] + w * off,
    fade = Math.exp(-w * dt)
  s[0] = goal + (off + b * dt) * fade
  s[1] = (s[1] - b * w * dt) * fade
  return s[0]
}

// Swings past its goal and settles, like something soft. loose = 0 swings forever, 1 never overshoots.
export function sway(s, goal, w, loose, dt) {
  const off = s[0] - goal,
    k = w * loose,
    f = w * Math.sqrt(1 - loose * loose),
    fade = Math.exp(-k * dt),
    c = Math.cos(f * dt),
    n = Math.sin(f * dt),
    b = (s[1] + k * off) / f
  s[0] = goal + fade * (off * c + b * n)
  s[1] = fade * (s[1] * c - (k * b + f * off) * n)
  return s[0]
}
