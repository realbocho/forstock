const API_BASE = '';

const svg = d3.select('#raceSvg');
const width = +svg.attr('width');
const height = +svg.attr('height');

const margin = { top: 40, right: 80, bottom: 60, left: 80 };
const trackX = width / 2;
const startY = height - margin.bottom;
const finishY = margin.top;

const state = {
  data: null,
  articles: [],
  filterCompany: null,
};

function drawTrack() {
  svg.selectAll('*').remove();

  // Track line
  svg
    .append('line')
    .attr('x1', trackX)
    .attr('x2', trackX)
    .attr('y1', startY)
    .attr('y2', finishY)
    .attr('stroke', '#bbb')
    .attr('stroke-width', 6)
    .attr('stroke-linecap', 'round');

  // Start and Finish
  svg
    .append('text')
    .attr('x', trackX - 20)
    .attr('y', startY + 24)
    .attr('class', 'label')
    .text('출발선');

  svg
    .append('text')
    .attr('x', trackX - 20)
    .attr('y', finishY - 14)
    .attr('class', 'label')
    .text('결승선');

  svg
    .append('line')
    .attr('x1', trackX - 40)
    .attr('x2', trackX + 40)
    .attr('y1', finishY)
    .attr('y2', finishY)
    .attr('stroke', '#e74c3c')
    .attr('stroke-width', 3);
}

function ratioToY(r) {
  // r in [0,1], 0=start, 1=finish
  return startY - (startY - finishY) * r;
}

function jitter(amplitude = 6) {
  return (Math.random() * 2 - 1) * amplitude;
}

function renderRacers(positions) {
  // positions: { '삼성': 0..1, '엘지': 0..1 }
  const racers = [
    { name: '엘지', color: '#2ecc71', class: 'lg', xOffset: -60 },
    { name: '삼성', color: '#3498db', class: 'samsung', xOffset: 60 },
  ];

  const g = svg.append('g').attr('class', 'racers');

  racers.forEach((r) => {
    const y = ratioToY(positions[r.name] || 0.7);
    const x = trackX + r.xOffset;

    const node = g.append('g').attr('class', `racer ${r.class}`).style('cursor', 'pointer');

    node
      .append('circle')
      .attr('cx', x)
      .attr('cy', y)
      .attr('r', 16)
      .attr('fill', r.color)
      .attr('stroke', '#222')
      .attr('stroke-width', 1.5);

    node
      .append('text')
      .attr('x', x)
      .attr('y', y + 32)
      .attr('text-anchor', 'middle')
      .attr('class', 'racer-label')
      .text(r.name);

    // Hover pulse
    node
      .append('circle')
      .attr('class', 'pulse')
      .attr('cx', x)
      .attr('cy', y)
      .attr('r', 18)
      .attr('fill', 'none')
      .attr('stroke', r.color)
      .attr('opacity', 0.0);

    node.on('mouseenter', function () {
      d3.select(this).select('.pulse').transition().duration(200).attr('opacity', 0.6);
    });
    node.on('mouseleave', function () {
      d3.select(this).select('.pulse').transition().duration(200).attr('opacity', 0.0);
    });

    node.on('click', () => {
      state.filterCompany = r.name;
      renderArticles();
    });

    // Subtle animation to look neck-and-neck
    animateOscillation(node, x, y);
  });
}

function animateOscillation(node, x, baseY) {
  function loop() {
    node
      .select('circle')
      .transition()
      .duration(900 + Math.random() * 600)
      .ease(d3.easeSinInOut)
      .attr('cy', baseY + jitter(10))
      .on('end', loop);

    node
      .select('.pulse')
      .transition()
      .duration(900)
      .attr('r', 24 + Math.random() * 10)
      .attr('opacity', 0.15 + Math.random() * 0.25);
  }
  loop();
}

function renderArticles() {
  const list = document.getElementById('articlesList');
  const title = document.getElementById('articlesTitle');
  list.innerHTML = '';

  const filtered = state.filterCompany
    ? state.articles.filter((a) => a.companies.includes(state.filterCompany))
    : state.articles;

  title.textContent = state.filterCompany ? `관련 기사 · ${state.filterCompany}` : '관련 기사';

  if (!filtered.length) {
    const li = document.createElement('li');
    li.textContent = '표시할 기사가 없습니다.';
    list.appendChild(li);
    return;
  }

  filtered.slice(0, 80).forEach((a) => {
    const li = document.createElement('li');
    const anchor = document.createElement('a');
    anchor.href = a.link;
    anchor.target = '_blank';
    anchor.rel = 'noopener noreferrer';
    anchor.textContent = a.title.replace(/<b>|<\/b>/g, '');

    const meta = document.createElement('div');
    meta.className = 'meta';
    meta.textContent = a.description.replace(/<b>|<\/b>/g, '');

    const tags = document.createElement('span');
    tags.className = 'tags';
    tags.textContent = a.companies.join(' ');

    li.appendChild(anchor);
    li.appendChild(meta);
    li.appendChild(tags);
    list.appendChild(li);
  });
}

async function fetchNews(query)() {
  const res = await fetch(`${API_BASE}/api/news?query=${encodeURIComponent(query)}`);
  if (!res.ok) {
    throw new Error('뉴스를 불러오지 못했습니다');
  }
  return res.json();
}

async function init() {
  drawTrack();
  try {
    const query = document.getElementById('queryInput').value.trim() || '게섰거라';
    const data = await fetchNews(query)();
    state.data = data;
    state.articles = data.articles || [];
    renderRacers(data.positions || {});
    renderArticles();
  } catch (e) {
    console.error(e);
    const list = document.getElementById('articlesList');
    const li = document.createElement('li');
    li.textContent = 'API 오류가 발생했습니다. 서버 설정을 확인하세요.';
    list.appendChild(li);
  }
}

document.getElementById('fetchBtn').addEventListener('click', () => {
  state.filterCompany = null;
  init();
});

init();


