export function formatJSON(input, compact=false) {
  // Validate the grammar, then preserve the original number and string tokens.
  JSON.parse(input)
  const tokens = input.match(/"(?:\\.|[^"\\])*"|[{}\[\],:]|[^{}\[\],:\s"]+/g)
  if (compact) return tokens.join('')
  const lines = []
  let depth = 0
  let line = ''
  const flush = () => {
    lines.push('  '.repeat(depth) + line)
    line = ''
  }
  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i]
    if (t === '{' || t === '[') {
      line += t
      if (tokens[i+1] === (t === '{' ? '}' : ']')) {
        line += tokens[++i]
        continue
      }
      flush()
      if (++depth > 100) throw RangeError('Too deep')
    } else if (t === '}' || t === ']') {
      flush()
      depth--
      line = t
    } else if (t === ',') {
      line += t
      flush()
    } else line += t === ':' ? ': ' : t
  }
  flush()
  return lines.join('\n')
}

export function slugify(value) {
  return value.normalize('NFC').toLowerCase().replace(/[^\p{L}\p{N}\p{M}]+/gu,'-').replace(/^-|-$/g,'')
}

if (typeof document !== 'undefined') {
  const get = id => document.getElementById(id)
  const input = get('json-input')
  const error = get('json-message')
  const slugInput = get('title-input')
  const slug = get('slug-result')
  const update = () => {
    slug.value = slugify(slugInput.value)
    get('copy-slug').disabled = !slug.value
    get('slug-message').textContent = slug.value ? '' : '請輸入文字或數字。'
  }
  function convert(compact) {
    try {
      const next = formatJSON(input.value,compact)
      if (next.length > 1000000) throw RangeError()
      input.value = next
      error.textContent = compact ? '已壓成一行。' : '已用兩個空格縮排。'
    } catch (e) {
      error.textContent = e instanceof RangeError ? '資料太深或過長，請縮小範圍。' : 'JSON 格式錯誤，請檢查引號、逗號和括號。已保留原文。'
    }
  }
  async function copy(field, message) {
    if (!field.value) { message.textContent = '沒有可複製的內容。'; return }
    try {
      await navigator.clipboard.writeText(field.value)
      message.textContent = '已複製。'
    } catch {
      field.focus()
      field.select()
      message.textContent = '已選取文字，請用系統複製快捷鍵。'
    }
  }
  get('pretty').onclick = () => convert(false)
  get('compact').onclick = () => convert(true)
  get('copy-json').onclick = () => copy(input,error)
  get('copy-slug').onclick = () => copy(slug,get('slug-message'))
  input.oninput = () => { error.textContent = '' }
  slugInput.oninput = update
  update()
}
