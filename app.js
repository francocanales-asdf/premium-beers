/* Premium Beers · tienda «compra por WhatsApp». Adaptado del app.js de la web nueva de Mason (carrito, buscador, listado, ficha).
   No hay pagos: el pedido se arma aquí y se envía como mensaje de WhatsApp. */
(function () {
  const D = window.PB, P = {}; D.productos.forEach(p => P[p.id] = p);
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const money = x => 'S/ ' + (x % 1 ? x.toFixed(2) : x.toFixed(0));
  const norm = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const slug = s => norm(s).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const store = {
    get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d } catch (e) { return d } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)) } catch (e) { } }
  };
  const lock = on => document.body.classList.toggle('lock', on);
  function toast(t) { const el = $('.toast'); el.textContent = t; el.classList.add('on'); clearTimeout(el._t); el._t = setTimeout(() => el.classList.remove('on'), 2400) }
  const waUrl = t => `https://wa.me/${D.wa}?text=${encodeURIComponent(t)}`;

  /* ---------- mayoría de edad ---------- */
  const edad = $('.pop.edad');
  if (!store.get('pb_edad', 0)) { edad.classList.add('on'); lock(true) }
  edad.addEventListener('click', e => { const b = e.target.closest('[data-edad]'); if (!b) return; e.preventDefault();
    if (b.dataset.edad === '1') { store.set('pb_edad', 1); edad.classList.remove('on'); lock(false) } else $('.nomenor', edad).hidden = false });

  /* ---------- pedido (carrito) ---------- */
  let cart = store.get('pb_pedido', []).filter(i => P[i.id] && P[i.id].op[i.o]);
  const price = i => P[i.id].op[i.o][1];
  const total = () => cart.reduce((a, i) => a + price(i) * i.q, 0);
  function save() { store.set('pb_pedido', cart); render() }
  function add(id, q = 1, o = 0, open = true) {
    if (!P[id]) return;
    const it = cart.find(i => i.id === id && i.o === o);
    it ? it.q += q : cart.push({ id, o, q }); save(); if (open) openCart(); else toast('Agregado a tu pedido');
  }
  function render() {
    const n = cart.reduce((a, i) => a + i.q, 0);
    $$('.cnt').forEach(c => c.textContent = n || '');
    const b = $('.cart .cb');
    $('.cart .ch h3').textContent = `Tu pedido (${n})`;
    $('.cart .tot b').textContent = money(total());
    $('.cart .cf .btn').toggleAttribute('disabled', !n);
    if (!n) { b.innerHTML = `<div class="empty"><p class="h3">Tu pedido está vacío</p><p class="mu sm" style="margin:10px 0 22px">Empieza por las promos del mes.</p><a class="btn" href="tienda.html#promos">Ver promos</a></div>`; return }
    b.innerHTML = cart.map((i, k) => { const p = P[i.id]; return `<div class="ci"><a class="im" href="${p.url}"><img src="${p.img}" alt=""></a>
      <div><a class="n" href="${p.url}">${p.n}</a><div class="s">${p.op[i.o][0]}</div>
      <div><span class="qty"><button data-q="${k}" data-d="-1" aria-label="Quitar uno">−</button><span>${i.q}</span><button data-q="${k}" data-d="1" aria-label="Agregar uno">+</button></span><button class="rm" data-rm="${k}">Quitar</button></div></div>
      <div class="pr">${money(price(i) * i.q)}</div></div>` }).join('');
  }
  function openCart() { $('.cart').classList.add('on'); $('.ov').classList.add('on'); lock(true) }
  function closeAll() { $$('.cart,.srch,.mob,.ov').forEach(e => e.classList.remove('on')); lock(false) }
  document.addEventListener('click', e => {
    const t = e.target.closest('[data-add],[data-q],[data-rm],[data-open],[data-close]'); if (!t) return;
    if (t.dataset.add) { e.preventDefault(); add(t.dataset.add, 1, 0, !t.hasAttribute('data-noopen')) }
    else if (t.dataset.q) { const i = cart[+t.dataset.q]; i.q += +t.dataset.d; if (i.q < 1) cart.splice(+t.dataset.q, 1); save() }
    else if (t.dataset.rm) { cart.splice(+t.dataset.rm, 1); save() }
    else if (t.dataset.open) { e.preventDefault(); const w = t.dataset.open; closeAll();
      if (w === 'cart') openCart();
      if (w === 'srch') { $('.srch').classList.add('on'); $('.ov').classList.add('on'); lock(true); setTimeout(() => $('.srch input').focus(), 250); srch('') }
      if (w === 'mob') { $('.mob').classList.add('on'); lock(true) } }
    else if (t.dataset.close !== undefined) { e.preventDefault(); closeAll() }
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeAll() });
  $('.ov').addEventListener('click', closeAll);
  $$('.mob a').forEach(a => a.addEventListener('click', () => closeAll()));

  /* ---------- cintillo ---------- */
  const cin = $$('.cin div'); let ci = 0;
  if (cin.length > 1) setInterval(() => { cin[ci].classList.remove('on'); ci = (ci + 1) % cin.length; cin[ci].classList.add('on') }, 4200);

  /* ---------- buscador ---------- */
  function buscar(q) {
    q = norm(q.trim()); if (!q) return [];
    const ws = q.split(/\s+/);
    return D.productos.map((p, idx) => { const h = norm(p.n + ' ' + p.op.map(o => o[0]).join(' ') + ' ' + p.k); let s = 0;
      for (const w of ws) { if (!h.includes(w)) return null; s += norm(p.n).startsWith(w) ? 3 : norm(p.n).includes(w) ? 2 : 1 }
      return [s - idx / 1e3, p] }).filter(Boolean).sort((a, b) => b[0] - a[0]).map(x => x[1]);
  }
  const desde = p => Math.min(...p.op.map(o => o[1]));
  const scard = p => `<a class="sres" href="${p.url}"><img src="${p.img}" alt=""><div><div class="n">${p.n}</div><div class="p">${money(desde(p))} <span class="mu">· ${p.pais}</span></div></div></a>`;
  function srch(q) {
    const r = buscar(q), t = $('.srch .terms'), res = $('.srch .res'), all = $('.srch .all'), h = $('.srch .rh');
    if (!q.trim()) {
      t.innerHTML = D.populares.map(x => `<a href="buscar.html?q=${encodeURIComponent(x)}">${x}</a>`).join('');
      $('.srch .th5').textContent = 'Búsquedas populares'; h.textContent = 'Promos del mes';
      res.innerHTML = D.productos.filter(p => p.cat === 'promos').slice(0, 8).map(scard).join(''); all.style.display = 'none'; return;
    }
    const nq = norm(q.trim()), sug = new Set();
    D.populares.concat(D.productos.map(p => p.n)).forEach(x => { if (norm(x).includes(nq) && sug.size < 6) sug.add(x) });
    $('.srch .th5').textContent = 'Sugerencias';
    t.innerHTML = [...sug].map(x => { const i = norm(x).indexOf(nq); return `<a href="buscar.html?q=${encodeURIComponent(x)}">${x.slice(0, i)}<b>${x.slice(i, i + nq.length)}</b>${x.slice(i + nq.length)}</a>` }).join('') || '<span class="mu sm">Sin sugerencias</span>';
    h.textContent = r.length ? `Productos (${r.length})` : 'Productos';
    res.innerHTML = r.slice(0, 8).map(scard).join('') || `<p class="mu">No encontramos «${q}». Prueba con «Hofbräu», «IPA» o «copa».</p>`;
    all.style.display = r.length ? '' : 'none'; all.href = 'buscar.html?q=' + encodeURIComponent(q); all.textContent = `Ver todos los resultados para «${q}»`;
  }
  const si = $('.srch input');
  si.addEventListener('input', () => srch(si.value));
  si.addEventListener('keydown', e => { if (e.key === 'Enter' && si.value.trim()) location.href = 'buscar.html?q=' + encodeURIComponent(si.value.trim()) });

  /* ---------- rieles ---------- */
  $$('[data-rail]').forEach(w => { const r = $('.rail', w.closest('.wrap'));
    $$('button', w).forEach(b => b.addEventListener('click', () => r.scrollBy({ left: (b.dataset.d === '1' ? 1 : -1) * r.clientWidth * .8, behavior: 'smooth' }))) });

  /* ---------- listado ---------- */
  const lst = $('#listado');
  if (lst) {
    const cards = $$('.pc', lst), sel = $('#orden'), ps = $('#pais'), tit = $('#ltit'), sub = $('#lsub'), cr = $('#lcrumb');
    function apply() {
      let h = decodeURIComponent(location.hash.slice(1)) || 'todos';
      if (h.startsWith('pais-')) { ps.value = h.slice(5); h = 'todos' }
      const c = D.cats.find(x => x[0] === h), pv = ps.value;
      let vis = 0;
      cards.forEach(el => { const ok = (h === 'todos' || el.dataset.cat === h) && (!pv || slug(el.dataset.pais) === pv);
        el.style.display = ok ? '' : 'none'; if (ok) vis++ });
      $$('.tools .chip').forEach(x => x.classList.toggle('on', x.getAttribute('href') === '#' + h));
      const tt = c ? [c[1], c[2]] : ['Todo el catálogo', 'Cervezas, packs, gift packs y copas del catálogo de septiembre 2026.'];
      const pn = pv && window.PAISES ? ` · ${PAISES[pv]}` : '';
      tit.textContent = tt[0] + pn; sub.textContent = `${tt[1]} ${vis} productos.`; cr.textContent = tt[0];
      $('#vacio').hidden = vis > 0; sort();
    }
    function sort() { const k = sel.value; cards.slice().sort((a, b) => k === 'asc' ? a.dataset.p - b.dataset.p : k === 'desc' ? b.dataset.p - a.dataset.p : a.dataset.o - b.dataset.o).forEach(c => lst.appendChild(c)) }
    sel.addEventListener('change', sort); ps.addEventListener('change', apply); addEventListener('hashchange', apply); apply();
  }

  /* ---------- resultados de búsqueda ---------- */
  const br = $('#bres');
  if (br) { const q = new URLSearchParams(location.search).get('q') || ''; const r = buscar(q); $('#bq').value = q;
    $('#btit').textContent = q ? `Resultados para «${q}»` : 'Buscar';
    $('#bsub').textContent = q ? `${r.length} productos` : 'Escribe qué buscas';
    br.innerHTML = r.map(p => $('#tpl-' + p.id).innerHTML).join('') || (q ? `<p class="mu">No encontramos «${q}». Revisa la ortografía o prueba con la marca.</p>` : '') }

  /* ---------- ficha de producto ---------- */
  const buy = $('.buy');
  if (buy) {
    const id = buy.dataset.id, p = P[id]; let q = 1;
    $$('.gal .th button').forEach(b => b.addEventListener('click', () => { $('.gal .main img').src = b.dataset.src; $$('.gal .th button').forEach(x => x.classList.toggle('on', x === b)) }));
    $$('.opt', buy).forEach(o => o.addEventListener('click', () => { $$('.opt', buy).forEach(x => x.classList.toggle('on', x === o)); $('input', o).checked = true; upd() }));
    const qv = $('.addrow .qty span', buy);
    $$('.addrow .qty button', buy).forEach(b => b.addEventListener('click', () => { q = Math.max(1, q + +b.dataset.d); qv.textContent = q; upd() }));
    const op = () => +$('input[name=op]:checked', buy).value;
    function upd() { const o = op(); $('#addbtn').textContent = `Agregar al pedido · ${money(p.op[o][1] * q)}`;
      $('#wanow').href = waUrl(`Hola Premium Beers, quiero pedir:\n• ${q} × ${p.n} (${p.op[o][0]}) — ${money(p.op[o][1] * q)}\n\n¿Me confirman stock y costo de delivery?`) }
    $('#addbtn').addEventListener('click', () => add(id, q, op()));
    const sk = $('.stick'); if (sk) new IntersectionObserver(([e]) => sk.classList.toggle('on', !e.isIntersecting && e.boundingClientRect.top < 0)).observe($('#addbtn'));
    upd();
  }

  /* ---------- enviar pedido ---------- */
  const co = $('#cosum');
  if (co) {
    const draw = () => { co.innerHTML = cart.length ? cart.map(i => { const p = P[i.id]; return `<div class="ci" style="grid-template-columns:64px 1fr auto;padding:12px 0"><div class="im" style="height:54px"><img src="${p.img}" alt=""></div><div><div class="n" style="font-size:14px">${p.n} × ${i.q}</div><div class="s">${p.op[i.o][0]}</div></div><div class="pr" style="font-size:14px">${money(price(i) * i.q)}</div></div>` }).join('') +
      `<div style="display:flex;justify-content:space-between;margin-top:14px;font-size:19px;font-weight:600"><span>Total referencial</span><span>${money(total())}</span></div><p class="xs mu" style="margin-top:6px">+ delivery, que te confirmamos por WhatsApp.</p>`
      : '<p class="mu">Tu pedido está vacío. <a class="lnk" href="tienda.html">Ver productos</a></p>' };
    draw();
    const f = $('#cofrm'), saved = store.get('pb_datos', {});
    $$('input,textarea', f).forEach(x => { if (saved[x.name]) x.value = saved[x.name] });
    f.addEventListener('submit', e => { e.preventDefault();
      if (!cart.length) { toast('Agrega al menos un producto a tu pedido'); return }
      const v = Object.fromEntries(new FormData(f)); store.set('pb_datos', v);
      const lines = cart.map(i => { const p = P[i.id]; return `• ${i.q} × ${p.n} (${p.op[i.o][0]}) — ${money(price(i) * i.q)}` });
      const txt = `Hola Premium Beers, quiero hacer este pedido:\n\n${lines.join('\n')}\n\nTotal referencial: ${money(total())} + delivery\n\nNombre: ${v.nombre}\nDistrito: ${v.distrito}\nDirección: ${v.direccion}` +
        (v.cuando ? `\nCuándo: ${v.cuando}` : '') + (v.nota ? `\nComentarios: ${v.nota}` : '');
      const u = waUrl(txt), w = window.open(u, '_blank'); if (!w) location.href = u;
    });
  }

  /* ---------- aparición suave ---------- */
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target) } }), { rootMargin: '0px 0px -8% 0px' });
  $$('.fade').forEach(e => io.observe(e));
  render();
})();
