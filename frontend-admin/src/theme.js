// light / dark: follows the system until chosen with the button, the choice is kept in this browser

export function savedTheme() {
  try {
    return localStorage.getItem('theme')
  } catch {
    return null
  }
}

export function saveTheme(theme) {
  document.documentElement.dataset.theme = theme
  try {
    localStorage.setItem('theme', theme)
  } catch {
    // private mode: only for this visit
  }
}

export function isDark() {
  const chosen = document.documentElement.dataset.theme
  return chosen ? chosen === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches
}
