export function personalWorkspacePath(href: string) {
  const url = new URL(href)
  if (!/^\/events\/[^/]+\/?$/.test(url.pathname)) return '/?club=personal'
  url.searchParams.set('club', 'personal')
  return url.pathname + url.search + url.hash
}
