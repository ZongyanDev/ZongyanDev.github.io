const clamp = (value, max) => Math.max(8, Math.min(max, value))

export function destination(pointer, width, height, size, follow) {
  const offset = pointer.x < width / 2 ? 25 : -size - 25
  return {
    x: clamp(pointer.x + offset, width - size - 8),
    y: follow ? clamp(pointer.y - size / 2, height - size - 12) : height - size - 12
  }
}

export function step(position, target, distance) {
  const dx = target.x - position.x
  const dy = target.y - position.y
  const fraction = Math.min(1, distance / (Math.hypot(dx, dy) || 1))
  return { x: position.x + dx * fraction, y: position.y + dy * fraction }
}

if (typeof document !== 'undefined') mount()

function mount() {
  const toggle = document.querySelector('#pet-toggle')
  const pet = document.createElement('button')
  pet.id = 'chick'
  pet.type = 'button'
  pet.title = '摸摸小雞，開啟設定'
  pet.setAttribute('aria-label', pet.title)
  pet.innerHTML = `
    <svg viewBox="0 0 84 90" aria-hidden="true" fill="#fff9eb" stroke="#37212a" stroke-linecap="round" stroke-linejoin="round" stroke-width="3">
      <ellipse cx="42" cy="84" rx="26" ry="4" fill="#26132d" opacity=".2" stroke="none"/>
      <g class="bird">
        <g fill="#ffae36"><path class="foot" d="M32 67v13q1 4 12 0l-8-5v-8z"/><path class="foot" d="M48 67v13q1 4 12 0l-8-5v-8z"/></g>
        <path d="M21 48C-2 33 1 58 19 63"/>
        <path d="M30 24C12 10 28 4 34 14C32 -2 50 0 47 15C59 3 67 19 51 25Z" fill="#ff514f"/>
        <path d="M12 53C13 28 26 18 43 18C61 18 72 32 73 53C76 81 9 82 12 53Z"/>
        <path d="M14 56Q40 78 71 54C69 78 18 80 14 56" fill="#f4dfbd" stroke="none"/>
        <g fill="#ffac9d" stroke="none"><ellipse cx="27" cy="52" rx="6" ry="3"/><ellipse cx="65" cy="52" rx="5" ry="3"/></g>
        <g class="eyes" fill="white">
          <circle cx="34" cy="40" r="11"/><circle cx="58" cy="40" r="11"/>
          <g fill="#321f28" stroke="none"><circle cx="36" cy="40" r="6"/><circle cx="59" cy="40" r="6"/></g>
          <g stroke="none"><circle cx="38" cy="38" r="2"/><circle cx="61" cy="38" r="2"/></g>
        </g>
        <path class="lids" d="M27 43q7 7 14 0 M51 43q7 7 14 0" fill="none"/>
        <path d="M40 53Q46 43 53 53Q47 67 40 53Z" fill="#ff9d27" stroke-width="2.4"/>
        <path d="M41 53q5 2 11 0" fill="none" stroke-width="2"/>
        <path class="wing" d="M27 53C22 47 2 45 8 56Q13 65 25 61"/>
      </g>
    </svg><span aria-hidden="true" class="love">♥</span><span aria-hidden="true" class="zzz">z Z</span>`
  const panel = document.createElement('div')
  panel.id = 'chick-panel'
  panel.hidden = true
  panel.setAttribute('role','group')
  panel.setAttribute('aria-label','小雞設定')
  panel.innerHTML = `<button data-mode="run">散步</button><button data-mode="follow">跟著我</button>
    <button data-mode="sleep">睡覺</button><button data-mode="hide">隱藏</button>
    <button data-mode="close" aria-label="關閉小雞設定">×</button>`
  document.body.append(pet, panel)
  const reduce = matchMedia('(prefers-reduced-motion: reduce)')
  let mode = 'run'
  try {
    const saved = localStorage.getItem('chick-mode')
    if (['run','follow','sleep','hide'].includes(saved)) mode = saved
  } catch {}
  let size, width, height, position, target, previous, frame
  let pointer, lastCheck = 0, lastMove = -Infinity, activeAt = performance.now()
  let right = false, hovering = false, focusLock = false
  const editing = () => document.activeElement.matches('input,textarea,select,[contenteditable=true]')
  const frozen = () => reduce.matches || mode === 'sleep' || mode === 'hide'
  const floor = () => height - size - 12
  function resize() {
    width = document.documentElement.clientWidth
    height = window.innerHeight
    size = pet.offsetWidth || 64
    position = {x:clamp(position?.x ?? width-size-26, width-size-8), y:floor()}
    target = {x:right ? width-size-14 : 14, y:floor()}
    render()
    if (!panel.hidden) placePanel()
  }
  function render() {
    pet.style.transform = 'translate3d('+Math.round(position.x)+'px,'+Math.round(position.y)+'px,0)'
    pet.classList.toggle('left', !right)
  }
  function placePanel() {
    const top = position.y > panel.offsetHeight+36 ? position.y-panel.offsetHeight-24 : position.y+size+4
    panel.style.left = clamp(position.x + size/2 - panel.offsetWidth/2, width-panel.offsetWidth-8)+'px'
    panel.style.top = clamp(top, height-panel.offsetHeight-8)+'px'
  }
  function sync() {
    pet.hidden = mode === 'hide' || editing()
    toggle.hidden = false
    toggle.textContent = mode === 'hide' ? '叫回小雞' : '小雞設定'
    for (const btn of [pet,toggle]) {
      btn.setAttribute('aria-controls', panel.id)
      btn.setAttribute('aria-expanded', String(!panel.hidden))
    }
    for (const btn of panel.querySelectorAll('[data-mode]')) {
      const key = btn.dataset.mode
      if (key !== 'close') btn.setAttribute('aria-pressed', String(key === mode))
      btn.disabled = reduce.matches && ['run','follow'].includes(key)
    }
    pet.classList.toggle('sleeping',mode === 'sleep')
    pet.classList.remove('moving')
    cancelAnimationFrame(frame)
    if (panel.hidden && !pet.hidden && !frozen() && !document.hidden) {
      previous = performance.now()
      frame = requestAnimationFrame(tick)
    }
  }
  // Let links and forms underneath the chick keep their entire hit area.
  function avoidControls() {
    const {x,y} = position
    const controls = 'a,button,input,textarea,select,label,[contenteditable=true]'
    const covered = [[.5,.5],[.15,.2],[.85,.2],[.15,.85],[.85,.85]].some(([a,b]) =>
      document.elementsFromPoint(x+size*a,y+size*b)
        .some(el => el.closest(controls) && !pet.contains(el)))
    pet.classList.toggle('passing', covered && panel.hidden && !focusLock && !hovering)
  }
  function tick(now) {
    const dt = Math.min(0.05, (now-previous)/1000)
    previous = now
    const tired = now-activeAt > 22000
    const parked = hovering || focusLock
    const tracking = pointer && (mode === 'follow' || now-lastMove < 1400)
    if (tracking && !tired) target = destination(pointer, width, height, size, mode === 'follow')
    else if (tired) target = {x:position.x, y:floor()}
    else if (Math.abs(position.x-target.x)<2) {
      right = position.x < width/2
      target = {x:right ? width-size-14 : 14, y:floor()}
    }
    const dx = target.x-position.x
    const moving = !parked && Math.hypot(dx,target.y-position.y)>1
    if (moving) {
      if (Math.abs(dx)>2) right = dx>0
      position = step(position,target,dt * (tracking ? 360 : width<600 ? 70 : 112))
      render()
    }
    pet.classList.toggle('moving', moving)
    pet.classList.toggle('sleeping', tired && !moving)
    if (now-lastCheck > 90) { avoidControls(); lastCheck = now }
    if (tired && !moving) return
    frame = requestAnimationFrame(tick)
  }
  function wake() {
    const asleep = performance.now()-activeAt > 22000
    activeAt = performance.now()
    if (asleep && !frozen()) sync()
  }
  function close() {
    panel.hidden = true
    wake()
    sync()
    avoidControls()
  }
  function choose(key) {
    if (key !== 'close') {
      mode = key
      try { localStorage.setItem('chick-mode',mode) } catch {}
      pointer = null
      hovering = false
      focusLock = false
      resize()
    }
    close()
  }
  function open() {
    if (!panel.hidden) return close()
    if (mode === 'hide') choose(reduce.matches ? 'sleep' : 'run')
    panel.hidden = false
    pet.classList.remove('passing','sleeping')
    sync()
    placePanel()
    if (!reduce.matches) {
      pet.querySelector('.bird').animate([{translate:'0 0'},{translate:'0 -12px'},{translate:'0 0'}], 330)
      pet.querySelector('.love').animate([{opacity:1,translate:'0 0'},{opacity:0,translate:'0 -22px'}], 750)
    }
    panel.querySelector('button:not(:disabled)').focus({preventScroll:true})
  }
  for (const btn of [pet,toggle]) btn.addEventListener('click',open)
  panel.addEventListener('click',e=>{
    const key=e.target.dataset.mode
    if (key) choose(key)
  })
  pet.addEventListener('pointermove',e=>{ hovering=e.pointerType==='mouse' })
  pet.addEventListener('pointerleave',()=>{ hovering=false })
  document.addEventListener('pointermove',e=>{
    if (frozen() || e.pointerType !== 'mouse') return
    wake()
    pointer={x:e.clientX,y:e.clientY}
    lastMove=activeAt
  },{passive:true})
  document.addEventListener('pointerdown',e=>{
    if (!panel.hidden && !panel.contains(e.target) && !pet.contains(e.target) && e.target!==toggle) close()
    if (e.pointerType==='touch' && !frozen()) {
      wake()
      pointer={x:e.clientX,y:e.clientY}
      lastMove=activeAt
    }
  },{passive:true})
  document.addEventListener('keydown',e=>{
    if (e.key==='Escape' && !panel.hidden) {
      close()
      pet.focus({preventScroll:true})
    }
  })
  document.addEventListener('focusin',e=>{
    focusLock = e.target===pet && pet.matches(':focus-visible')
    if (!panel.hidden && !panel.contains(e.target) && e.target!==pet && e.target!==toggle) close()
    if (editing()) sync()
  })
  document.addEventListener('focusout',()=>queueMicrotask(()=>{
    if (pet.hidden && mode!=='hide' && !editing()) sync()
    if (document.activeElement!==pet) focusLock=false
  }))
  window.addEventListener('resize',resize)
  window.addEventListener('scroll',()=>{
    hovering=false
    if(panel.hidden) avoidControls()
  },{passive:true})
  document.addEventListener('visibilitychange',sync)
  reduce.addEventListener('change',()=>{resize();sync()})
  resize()
  sync()
  avoidControls()
}
