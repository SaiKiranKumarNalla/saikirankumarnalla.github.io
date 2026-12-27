// The three views of a lesion insertion on the live screen: the cursor puts the lesion at its clinical location, the lesion's own
// sinogram is added to the background, and the finished study is laid out as a map. Everything comes from one saved run
// (content/veritomix-sites.json, pictures in public/media/veritomix/run/site/).
const SRC = '/media/veritomix/run/site/';
const PANES = [['ax', 'Axial', 880, 660], ['sa', 'Sagittal', 660, 660], ['co', 'Coronal', 880, 660]];
const CURSOR = '<svg viewBox="0 0 24 24" width="30" height="30" aria-hidden="true"><path d="M5 2.5v16.2l4.3-4 2.7 6.4 2.9-1.2-2.7-6.3h5.9z" fill="#fff" stroke="#0a1322" stroke-width="1.4" stroke-linejoin="round"/></svg>';
const ease = (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);

export function insertViews({ wait, vars, live, isFast }) {
  // Crosshair of every pane from one point in the body, given in per cent of each picture.
  const cross = (el, p) => PANES.forEach(([k, , w, h]) => {
    const g = el.querySelector(`[data-p="${k}"]`), [x, y] = p[k];
    g.querySelector('.h').setAttribute('transform', `translate(0 ${(y * h) / 100})`);
    g.querySelector('.v').setAttribute('transform', `translate(${(x * w) / 100} 0)`);
  });

  const show = {
    place(el) {
      const s = vars();
      el.innerHTML = `${PANES.map(([k, name, w, h]) => {
        const [x, y, d] = s[k], cx = (x * w) / 100, cy = (y * h) / 100, r = (d * w) / 200;
        return `<figure class="pl-${k}"><svg data-p="${k}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${name} plane through the ${s.organ}"><image href="${SRC}${s.site}-${k}.webp" width="${w}" height="${h}"/>
          <line class="h" x2="${w}"/><line class="v" y2="${h}"/><g class="pl-les"><circle class="rip" cx="${cx}" cy="${cy}" r="${r * 2.6}"/><circle class="hot" cx="${cx}" cy="${cy}" r="${r}"/></g></svg><figcaption>${name}</figcaption></figure>`;
      }).join('')}
        <div class="pl-box"><b>Lesion</b><span class="pl-chip"><i></i>${s.size} mm ${s.shape || 'sphere'}</span><dl>${(s.rows || [['Location', s.name], ['Set uptake', `${s.hot} kBq/mL`], ['Around it', `${s.bg.toFixed(1)} kBq/mL`]]).map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl></div>
        <span class="pl-cur">${CURSOR}<i></i></span>`;
      cross(el, { ax: [50, 50], co: [50, 50], sa: [50, 50] });
      // the pictures of the next step and of the map, fetched while the cursor moves
      if (s.scans) ['s-bg', 's-les', 's-sum', 'm1', 'm2', 'm3', 'm4'].forEach((k) => { new Image().src = `${SRC}${s.site}-${k}.webp`; });
    },
    sino(el) {
      const s = vars(), f = (k, t, alt) => `<figure class="si-${k}"><div><img src="${SRC}${s.site}-s-${k}.webp" alt="${alt}">${k === 'les' ? '' : `<img class="si-sum" src="${SRC}${s.site}-s-sum.webp" alt=""><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="${s.trace}"/></svg>`}</div><figcaption>${t}</figcaption></figure>`;
      el.innerHTML = `${f('bg', '<b>Background scan</b><span>the body without a lesion</span>', 'Sinogram of the body without a lesion')}<em>+</em>${f('les', '<b>Lesion alone</b><span>projected on its own</span>', 'Sinogram of the lesion alone: one thin wave')}<em>=</em>${f('all', '<b>Together</b><span>the lesion is in the raw data</span>', 'Sinogram of the body with the lesion added')}`;
    },
    map(el) {
      const s = vars(), top = Math.max(...s.scans.map((q) => q.mean));
      el.innerHTML = `<div class="mp-h"><span>Object</span><span>Scanner</span><span>Raw data</span><span>Image</span><span>Result</span></div>
        <figure class="mp-o"><img src="${SRC}${s.site}-truth.webp" alt="The activity that was put in, with the lesion"><figcaption><b>${s.name}</b><span>${s.size} mm, ${s.hot} kBq/mL</span></figcaption></figure>
        ${s.scans.map((q, i) => `<div class="mp-r" style="--i:${i}"><img class="mp-s" src="/media/veritomix/run/room-${i + 1}.webp" alt="Scanner ${i + 1}"><img src="${SRC}${s.site}-m${i + 1}.webp" alt="Its sinogram"><img src="${SRC}${s.site}-i${i + 1}.webp" alt="Its image"><p><b>Scanner ${i + 1}</b><span>${q.mean.toFixed(1)} of ${s.hot}</span><i style="--w:${(q.mean / s.hot) * 100}%"${q.mean === top ? ' class="top"' : ''}></i></p></div>`).join('')}`;
    },
  };

  const run = {
    // The cursor takes the lesion from the panel, carries it over the axial plane and lets go at the location.
    async place(el, id) {
      const s = vars(), to = { ax: s.ax, co: s.co, sa: s.sa };
      const done = () => { cross(el, to); el.classList.add('set'); };
      el.classList.remove('set', 'hold');
      if (isFast()) return done();
      const cur = el.querySelector('.pl-cur'), box = el.getBoundingClientRect();
      const at = (node) => { const b = node.getBoundingClientRect(); return [b.x + b.width / 2 - box.x, b.y + b.height / 2 - box.y]; };
      const chip = at(el.querySelector('.pl-chip i')), goal = at(el.querySelector('.pl-ax .hot')), view = el.querySelector('.pl-ax svg').getBoundingClientRect();
      const scale = Math.min(view.width / 880, view.height / 660), x0 = view.x - box.x + (view.width - 880 * scale) / 2, y0 = view.y - box.y + (view.height - 660 * scale) / 2;
      const put = ([x, y]) => {
        cur.style.transform = `translate(${x}px,${y}px)`;
        const px = ((x - x0) / (880 * scale)) * 100, py = ((y - y0) / (660 * scale)) * 100;
        if (el.classList.contains('hold') && px > 0 && px < 100 && py > 0 && py < 100) cross(el, { ax: [px, py], co: [px, 50 + (to.co[1] - 50) * Math.min(1, py / to.ax[1])], sa: [py, 50 + (to.sa[1] - 50) * Math.min(1, py / to.ax[1])] });
      };
      const glide = (a, b, ms, bend = 0) => new Promise((ok) => {
        const t0 = performance.now(), step = (now) => {
          const t = isFast() || !live(id) ? 1 : Math.min(1, (now - t0) / ms), e = ease(t), k = Math.sin(Math.PI * e) * bend;
          put([a[0] + (b[0] - a[0]) * e, a[1] + (b[1] - a[1]) * e - k]);
          if (t < 1) requestAnimationFrame(step); else ok();
        };
        requestAnimationFrame(step);
      });
      const start = [box.width * 0.93, box.height * 0.95], over = [goal[0] + (goal[0] < box.width * 0.25 ? 60 : -46), goal[1] + 38];
      cur.classList.add('on'); put(start); await wait(350);
      await glide(start, chip, 700); await wait(200);
      el.classList.add('hold'); await wait(280);
      await glide(chip, over, 1500, 40); await wait(300);
      await glide(over, goal, 800); await wait(380);
      if (!live(id)) return;
      done(); await wait(900);
      cur.classList.remove('on'); el.classList.remove('hold'); await wait(700);
    },
    async sino(el, id) {
      el.classList.remove('on2', 'on3');
      if (isFast()) return el.classList.add('on2', 'on3');
      await wait(900); if (!live(id)) return; el.classList.add('on2');
      await wait(1900); if (!live(id)) return; el.classList.add('on3');
      await wait(1900);
    },
  };
  const make = { place() {}, sino() {}, map() {} };
  return { make, show, run };
}
