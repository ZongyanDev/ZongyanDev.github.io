import MarkdownIt from 'markdown-it'

const md = new MarkdownIt({ html: false, linkify: false })
export const esc = md.utils.escapeHtml
export function readPost(name, raw) {
  const match = /^(\d{4}-\d\d-\d\d)-([a-z0-9]+(?:-[a-z0-9]+)*)\.md$/.exec(name)
  if (!match) throw Error('Expected YYYY-MM-DD-slug.md: ' + name)
  const [, date, slug] = match
  if (Number.isNaN(Date.parse(date)) || new Date(date).toISOString().slice(0,10) !== date)
    throw Error('Invalid date: ' + name)
  const source = raw.replace(/^\uFEFF/, '').replace(/\r\n/g,'\n').trim()
  const [, title, body] = source.match(/^# ([^\n]+)\n\s*\n([\s\S]+)$/) || []
  if (!title?.trim() || !body?.trim()) throw Error('Missing title or introduction: ' + name)
  const tokens = md.parse(body, {})
  if (tokens[0]?.type !== 'paragraph_open') throw Error('Start with a short paragraph: ' + name)
  const summary = tokens[1].children.filter(t => ['text','code_inline','softbreak'].includes(t.type))
    .map(t=> t.type === 'softbreak' ? ' ' : t.content).join('').trim()
  if (!summary) throw Error('Missing summary: ' + name)
  const html = md.renderer.render(tokens, md.options, {})
  return { title: title.trim(), summary, date, slug, url: '/blog/'+slug+'/', html }
}

export function postList(posts) {
  const locations = new Set()
  for (const p of posts) {
    if (locations.has(p.url)) throw Error('Duplicate slug: ' + p.slug)
    locations.add(p.url)
  }
  return [...posts].sort((a,b) => b.date.localeCompare(a.date) || a.slug.localeCompare(b.slug))
}
