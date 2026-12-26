/* Vishal Hotel: page motion and small interactions. */
(() => {
  const $ = (s, r = document) => r.querySelector(s)
  const $$ = (s, r = document) => [...r.querySelectorAll(s)]
  const root = document.documentElement
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches

  /* Headings come in word by word */
  const split = (node, count) => {
    [...node.childNodes].forEach((c) => {
      if (c.nodeType !== 3) return split(c, count)
      const frag = document.createDocumentFragment()
      c.textContent.split(/(\s+)/).forEach((t) => {
        if (!t) return
        if (/^\s+$/.test(t)) return frag.append(' ')
        const outer = document.createElement('span'); outer.className = 'w'
        const inner = document.createElement('span'); inner.textContent = t; inner.style.setProperty('--i', count.n++)
        outer.append(inner); frag.append(outer)
      })
      c.replaceWith(frag)
    })
  }
  $$('[data-split]').forEach((el) => split(el, { n: 0 }))
  $$('[data-stagger]').forEach((el) => [...el.children].forEach((c, i) => c.style.setProperty('--i', i)))

  /* Anything not already animated fades up on its own */
  $$('.lab, .sec .p, .sec .btns, .fig, .feature, .duo, .stay__rail, .stay__ctl, .arc, .know, .know__pic, .touch, .band__in > *, .ft__top, .seal, .cardy .item, .ticks').forEach((el) => {
    if (el.closest('.hero') || el.matches('[data-reveal], [data-stagger], [data-split], [data-wipe]') || el.parentElement.closest('[data-reveal], [data-stagger]')) return
    el.setAttribute('data-reveal', '')
  })
  /* Things appear as they scroll into view, once the loader has lifted */
  const watch = () => {
    const items = $$('[data-split], [data-reveal], [data-stagger], [data-wipe]')
    if (!('IntersectionObserver' in window)) return items.forEach((el) => el.classList.add('in'))
    const io = new IntersectionObserver((entries) => entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target) } }), { threshold: 0.08, rootMargin: '0px 0px -8% 0px' })
    items.forEach((el) => io.observe(el))
  }
  let started = false
  const start = () => { if (started) return; started = true; root.classList.add('ready'); watch() }
  /* The opening plays once per visit, for about 2.5 seconds; after that pages open straight away */
  if (root.classList.contains('seen')) requestAnimationFrame(() => requestAnimationFrame(start))
  else addEventListener('load', () => setTimeout(start, Math.max(0, (calm ? 0 : 2500) - performance.now())))
  setTimeout(start, 4000)
  /* Coming from the other page to a section: go straight to it */
  const goal = location.hash.length > 1 && document.getElementById(location.hash.slice(1))
  if (goal && performance.getEntriesByType('navigation')[0]?.type === 'navigate') {
    const land = () => goal.scrollIntoView({ behavior: 'instant' })
    let moved = false
    ;['wheel', 'touchstart', 'keydown', 'pointerdown'].forEach((e) => addEventListener(e, () => { moved = true }, { once: true, passive: true }))
    land(); addEventListener('load', () => { if (!moved) land() })
  }

  /* Menu */
  const burger = $('.burger')
  const setMenu = (open) => { root.classList.toggle('menu-open', open); burger.setAttribute('aria-expanded', open) }
  burger.addEventListener('click', () => setMenu(!root.classList.contains('menu-open')))
  $$('.menu a').forEach((a) => a.addEventListener('click', () => setMenu(false)))
  addEventListener('keydown', (e) => e.key === 'Escape' && setMenu(false))

  /* Hero photos change on their own; the words drift up as you scroll away */
  const slides = $$('.hero__slides img'); const dots = $$('.hero__dots i')
  if (slides.length > 1 && !calm) {
    let at = 0
    setInterval(() => { if (scrollY > innerHeight || document.hidden) return; slides[at].classList.remove('is-on'); dots[at]?.classList.remove('is-on'); at = (at + 1) % slides.length; slides[at].classList.add('is-on'); dots[at]?.classList.add('is-on') }, 4500)
  }
  /* Top bar: clear over the photo, white after it, tucked away while reading down */
  const bar = $('.bar'); let lastY = 0
  const onBar = () => { const y = scrollY; bar.classList.toggle('is-solid', y > innerHeight * 0.6); lastY = y }
  addEventListener('scroll', onBar, { passive: true }); onBar()
  const lead = $('.hero__in'); let ticking = false
  if (lead && !calm) addEventListener('scroll', () => {
    if (ticking) return; ticking = true
    requestAnimationFrame(() => { const y = scrollY; const vh = innerHeight; const hero = lead.parentElement; hero.style.visibility = y > vh * 1.05 ? 'hidden' : 'visible'; if (y < vh) { lead.style.opacity = Math.max(0, 1 - y / (vh * 0.5)).toFixed(3); hero.style.setProperty('--dim', Math.min(0.6, y / vh * 0.6).toFixed(3)) } ticking = false })
  }, { passive: true })

  /* Rooms carousel: arrows, counter, and a slow turn of its own */
  const rail = $('[data-stay]')
  if (rail) {
    const cards = [...rail.children]; const at = $('[data-at]'); const bar = $('.stay__bar i'); let idx = 0; let touched = 0; let seen = false
    const go = (i) => { if (rail.scrollWidth <= rail.clientWidth + 4) return; idx = (i + cards.length) % cards.length; rail.scrollTo({ left: cards[idx].offsetLeft - cards[0].offsetLeft, behavior: calm ? 'auto' : 'smooth' }) }
    const paint = () => { at.textContent = '0' + (idx + 1); bar.style.setProperty('--p', ((idx + 1) / cards.length) * 100 + '%') }
    rail.addEventListener('scroll', () => { const step = cards[1].offsetLeft - cards[0].offsetLeft; const end = rail.scrollLeft + rail.clientWidth >= rail.scrollWidth - 4; idx = end ? cards.length - 1 : Math.round(rail.scrollLeft / step); paint() }, { passive: true })
    $$('[data-go]').forEach((b) => b.addEventListener('click', () => { touched = Date.now(); go(idx + Number(b.dataset.go)) }))
    ;['pointerdown', 'touchstart', 'wheel'].forEach((ev) => rail.addEventListener(ev, () => { touched = Date.now() }, { passive: true }))
    if ('IntersectionObserver' in window) new IntersectionObserver(([e]) => { seen = e.isIntersecting }, { threshold: 0.5 }).observe(rail)
    if (!calm) setInterval(() => { if (seen && Date.now() - touched > 7000 && !document.hidden) go(idx + 1) }, 4200)
    paint()
  }

  /* Card that turns over */
  const key = $('.key__card')
  if (key) {
    const turn = () => key.setAttribute('data-turned', key.getAttribute('data-turned') !== 'true')
    key.addEventListener('click', (e) => { if (!e.target.closest('a')) turn() })
    key.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); turn() } })
  }

  /* Gallery: a few tiles on the page, the full album in a sheet, photos open large */
  const grid = $('.grid')
  if (grid) {
    const shots = $$('.shot', grid); const album = $('.album'); let kind = 'all'
    const paint = () => shots.forEach((s) => { s.hidden = !(kind === 'all' || s.dataset.kind === kind) })
    $$('.chips button').forEach((b) => b.addEventListener('click', () => { kind = b.dataset.kind; $$('.chips button').forEach((o) => o.setAttribute('aria-pressed', o === b)); paint(); $('.album__body').scrollTop = 0 }))
    $$('[data-album]').forEach((b) => b.addEventListener('click', () => { album.showModal(); $('.album__body').scrollTop = 0 }))
    $('[data-album-x]').addEventListener('click', () => album.close())
    const box = $('.lightbox'); const big = $('img', box); const cap = $('p', box); let list = []; let at = 0
    const draw = () => { const s = list[at]; big.src = s.dataset.full; big.alt = s.dataset.label; cap.textContent = `${s.dataset.label} · ${at + 1} / ${list.length}`; big.style.animation = 'none'; void big.offsetWidth; big.style.animation = '' }
    const go = (d) => { at = (at + d + list.length) % list.length; draw() }
    shots.forEach((s) => s.addEventListener('click', () => { list = shots.filter((o) => !o.hidden); at = list.indexOf(s); draw(); box.showModal() }))
    $$('.mos[data-i]').forEach((t) => t.addEventListener('click', () => { list = shots; at = Number(t.dataset.i); draw(); box.showModal() }))
    $('[data-x]', box).addEventListener('click', () => box.close())
    $('[data-prev]', box).addEventListener('click', () => go(-1))
    $('[data-next]', box).addEventListener('click', () => go(1))
    box.addEventListener('click', (e) => e.target === box && box.close())
    box.addEventListener('keydown', (e) => { if (e.key === 'ArrowLeft') go(-1); if (e.key === 'ArrowRight') go(1) })
    let tx = 0
    box.addEventListener('touchstart', (e) => { tx = e.touches[0].clientX }, { passive: true })
    box.addEventListener('touchend', (e) => { const dx = e.changedTouches[0].clientX - tx; if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1) })
  }
})()

