/* Token Radar: the page. Reads window.RADAR (data.js, written by main.ts from the same board),
   renders the board, the detail view, the live view, the model and the set-aside list. No network:
   no fetch, no images, no external fonts. The farm plan below is the same generator the program
   runs in lib/model.ts, so the page and board.json agree step for step. */

'use strict';

var RADAR = (typeof window !== 'undefined' && window.RADAR) || null;

/* ---------- formatting ---------- */

function esc(s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function money(n) {
  if (n == null || !isFinite(n)) return '—';
  var a = Math.abs(n);
  if (a >= 1e9) return '$' + (n / 1e9).toFixed(2) + 'B';
  if (a >= 1e6) return '$' + (n / 1e6).toFixed(1) + 'M';
  if (a >= 1e3) return '$' + (n / 1e3).toFixed(1) + 'K';
  return '$' + Math.round(n);
}

function moneyFull(n) {
  if (n == null || !isFinite(n)) return '—';
  return '$' + Math.round(n).toLocaleString('en-US');
}

function pct(n) {
  if (n == null || !isFinite(n)) return '—';
  var v = (n > 0 ? '+' : '') + n.toFixed(1) + '%';
  var cls = n > 0 ? 'up' : n < 0 ? 'down' : 'flat';
  return '<span class="' + cls + '">' + v + '</span>';
}

function ageText(days) {
  if (days == null) return '—';
  if (days < 30) return days + 'd';
  if (days < 365) return (days / 30).toFixed(0) + 'mo';
  return (days / 365).toFixed(1) + 'y';
}

/* ---------- the farm plan (mirrors lib/model.ts) ---------- */

function chainOf(p) {
  return p.chains && p.chains.length > 0 ? p.chains[0] : 'its main chain';
}

function capitalFor(p) {
  if (p.tvl_usd >= 5000000000) return 250;
  if (p.tvl_usd >= 1000000000) return 150;
  if (p.tvl_usd >= 100000000) return 100;
  return 50;
}

function holdDaysFor(age) {
  if (age == null) return 30;
  if (age < 180) return 60;
  if (age < 365) return 45;
  return 30;
}

function actionFor(p, capital, chain) {
  var c = (p.category || '').toLowerCase();
  var name = p.name;
  if (c.indexOf('lend') >= 0 || c.indexOf('cdp') >= 0 || c.indexOf('collateral') >= 0) {
    return 'Supply $' + capital + ' of USDC to ' + name + ' on ' + chain + ', then borrow $30 of a stable asset against it and repay it a week later, so the position shows both sides of the market.';
  }
  if (c.indexOf('dex') >= 0 || c.indexOf('amm') >= 0) {
    return 'Provide $' + capital + ' of liquidity to ' + name + '\'s main pool on ' + chain + ', in the pair the protocol itself lists first, and keep the position open.';
  }
  if (c.indexOf('yield') >= 0 || c.indexOf('farm') >= 0 || c.indexOf('leveraged') >= 0) {
    return 'Deposit $' + capital + ' of USDC into ' + name + '\'s main vault on ' + chain + ' and keep the receipt tokens in the wallet.';
  }
  if (c.indexOf('bridge') >= 0 || c.indexOf('cross chain') >= 0) {
    return 'Bridge $' + capital + ' of USDC to ' + chain + ' through ' + name + ', then use the bridged funds inside the protocol\'s own app.';
  }
  if (c.indexOf('stak') >= 0 || c.indexOf('restak') >= 0) {
    return 'Stake $' + capital + ' of the chain\'s staking asset through ' + name + ' on ' + chain + ' and keep the receipt tokens.';
  }
  if (c.indexOf('perpetual') >= 0 || c.indexOf('derivat') >= 0 || c.indexOf('option') >= 0 || c.indexOf('basis') >= 0) {
    return 'Deposit $' + capital + ' of USDC as margin on ' + name + ' and open one small hedge, then close it after a week.';
  }
  if (c.indexOf('prediction') >= 0) {
    return 'Fund ' + name + ' with $' + capital + ' on ' + chain + ' and place one position in a market that settles within the month.';
  }
  if (c.indexOf('curator') >= 0 || c.indexOf('allocator') >= 0 || c.indexOf('vault') >= 0) {
    return 'Deposit $' + capital + ' of USDC into a ' + name + ' vault on ' + chain + ' and keep the vault shares in the wallet.';
  }
  if (c.indexOf('stable') >= 0) {
    return 'Mint or deposit $' + capital + ' of the stable asset through ' + name + ' on ' + chain + ' and hold it in the wallet.';
  }
  if (c.indexOf('rwa') >= 0) {
    return 'Mint $' + capital + ' of the protocol\'s yield-bearing asset on ' + chain + ' and hold it in the wallet.';
  }
  if (c.indexOf('insurance') >= 0) {
    return 'Buy $' + capital + ' of cover from ' + name + ' on ' + chain + ' and keep the policy open for the full term.';
  }
  if (c.indexOf('payment') >= 0) {
    return 'Route $' + capital + ' of payments through ' + name + ' on ' + chain + ' in two or three separate transfers.';
  }
  if (c.indexOf('governance') >= 0) {
    return 'Deposit $' + capital + ' of USDC into ' + name + ' on ' + chain + ' and vote in the next proposal it puts up.';
  }
  return 'Deposit $' + capital + ' of USDC into ' + name + ' on ' + chain + ' and keep the position open.';
}

function farmSteps(p, age) {
  var chain = chainOf(p);
  var capital = capitalFor(p);
  var hold = holdDaysFor(age);
  var action = actionFor(p, capital, chain);
  var steps = [
    { text: 'Open a fresh wallet that holds only the funds you plan to farm, and write its seed phrase on paper, never in a screenshot or a chat.', cost: 'about $2 of gas for the first transaction', time: '5 minutes' },
    { text: action, cost: '$' + capital + ' of capital and about $' + (capital >= 150 ? 8 : 4) + ' of gas', time: '15 minutes to set up' },
    { text: 'Do one qualifying action a week, a deposit, a borrow, a swap or a vote, so the wallet stays active across snapshots.', cost: 'about $2 of gas a week', time: '10 minutes a week' },
    { text: 'Keep the position open for at least ' + hold + ' days, so the activity is counted in more than one snapshot window.', cost: 'the $' + capital + ' stays in the position', time: hold + ' days' },
    { text: 'Open ' + p.name + '\'s own points or rewards page from the link the protocol itself publishes, and check what counts; never pay a fee to claim, and never follow a claim link from a chat or an ad.', cost: 'no fee to check', time: '10 minutes' },
    { text: 'Write the wallet address, the dates and every transaction hash in a farm log, so you can repeat the position on another wallet or unwind it in one pass.', cost: 'nothing but the log', time: '5 minutes' }
  ];
  return steps.map(function (s) {
    var out = s.text + ' Cost: ' + s.cost + '. Time: ' + s.time + '.';
    if (out.length > 600) out = out.slice(0, 596) + '...';
    if (out.length < 20) out = out + ' Hold the position and check the protocol\'s own page.';
    return out;
  });
}

/* ---------- state ---------- */

var state = {
  tab: 'board',
  q: '',
  category: '',
  chain: '',
  watchlistOnly: false,
  sort: 'implied',
  sortDir: -1,
  detail: null
};

function multipleFor(category) {
  if (!RADAR) return null;
  for (var i = 0; i < RADAR.multiples.length; i++) {
    if (RADAR.multiples[i].category === category) return RADAR.multiples[i];
  }
  return null;
}

function filteredRows() {
  var rows = RADAR.rows.slice();
  if (state.watchlistOnly) rows = rows.filter(function (r) { return r.watchlist; });
  if (state.category) rows = rows.filter(function (r) { return (r.category || 'Uncategorised') === state.category; });
  if (state.chain) rows = rows.filter(function (r) { return r.chains.indexOf(state.chain) >= 0; });
  if (state.q) {
    var q = state.q.toLowerCase();
    rows = rows.filter(function (r) {
      return r.name.toLowerCase().indexOf(q) >= 0 || r.slug.indexOf(q) >= 0 || (r.category || '').toLowerCase().indexOf(q) >= 0;
    });
  }
  var dir = state.sortDir;
  var key = state.sort;
  rows.sort(function (a, b) {
    var va, vb;
    if (key === 'tvl') { va = a.tvl_usd; vb = b.tvl_usd; }
    else if (key === 'change') { va = a.change_7d == null ? -Infinity : a.change_7d; vb = b.change_7d == null ? -Infinity : b.change_7d; }
    else if (key === 'age') { va = a.age_days == null ? -1 : a.age_days; vb = b.age_days == null ? -1 : b.age_days; }
    else { va = a.implied_value_usd; vb = b.implied_value_usd; }
    if (va !== vb) return dir < 0 ? vb - va : va - vb;
    return a.rank - b.rank;
  });
  return rows;
}

/* ---------- rendering ---------- */

function headerHtml() {
  var top = RADAR.rows[0];
  return '<header class="hero">' +
    '<p class="eyebrow">Token Radar · ' + esc(RADAR.model_version) + ' · snapshot ' + esc(RADAR.as_of) + '</p>' +
    '<h1>Token Radar <span class="thin">— pre-token protocols, ranked by what a launch would be worth</span></h1>' +
    '<p class="lede">Every protocol DefiLlama tracks that <b>records no token</b>, ranked by the implied value of the token it may one day issue. ' +
    'The value is priced off the snapshot&rsquo;s own live market — never a hand-kept list of names — and every row carries the steps to farm it. ' +
    'Rank 1 is <b>' + esc(top.name) + '</b> at <b>' + money(top.implied_value_usd) + '</b>.</p>' +
    '<div class="stats">' +
    '<div class="stat"><div class="v">' + RADAR.board_size + '</div><div class="k">protocols ranked</div></div>' +
    '<div class="stat"><div class="v">' + RADAR.watchlist_size + '</div><div class="k">on the watchlist (TVL &ge; ' + money(RADAR.floor_usd) + ', no token recorded)</div></div>' +
    '<div class="stat"><div class="v">' + RADAR.early_size + '</div><div class="k">early finds below the floor</div></div>' +
    '<div class="stat"><div class="v teal">' + money(RADAR.total_implied_usd) + '</div><div class="k">total implied value across the board</div></div>' +
    '<div class="stat"><div class="v gold">' + RADAR.live_size + '</div><div class="k">live-token protocols shown apart, at market value</div></div>' +
    '</div></header>';
}

function tabsHtml() {
  function tab(id, label, n) {
    return '<button class="tab" data-tab="' + id + '" aria-selected="' + (state.tab === id ? 'true' : 'false') + '">' + label + '<span class="n">' + n + '</span></button>';
  }
  return '<nav class="tabs" role="tablist">' +
    tab('board', 'Board', RADAR.board_size) +
    tab('live', 'Already trading', RADAR.live_size) +
    tab('model', 'How the value is worked out', RADAR.multiples.length) +
    tab('setaside', 'Set aside', RADAR.set_aside_size) +
    '</nav>';
}

function controlsHtml() {
  var cats = [];
  var chains = {};
  RADAR.rows.forEach(function (r) {
    var c = r.category || 'Uncategorised';
    if (cats.indexOf(c) < 0) cats.push(c);
    r.chains.slice(0, 4).forEach(function (ch) { chains[ch] = true; });
  });
  cats.sort();
  var chainList = Object.keys(chains).sort();
  var opts = function (list, cur, all) {
    var h = '<option value="">' + all + '</option>';
    list.forEach(function (v) { h += '<option value="' + esc(v) + '"' + (cur === v ? ' selected' : '') + '>' + esc(v) + '</option>'; });
    return h;
  };
  return '<div class="controls">' +
    '<input type="search" id="q" placeholder="Search name, slug or category…" value="' + esc(state.q) + '" aria-label="Search protocols">' +
    '<select id="fcat" aria-label="Filter by category">' + opts(cats, state.category, 'All categories') + '</select>' +
    '<select id="fchain" aria-label="Filter by chain">' + opts(chainList, state.chain, 'All chains') + '</select>' +
    '<label class="check"><input type="checkbox" id="fwl"' + (state.watchlistOnly ? ' checked' : '') + '> Watchlist only</label>' +
    '<select id="fsort" aria-label="Sort by">' +
    '<option value="implied"' + (state.sort === 'implied' ? ' selected' : '') + '>Sort: implied value</option>' +
    '<option value="tvl"' + (state.sort === 'tvl' ? ' selected' : '') + '>Sort: TVL</option>' +
    '<option value="change"' + (state.sort === 'change' ? ' selected' : '') + '>Sort: 7-day change</option>' +
    '<option value="age"' + (state.sort === 'age' ? ' selected' : '') + '>Sort: age</option>' +
    '</select></div>';
}

function boardHtml() {
  var rows = filteredRows();
  var max = RADAR.rows[0].implied_value_usd;
  var h = controlsHtml();
  h += '<p class="resultline">Showing <b>' + rows.length + '</b> of ' + RADAR.board_size + ' rows' +
    (state.watchlistOnly ? ' · watchlist only' : '') +
    (state.category ? ' · ' + esc(state.category) : '') +
    (state.chain ? ' · ' + esc(state.chain) : '') +
    ' · sorted by ' + (state.sort === 'implied' ? 'implied value' : state.sort === 'tvl' ? 'TVL' : state.sort === 'change' ? '7-day change' : 'age') +
    '. Click a row for its detail and farm plan.</p>';
  if (rows.length === 0) return h + '<div class="empty">Nothing matches those filters. Clear the search or pick another category.</div>';
  h += '<table class="board"><thead><tr><th>#</th><th>Protocol</th><th>Category</th><th>Chains</th><th style="text-align:right">TVL</th><th style="text-align:right">7d</th><th style="text-align:right">Age</th><th style="text-align:right">Implied value</th></tr></thead><tbody>';
  rows.forEach(function (r) {
    var w = Math.max(4, Math.round(100 * r.implied_value_usd / max));
    h += '<tr data-slug="' + esc(r.slug) + '"' + (state.detail === r.slug ? ' class="sel"' : '') + '>' +
      '<td class="rank' + (r.rank <= 3 ? ' top3' : '') + '">' + r.rank + '</td>' +
      '<td class="proto"><div class="nm">' + esc(r.name) +
      (r.watchlist ? '<span class="badge wl">WATCHLIST</span>' : '<span class="badge early">EARLY</span>') +
      '</div><div class="sl">' + esc(r.slug) + '</div></td>' +
      '<td class="cat">' + esc(r.category || '—') + '</td>' +
      '<td class="chains">' + esc(r.chains.slice(0, 3).join(', ') || '—') + (r.chains.length > 3 ? ' +' + (r.chains.length - 3) : '') + '</td>' +
      '<td class="num r">' + money(r.tvl_usd) + '</td>' +
      '<td class="num r">' + pct(r.change_7d) + '</td>' +
      '<td class="num r">' + ageText(r.age_days) + '</td>' +
      '<td><div class="val">' + money(r.implied_value_usd) + '</div><div class="bar"><i style="width:' + w + '%"></i></div></td></tr>';
  });
  h += '</tbody></table>';
  return h;
}

function detailHtml() {
  var row = null;
  for (var i = 0; i < RADAR.rows.length; i++) if (RADAR.rows[i].slug === state.detail) { row = RADAR.rows[i]; break; }
  if (!row) return '';
  var mult = multipleFor(row.category);
  var base = Math.round(row.tvl_usd * row.category_multiple);
  var steps = farmSteps(row, row.age_days);
  var comps = RADAR.live.filter(function (l) { return l.category === row.category; }).slice(0, 4);
  var h = '<section class="detail" id="detail"><button class="close" id="closedetail">Close ✕</button>' +
    '<h2>' + esc(row.name) + '<span class="sl">' + esc(row.slug) + ' · rank ' + row.rank + ' of ' + RADAR.board_size + '</span></h2>' +
    '<p class="sub">' + esc(row.category || 'Uncategorised') + ' · ' + esc(row.chains.join(', ') || 'no chain listed') +
    (row.watchlist ? ' · on the watchlist' : ' · an early find below the floor') +
    ' · listed ' + esc(row.listed_at || 'date unknown') + ' · records no token.</p>' +
    '<div class="kgrid">' +
    '<div class="stat"><div class="v gold">' + money(row.implied_value_usd) + '</div><div class="k">implied value if it launches</div></div>' +
    '<div class="stat"><div class="v">' + money(row.tvl_usd) + '</div><div class="k">total value locked</div></div>' +
    '<div class="stat"><div class="v">' + (row.change_7d == null ? '—' : (row.change_7d > 0 ? '+' : '') + row.change_7d.toFixed(1) + '%') + '</div><div class="k">TVL change, 7 days</div></div>' +
    '<div class="stat"><div class="v">' + ageText(row.age_days) + '</div><div class="k">tracked with no token</div></div>' +
    '</div>' +
    '<h3>How the value is worked out</h3><div class="modelbox">' +
    '<p class="formula">implied = TVL × category multiple × growth × maturity × breadth = ' + moneyFull(base) + ' × ' + row.growth_multiplier.toFixed(3) + ' × ' + row.maturity_multiplier.toFixed(3) + ' × ' + row.breadth_multiplier.toFixed(3) + ' ≈ ' + moneyFull(row.implied_value_usd) + '</p>';
  function mrow(label, value, frac, note) {
    return '<div class="mrow"><span class="lab">' + label + '</span><span class="bar"><i style="width:' + Math.round(frac * 100) + '%"></i></span><span class="mv">' + value + '</span></div>';
  }
  h += mrow('Base — TVL × ' + row.category_multiple.toFixed(3) + '× (' + esc(row.category || 'Uncategorised') + ' multiple)', moneyFull(base), Math.min(1, base / (RADAR.rows[0].tvl_usd * 0.5))) +
    mrow('Growth — 7d ' + (row.change_7d == null ? 'unreported' : (row.change_7d > 0 ? '+' : '') + row.change_7d.toFixed(1) + '%'), '× ' + row.growth_multiplier.toFixed(3), Math.min(1, Math.max(0, (row.growth_multiplier - 0.7) / 0.9))) +
    mrow('Maturity — ' + ageText(row.age_days) + ' with no token', '× ' + row.maturity_multiplier.toFixed(3), (row.maturity_multiplier - 0.7) / 0.3) +
    mrow('Breadth — ' + row.chains.length + ' chain' + (row.chains.length === 1 ? '' : 's'), '× ' + row.breadth_multiplier.toFixed(3), (row.breadth_multiplier - 1) / 0.12) +
    '<div class="mrow total"><span class="lab">Implied value</span><span></span><span class="mv">' + moneyFull(row.implied_value_usd) + '</span></div></div>';
  if (mult) {
    if (mult.live_count === 0) {
      h += '<p class="note">Priced off the global median: no live ' + esc(row.category || '') + ' protocol trades yet, so the category takes the global median of ' + row.category_multiple.toFixed(3) + '×.</p>';
    } else if (mult.live_count < 3) {
      h += '<p class="note">Priced off the global median: only <b>' + mult.live_count + ' live ' + esc(row.category || '') + ' protocol' + (mult.live_count === 1 ? '' : 's') + '</b> trade' + (mult.live_count === 1 ? 's' : '') + ', too few to set a category multiple, so the category takes the global median of ' + row.category_multiple.toFixed(3) + '× instead of its own median of ' + mult.raw_median.toFixed(3) + '×.</p>';
    } else {
      h += '<p class="note">Priced off <b>' + mult.live_count + ' live ' + esc(row.category || '') + ' protocol' + (mult.live_count === 1 ? '' : 's') + '</b> whose tokens already trade: their median market-cap / TVL is ' + mult.raw_median.toFixed(3) + '×, shrunk toward the global median to give the ' + row.category_multiple.toFixed(3) + '× multiple used here.</p>';
    }
  }
  h += '<h3>How to farm it</h3><ol class="steps">';
  steps.forEach(function (s) {
    var m = s.match(/^(.*?) Cost: (.*?)\. Time: (.*?)\.$/);
    var text = m ? m[1] : s;
    var cost = m ? m[2] : '';
    var time = m ? m[3] : '';
    h += '<li>' + esc(text) + '<div class="meta"><span class="chip cost">Cost: ' + esc(cost) + '</span><span class="chip time">Time: ' + esc(time) + '</span></div></li>';
  });
  h += '</ol>';
  if (comps.length > 0) {
    h += '<h3>Live comparables — the market the multiple comes from</h3><table class="comps"><thead><tr><th>Protocol</th><th style="text-align:right">Market cap</th><th style="text-align:right">TVL</th><th style="text-align:right">Mcap / TVL</th></tr></thead><tbody>';
    comps.forEach(function (l) {
      h += '<tr><td>' + esc(l.name) + '</td><td class="num">' + money(l.mcap_usd) + '</td><td class="num">' + money(l.tvl_usd) + '</td><td class="num">' + (l.mcap_usd / l.tvl_usd).toFixed(3) + '×</td></tr>';
    });
    h += '</tbody></table>';
  }
  h += '<p class="note"><b>What this is not:</b> a prediction that ' + esc(row.name) + ' will issue a token, or when. The implied value is this radar&rsquo;s own claim, from the snapshot as it stands — if the protocol launches, the market will price it, not this board. Never pay anyone to claim an airdrop.</p></section>';
  return h;
}

function liveHtml() {
  var h = '<section class="panel"><h2>Already trading — shown apart, at the market&rsquo;s own value</h2>' +
    '<p>These protocols <b>already have a token that trades</b>, so they are not launches and never appear on the ranked board. They are here because their market caps are what the board&rsquo;s multiples are priced from: the median market-cap / TVL of the live protocols in a category sets that category&rsquo;s multiple.</p></section>';
  h += '<table class="board" style="margin-top:14px"><thead><tr><th>Protocol</th><th>Category</th><th style="text-align:right">Market cap</th><th style="text-align:right">TVL</th><th style="text-align:right">Mcap / TVL</th><th style="text-align:right">7d</th></tr></thead><tbody>';
  RADAR.live.forEach(function (l) {
    h += '<tr style="cursor:default"><td class="proto"><div class="nm">' + esc(l.name) + '</div><div class="sl">' + esc(l.slug) + '</div></td>' +
      '<td class="cat">' + esc(l.category || '—') + '</td>' +
      '<td class="num r" style="font-weight:700">' + money(l.mcap_usd) + '</td>' +
      '<td class="num r">' + money(l.tvl_usd) + '</td>' +
      '<td class="num r">' + (l.mcap_usd / l.tvl_usd).toFixed(3) + '×</td>' +
      '<td class="num r">' + pct(l.change_7d) + '</td></tr>';
  });
  return h + '</tbody></table>';
}

function modelHtml() {
  var m = RADAR.model;
  var h = '<section class="panel"><h2>How the value is worked out</h2>' +
    '<p><b>Implied value = TVL × category multiple × growth × maturity × breadth.</b> Every figure comes from the sealed snapshot dated ' + esc(RADAR.as_of) + '; no protocol name is ever special-cased, so the same program prices a future snapshot from that snapshot&rsquo;s own market.</p>' +
    '<p><b>Category multiple.</b> For each category, the median market-cap / TVL of the live-token protocols in it that already trade, shrunk toward the global median (weight ' + m.shrink_weight + ') and clamped to ' + m.multiple_floor + '×–' + m.multiple_cap + '×. A category with fewer than three live protocols takes the global median outright, so one small live protocol never sets the price of a whole category.</p>' +
    '<p><b>Growth.</b> The 7-day TVL change, clamped to ' + m.growth_floor + '%…+' + m.growth_cap + '%, times a weight of ' + m.growth_weight + ': a protocol growing 10% in a week scores 1.06×. Unreported change counts as 0%.</p>' +
    '<p><b>Maturity.</b> ' + m.maturity_floor + ' plus up to ' + m.maturity_range + ' for up to ' + m.maturity_days + ' days tracked with no token: a protocol that has run a long time at size without issuing a token carries more pent-up launch value. Unknown listing date counts as ' + m.unknown_age_days + ' days.</p>' +
    '<p><b>Breadth.</b> +' + (m.breadth_per_chain * 100).toFixed(1) + '% per chain, up to ' + m.breadth_max_chains + ' chains: wider distribution is worth more at launch.</p>' +
    '<p><b>The floor is never the ceiling.</b> The watchlist is the ' + RADAR.watchlist_size + ' protocols at or above ' + money(RADAR.floor_usd) + ' TVL that record no token; the board adds every further pre-token protocol below the floor that passes the same test, and sets the wrapped, staked and bridged products aside.</p></section>';
  h += '<section class="panel"><h2>Category multiples — priced from this snapshot</h2><p>Each multiple is the median market-cap / TVL of the live protocols in that category, shrunk toward the global median. A category with fewer than three live protocols — or none at all — takes the global median instead, and the table shows its own median beside it where one exists. The board&rsquo;s categories only.</p>' +
    '<table class="mult"><thead><tr><th>Category</th><th style="text-align:right">Live protocols</th><th style="text-align:right">Raw median</th><th style="text-align:right">Multiple used</th></tr></thead><tbody>';
  RADAR.multiples.forEach(function (x) {
    h += '<tr><td>' + esc(x.category) + '</td><td class="num">' + x.live_count + '</td><td class="num">' + (x.raw_median == null ? '—' : x.raw_median.toFixed(3) + '×') + '</td><td class="num" style="font-weight:700">' + x.multiple.toFixed(3) + '×</td></tr>';
  });
  return h + '</tbody></table></section>';
}

function setAsideHtml() {
  var h = '<section class="panel"><h2>Set aside — not launches</h2>' +
    '<p>These pre-token protocols sit below the floor and are <b>not ranked</b>, because each is a wrapped, staked or bridged product of a token that already trades, a versioned pool of another protocol, or an exchange&rsquo;s own product. A launch radar that ranked them would be ranking Bitcoin and staked ETH twice. ' + RADAR.set_aside_size + ' protocols are set aside on those grounds.</p></section>';
  h += '<table class="board" style="margin-top:14px"><thead><tr><th>Protocol</th><th>Category</th><th style="text-align:right">TVL</th><th>Why it is set aside</th></tr></thead><tbody>';
  RADAR.set_aside.forEach(function (s) {
    h += '<tr style="cursor:default"><td class="proto"><div class="nm">' + esc(s.name) + '</div><div class="sl">' + esc(s.slug) + '</div></td>' +
      '<td class="cat">' + esc(s.category || '—') + '</td>' +
      '<td class="num r">' + money(s.tvl_usd) + '</td>' +
      '<td class="cat">' + esc(s.reason) + '</td></tr>';
  });
  return h + '</tbody></table>';
}

function footerHtml() {
  return '<footer class="foot">' +
    '<p>Snapshot: DefiLlama public protocols endpoint, fetched ' + esc(RADAR.as_of) + '. The snapshot is sealed: every run of this program reads the same bytes, so the board is deterministic — run it twice and the rows are identical.</p>' +
    '<p>“Records no token” means the snapshot carries no market cap, CoinGecko id or symbol for the protocol. That is a record, not proof: a protocol on this board may still have a token its record does not carry. The implied values are this radar&rsquo;s own claims, not predictions, and not make.fun&rsquo;s.</p>' +
    '<p>Model ' + esc(RADAR.model_version) + ' · ' + RADAR.board_size + ' rows · ' + RADAR.set_aside_size + ' set aside · ' + RADAR.live_size + ' live shown apart.</p>' +
    '</footer>';
}

/* ---------- boot ---------- */

function render() {
  var main = document.getElementById('board');
  if (!main) return;
  var h = '<div class="wrap">' + headerHtml() + tabsHtml();
  if (state.tab === 'board') {
    // The detail renders above the board when it is open, so it is visible without scrolling.
    if (state.detail) h += detailHtml();
    h += boardHtml();
  } else if (state.tab === 'live') {
    h += liveHtml();
  } else if (state.tab === 'model') {
    h += modelHtml();
  } else if (state.tab === 'setaside') {
    h += setAsideHtml();
  }
  h += footerHtml() + '</div>';
  main.innerHTML = h;
  main.setAttribute('aria-busy', 'false');
  bind();
}

function bind() {
  var tabs = document.querySelectorAll('.tab');
  for (var i = 0; i < tabs.length; i++) {
    tabs[i].addEventListener('click', function () {
      state.tab = this.getAttribute('data-tab');
      state.detail = null;
      render();
    });
  }
  var q = document.getElementById('q');
  if (q) q.addEventListener('input', function () { state.q = this.value; renderBoardOnly(); });
  var fc = document.getElementById('fcat');
  if (fc) fc.addEventListener('change', function () { state.category = this.value; state.detail = null; render(); });
  var fch = document.getElementById('fchain');
  if (fch) fch.addEventListener('change', function () { state.chain = this.value; state.detail = null; render(); });
  var fw = document.getElementById('fwl');
  if (fw) fw.addEventListener('change', function () { state.watchlistOnly = this.checked; state.detail = null; render(); });
  var fs = document.getElementById('fsort');
  if (fs) fs.addEventListener('change', function () { state.sort = this.value; state.sortDir = -1; state.detail = null; render(); });
  var rows = document.querySelectorAll('tr[data-slug]');
  for (var j = 0; j < rows.length; j++) {
    rows[j].addEventListener('click', function () {
      state.detail = this.getAttribute('data-slug');
      render();
      var el = document.getElementById('detail');
      if (el) el.scrollIntoView();
    });
  }
  var cd = document.getElementById('closedetail');
  if (cd) cd.addEventListener('click', function () { state.detail = null; render(); });
}

function renderBoardOnly() {
  var main = document.getElementById('board');
  if (!main) return;
  var wrap = main.querySelector('.wrap');
  if (!wrap) { render(); return; }
  var h = headerHtml() + tabsHtml();
  if (state.detail) h += detailHtml();
  h += boardHtml();
  h += footerHtml();
  wrap.innerHTML = h;
  bind();
  var q = document.getElementById('q');
  if (q) { q.focus(); q.setSelectionRange(q.value.length, q.value.length); }
}

function readHash() {
  var hash = (location.hash || '').replace(/^#/, '');
  if (!hash) return;
  var parts = hash.split('&');
  for (var i = 0; i < parts.length; i++) {
    var kv = parts[i].split('=');
    var k = decodeURIComponent(kv[0] || '');
    var v = decodeURIComponent(kv[1] || '');
    if (k === 'detail' && v) { state.tab = 'board'; state.detail = v; }
    else if (k === 'tab' && (v === 'live' || v === 'model' || v === 'setaside' || v === 'board')) { state.tab = v; }
    else if (k === 'cat') { state.tab = 'board'; state.category = v; }
    else if (k === 'chain') { state.tab = 'board'; state.chain = v; }
    else if (k === 'watchlist' && v === '1') { state.tab = 'board'; state.watchlistOnly = true; }
    else if (k === 'q') { state.tab = 'board'; state.q = v; }
  }
}

if (typeof document !== 'undefined') {
  readHash();
  if (RADAR) render();
  else {
    var m = document.getElementById('board');
    if (m) m.innerHTML = '<div class="wrap"><p class="empty">No radar data found beside this page (data.js is missing).</p></div>';
  }
}

/* Node harness: the verifier loads this file and checks the farm plan against board.json. */
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { farmSteps: farmSteps, capitalFor: capitalFor, holdDaysFor: holdDaysFor, actionFor: actionFor, chainOf: chainOf };
}
