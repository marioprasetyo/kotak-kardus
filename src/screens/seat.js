// Where the line of help sits: high, or low while the thing in your hand is behind the high place. Only the rule, no picture.
const FREE = 700 // it goes back up after the high place was free this long, in milliseconds

// `s` holds where it is (`at`) and when the high place was last taken (`since`). `behind` says where the thing in your hand is.
export function seat(s, behind, now) {
  const other = s.at === 'high' ? 'low' : 'high'
  if (behind.high) s.since = now
  if (behind[s.at] ? !behind[other] : s.at === 'low' && now - s.since > FREE) s.at = other
  return s.at
}