/* Scroll polish: progress line, photographs that drift inside their frames, hero zoom */
;(() => {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const bar = document.querySelector('.progress'); const hero = document.querySelector('.hero__slides')
  const pics = [...document.querySelectorAll('.fig__img img, .item__img img, .tile img, .band > img')]
  let queued = false
  const run = () => {
    queued = false
    const y = scrollY; const vh = innerHeight
    if (bar) bar.style.transform = `scaleX(${(y / Math.max(1, document.documentElement.scrollHeight - vh)).toFixed(4)})`
  }
  addEventListener('scroll', () => { if (!queued) { queued = true; requestAnimationFrame(run) } }, { passive: true })
  addEventListener('resize', run); run()
  const top = document.querySelector('[data-top]')
  if (top) top.addEventListener('click', (e) => { e.preventDefault(); scrollTo({ top: 0, behavior: 'smooth' }) })
})()

/* Moving pieces rest while they are off screen */
;(() => {
  const wheel = document.querySelector('.arc__wheel')
  if (!wheel || !('IntersectionObserver' in window)) return
  new IntersectionObserver(([e]) => { wheel.style.animationPlayState = e.isIntersecting ? 'running' : 'paused' }, { rootMargin: '80px' }).observe(wheel.parentElement)
})()

/* Floating contact button */
;(() => {
  const fab = document.querySelector('.fab'); if (!fab) return
  /* The footer has its own call buttons, so the floating one steps aside there */
  const base = document.querySelector('.ft__base')
  if (base && 'IntersectionObserver' in window) new IntersectionObserver(([e]) => { fab.classList.toggle('is-away', e.isIntersecting); if (e.isIntersecting) set(false) }).observe(base)
  const btn = fab.querySelector('.fab__btn')
  const set = (open) => { fab.classList.toggle('is-open', open); btn.setAttribute('aria-expanded', open) }
  btn.addEventListener('click', () => set(!fab.classList.contains('is-open')))
  document.addEventListener('click', (e) => { if (!fab.contains(e.target)) set(false) })
  addEventListener('keydown', (e) => e.key === 'Escape' && set(false))
  fab.querySelectorAll('a').forEach((a) => a.addEventListener('click', () => set(false)))
})()

/* The section on screen is marked in the navigation */
;(() => {
  const links = [...document.querySelectorAll('.bar nav a')]
  const mark = (a) => links.forEach((l) => l.classList.toggle('is-here', l === a))
  if (document.querySelector('.hero--short')) return mark(links.find((l) => l.getAttribute('href') === 'rooms.html'))
  if (!('IntersectionObserver' in window)) return
  const of = (id) => links.find((l) => l.getAttribute('href').endsWith('#' + id) || (id === 'rooms' && l.getAttribute('href') === 'rooms.html'))
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) mark(of(e.target.id)) }), { rootMargin: '-45% 0px -50% 0px' })
  document.querySelectorAll('.hero, .sheet > section').forEach((s) => io.observe(s))
})()
