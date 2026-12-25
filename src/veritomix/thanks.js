// The Thank you page: data, phantom makers and libraries with their licences (content/veritomix-thanks.json).
import './site.js';
import data from '../../content/veritomix-thanks.json';

document.getElementById('ty-nav').innerHTML = data.groups.map((g) => `<a href="#${g.id}">${g.title}</a>`).join('');
document.getElementById('ty').innerHTML = data.groups.map((g) => `<section class="ty" id="${g.id}"><div><h2>${g.title}</h2>${g.text ? `<p>${g.text}</p>` : ''}</div>
  <ul>${g.rows.map(([name, what, licence, url]) => `<li><h3>${url ? `<a href="${url}" target="_blank" rel="noopener">${name}</a>` : name}</h3><p>${what}</p><b>${licence}</b></li>`).join('')}</ul></section>`).join('') + `<p class="ty-e">${data.note}</p>`;
if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
