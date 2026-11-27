const THEME_IDS = Object.freeze(['graphite', 'pearl', 'midnight', 'ocean', 'forest', 'amber', 'rose'])

function validateTheme(theme) {
  if (!THEME_IDS.includes(theme)) throw new Error('Choose a supported appearance theme.')
  return theme
}

module.exports = { THEME_IDS, validateTheme }
