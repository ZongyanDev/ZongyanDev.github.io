const root = document.documentElement
const toggle = document.querySelector('#theme')
const system = matchMedia('(prefers-color-scheme: dark)')
function applyTheme(dark) {
  root.dataset.theme = dark ? 'dark' : 'light'
  toggle.setAttribute('aria-pressed', String(dark))
  toggle.title = dark ? '切換淺色模式' : '切換深色模式'
}
let manual = Boolean(root.dataset.theme)
applyTheme(manual ? root.dataset.theme === 'dark' : system.matches)
toggle.hidden = false
toggle.addEventListener('click', () => {
  manual = true
  applyTheme(root.dataset.theme !== 'dark')
  try { localStorage.setItem('theme', root.dataset.theme) } catch {}
})
system.addEventListener('change', e => { if (!manual) applyTheme(e.matches) })

const form = document.querySelector('#work form')
if (form) initBudget(form)
function initBudget(form) {
  const from = document.querySelector('#from')
  const to = document.querySelector('#to')
  const amount = form.querySelector('strong')
  const note = form.querySelector('small')
  function calculate() {
    if (!from.validity.valid || !to.validity.valid) {
      amount.textContent = '—'
      note.textContent = '請選擇範圍內的兩個日期'
      return
    }
    const diff = (to.valueAsNumber - from.valueAsNumber) / 86400000
    const days = Math.max(diff + 1, 0)
    amount.textContent = (days * 100).toLocaleString('zh-TW') + ' 元'
    note.textContent = days ? days + ' 天 × 每天 100 元' : '起日晚於迄日，回傳零'
  }
  form.addEventListener('input', calculate)
  form.addEventListener('submit', event => event.preventDefault())
  form.querySelector('.samples').hidden = false
  for (const button of form.querySelectorAll('[data-range]')) {
    button.addEventListener('click', () => {
      const [a, b] = button.dataset.range.split(',')
      from.value = '2021-' + a
      to.value = '2021-' + b
      calculate()
    })
  }
  calculate()
}
