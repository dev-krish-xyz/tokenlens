// Runs before first paint so the dashboard never flashes the wrong theme.
// Keep in sync with the storage key + attribute used by ThemeProvider.
const SCRIPT = `(function(){try{var p=localStorage.getItem('tl-theme');var r=(p==='light'||p==='dark')?p:(window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light');document.documentElement.setAttribute('data-tl-theme',r)}catch(e){document.documentElement.setAttribute('data-tl-theme','dark')}})()`

export function ThemeScript() {
  return <script dangerouslySetInnerHTML={{ __html: SCRIPT }} suppressHydrationWarning />
}
