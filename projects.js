const owner = 'ZongyanDev'
export function selectProjects(repos) {
  return repos.filter(r => r.owner?.login === owner && r.private === false &&
    !r.fork && !r.archived && r.name !== owner && /^[a-zA-Z0-9._-]+$/.test(r.name)
    && !['.','..'].includes(r.name)).map(r => ({
      name: r.name, description: r.description || '', language: r.language || '',
      url: 'https://github.com/' + owner + '/' + r.name
    })).sort((a,b) => a.name.localeCompare(b.name, 'en'))
}

export async function publicProjects(fetchPage = fetch) {
  const rows = []
  for (let page=1; ;page++) {
    const res = await fetchPage('https://api.github.com/users/' + owner + '/repos?type=owner&per_page=100&page=' + page,
      {credentials:'omit', referrerPolicy:'no-referrer', signal:AbortSignal.timeout(6500)})
    if (!res.ok) throw Error('GitHub returned ' + res.status)
    const batch = await res.json()
    if (!Array.isArray(batch)) throw Error('Invalid project list')
    rows.push(...batch)
    if (batch.length < 100) return selectProjects(rows)
  }
}

export function renderProjects(projects) {
  const text = value => String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
  return projects.map(({name, description, language, url}) => {
    const link = name === 'TDD' ? '<a href="/#work">試算預算 →</a>' :
      name === 'ZongyanDev.github.io' ? '<a href="/">瀏覽網站 →</a>' : ''
    return `<li><div><div class="eyebrow">${text(language || 'Repository')}</div>
      <h2><a href="${text(url)}">${text(name)} ↗</a></h2>
      ${description ? '<p>'+text(description)+'</p>' : ''}</div>${link}</li>`
  }).join('') || '<li>目前沒有符合條件的公開作品。</li>'
}
if (typeof document !== 'undefined' && document.querySelector('#repos')) {
  const note = document.querySelector('#sync')
  publicProjects().then(items => {
    const list = document.querySelector('#repos')
    const next = renderProjects(items)
    const fragment = document.createElement('template')
    fragment.innerHTML = next
    list.replaceChildren(fragment.content)
    note.textContent = '已從 GitHub 更新 · ' + items.length + ' 個作品'
  }).catch(() => {
    note.textContent = '暫時無法連線到 GitHub，以下顯示建置時的清單。'
  })
}
