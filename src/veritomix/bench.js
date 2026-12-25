// AI Bench page: the software windows and the 100 patients of TheraTrace.
import './site.js';
import './platform.css';
import { mountWindows } from './liquid.js';

mountWindows();

// 34 of 100 patients light up when they come into view.
const dots = document.getElementById('dots100');
dots.innerHTML = Array.from({ length: 100 }, (_, i) => `<i${i < 34 ? ' class="x"' : ''} style="--d:${i * 12}ms"></i>`).join('');
new IntersectionObserver((seenList, o) => { const e = seenList.at(-1); if (e.isIntersecting) { dots.classList.add('in'); o.disconnect(); } }, { threshold: 0.5 }).observe(dots);
