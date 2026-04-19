import React, { useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';

// ─────────────────────────────────────────────────────────────────────────────
// DATA & ENGINE
// ─────────────────────────────────────────────────────────────────────────────

const AIRPORTS = [
  { code: 'BOM', city: 'Mumbai',       country: 'India',     flag: '🇮🇳' },
  { code: 'DEL', city: 'Delhi',        country: 'India',     flag: '🇮🇳' },
  { code: 'BLR', city: 'Bangalore',    country: 'India',     flag: '🇮🇳' },
  { code: 'MAA', city: 'Chennai',      country: 'India',     flag: '🇮🇳' },
  { code: 'HYD', city: 'Hyderabad',    country: 'India',     flag: '🇮🇳' },
  { code: 'CCU', city: 'Kolkata',      country: 'India',     flag: '🇮🇳' },
  { code: 'GOI', city: 'Goa',          country: 'India',     flag: '🇮🇳' },
  { code: 'AMD', city: 'Ahmedabad',    country: 'India',     flag: '🇮🇳' },
  { code: 'DXB', city: 'Dubai',        country: 'UAE',       flag: '🇦🇪' },
  { code: 'SIN', city: 'Singapore',    country: 'Singapore', flag: '🇸🇬' },
  { code: 'LHR', city: 'London',       country: 'UK',        flag: '🇬🇧' },
  { code: 'JFK', city: 'New York',     country: 'USA',       flag: '🇺🇸' },
  { code: 'BKK', city: 'Bangkok',      country: 'Thailand',  flag: '🇹🇭' },
  { code: 'KUL', city: 'Kuala Lumpur', country: 'Malaysia',  flag: '🇲🇾' },
  { code: 'CDG', city: 'Paris',        country: 'France',    flag: '🇫🇷' },
  { code: 'NRT', city: 'Tokyo',        country: 'Japan',     flag: '🇯🇵' },
];

const AIRLINES = [
  { name: 'IndiGo',        code: '6E', color: '#0033A0', light: '#dde8ff' },
  { name: 'Air India',     code: 'AI', color: '#C8102E', light: '#ffe0e4' },
  { name: 'Vistara',       code: 'UK', color: '#5C2D91', light: '#ecdeff' },
  { name: 'SpiceJet',      code: 'SG', color: '#E85A1B', light: '#ffe5d8' },
  { name: 'Emirates',      code: 'EK', color: '#D71921', light: '#ffe0e0' },
  { name: 'Qatar Airways', code: 'QR', color: '#5C0632', light: '#ffd6e8' },
  { name: 'Singapore Air', code: 'SQ', color: '#00338D', light: '#dde8ff' },
  { name: 'AirAsia',       code: 'AK', color: '#CC0000', light: '#ffe0e0' },
];

const CABIN_MUL = { economy: 1, premium: 1.6, business: 2.9, first: 4.8 };

function seededRand(seed) {
  let s = Math.abs(seed) % 2147483647;
  if (s === 0) s = 1;
  return function () {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function dateOffset(dateStr, days) {
  const d = new Date(dateStr + 'T12:00:00');
  d.setDate(d.getDate() + days);
  return d.toISOString().split('T')[0];
}

function fmtDate(d) {
  return new Date(d + 'T12:00:00').toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

function fmtDateFull(d) {
  return new Date(d + 'T12:00:00').toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });
}

function dayName(d) {
  return new Date(d + 'T12:00:00').toLocaleDateString('en-IN', { weekday: 'short' });
}

function todayStr() {
  return new Date().toISOString().split('T')[0];
}

function fmtDur(mins) {
  return `${Math.floor(mins / 60)}h ${mins % 60}m`;
}

function generateBasePrice(from, to) {
  const hash = (from + to).split('').reduce((a, c, i) => a + c.charCodeAt(0) * (i + 1), 0);
  return 2200 + (hash % 9500);
}

function buildPriceMap(from, to, depDate, flexRange, cabin) {
  const base = generateBasePrice(from, to);
  const mul  = CABIN_MUL[cabin] || 1;
  const map  = {};
  const range = parseInt(flexRange) || 5;

  for (let i = -(range + 1); i <= range + 3; i++) {
    const d   = dateOffset(depDate, i);
    const dow = new Date(d + 'T12:00:00').getDay();
    const seed = (parseInt(d.replace(/-/g, '')) % 99991) + from.charCodeAt(0) * 13 + to.charCodeAt(0) * 7;
    const rand = seededRand(seed);
    const noise = rand();
    let factor = 1.0;
    if (dow === 0 || dow === 5)      factor += 0.20 + noise * 0.12;
    else if (dow === 6)              factor += 0.15 + noise * 0.08;
    else if (dow === 2 || dow === 3) factor -= 0.16 + noise * 0.06;
    else                             factor += (noise - 0.5) * 0.14;
    map[d] = Math.round((base * mul * factor) / 50) * 50;
  }
  return map;
}

function generateFlights(from, to, date, cabin, count = 8) {
  const base = generateBasePrice(from, to) * (CABIN_MUL[cabin] || 1);
  const seed = (parseInt(date.replace(/-/g, '')) % 99991) + from.charCodeAt(0) * 11 + to.charCodeAt(0) * 3;
  const rand = seededRand(seed);
  return Array.from({ length: count }, (_, i) => {
    const airline    = AIRLINES[Math.floor(rand() * AIRLINES.length)];
    const price      = Math.round(base * (0.82 + rand() * 0.36) / 100) * 100;
    const stops      = rand() < 0.42 ? 0 : rand() < 0.65 ? 1 : 2;
    const depHour    = 4 + Math.floor(rand() * 19);
    const depMin     = Math.floor(rand() * 4) * 15;
    const durMins    = Math.round((90 + rand() * 480) * (1 + stops * 0.38));
    const arr        = new Date(`2024-01-01T${String(depHour).padStart(2,'0')}:${String(depMin).padStart(2,'0')}`);
    arr.setMinutes(arr.getMinutes() + durMins);
    return {
      id: i,
      airline:    airline.name,
      code:       airline.code,
      color:      airline.color,
      lightColor: airline.light,
      price,
      stops,
      depTime:    `${String(depHour).padStart(2,'0')}:${String(depMin).padStart(2,'0')}`,
      arrTime:    `${String(arr.getHours()).padStart(2,'0')}:${String(arr.getMinutes()).padStart(2,'0')}`,
      durationMins: durMins,
      flightNo:   `${airline.code}${400 + i * 17}`,
      date,
    };
  }).sort((a, b) => a.price - b.price);
}

function analyzeRecommendations(priceMap, depDate) {
  const recos = [];
  const sel   = priceMap[depDate];
  if (!sel) return recos;
  const dates = Object.keys(priceMap).sort();

  // 1. Cheapest date
  let cheapestDate = depDate, cheapestPrice = sel;
  dates.forEach(d => { if (priceMap[d] < cheapestPrice) { cheapestPrice = priceMap[d]; cheapestDate = d; } });
  if (cheapestDate !== depDate) {
    const save = sel - cheapestPrice;
    const pct  = Math.round((save / sel) * 100);
    recos.push({ type: 'blue', emoji: '💡', headline: `Save ₹${save.toLocaleString('en-IN')} with a date shift`, detail: `Moving departure from ${fmtDate(depDate)} → ${fmtDate(cheapestDate)} (${dayName(cheapestDate)}) saves you ${pct}% on the same route.`, savings: `${pct}% cheaper` });
  }

  // 2. Mid-week pattern
  const midP  = dates.filter(d => [2,3,4].includes(new Date(d+'T12:00:00').getDay())).map(d => priceMap[d]);
  const wkndP = dates.filter(d => [0,5,6].includes(new Date(d+'T12:00:00').getDay())).map(d => priceMap[d]);
  if (midP.length && wkndP.length) {
    const avgMid  = Math.round(midP.reduce((a,b) => a+b,0) / midP.length);
    const avgWknd = Math.round(wkndP.reduce((a,b) => a+b,0) / wkndP.length);
    if (avgMid < avgWknd * 0.9) {
      const diff = Math.round(((avgWknd - avgMid) / avgWknd) * 100);
      recos.push({ type: 'green', emoji: '📅', headline: `Tue–Thu flights are ${diff}% cheaper on this route`, detail: `Mid-week average ₹${avgMid.toLocaleString('en-IN')} vs weekend ₹${avgWknd.toLocaleString('en-IN')}. Book Tuesday or Wednesday for best fares.`, savings: `${diff}% pattern` });
    }
  }

  // 3. Day before
  const dayBefore = dateOffset(depDate, -1);
  if (priceMap[dayBefore] && priceMap[dayBefore] < sel * 0.91) {
    const save = sel - priceMap[dayBefore];
    const pct  = Math.round((save / sel) * 100);
    recos.push({ type: 'amber', emoji: '⚡', headline: `Leaving a day earlier saves ₹${save.toLocaleString('en-IN')}`, detail: `${fmtDateFull(dayBefore)} is priced at ₹${priceMap[dayBefore].toLocaleString('en-IN')} — ${pct}% less than your chosen date.`, savings: `${pct}% off` });
  }

  // 4. Book-now alert
  const futureDates = dates.filter(d => d > depDate).slice(0, 3);
  if (futureDates.length >= 2) {
    const futureAvg = Math.round(futureDates.reduce((a,d) => a + priceMap[d], 0) / futureDates.length);
    if (futureAvg > sel * 1.1) {
      recos.push({ type: 'green', emoji: '🔥', headline: 'Your chosen date has one of the best prices', detail: `Prices after ${fmtDate(depDate)} trend ${Math.round(((futureAvg-sel)/sel)*100)}% higher. Book now before fares rise.`, savings: 'Book now' });
    }
  }
  return recos;
}

// ─────────────────────────────────────────────────────────────────────────────
// SEARCH FORM
// ─────────────────────────────────────────────────────────────────────────────

function SearchForm({ onSearch, loading }) {
  const [trip,  setTrip]  = useState('oneway');
  const [from,  setFrom]  = useState('BOM');
  const [to,    setTo]    = useState('DEL');
  const [dep,   setDep]   = useState(dateOffset(todayStr(), 14));
  const [ret,   setRet]   = useState(dateOffset(todayStr(), 21));
  const [pax,   setPax]   = useState(1);
  const [cabin, setCabin] = useState('economy');
  const [flex,  setFlex]  = useState(5);

  function swap() { setFrom(to); setTo(from); }

  function handleSearch() {
    if (from === to) { alert('Origin and destination cannot be the same!'); return; }
    onSearch({ from, to, dep, ret, pax: parseInt(pax), cabin, flex: parseInt(flex), trip });
  }

  const sel = {
    background: 'transparent', border: 'none', outline: 'none',
    color: '#fff', fontSize: 14, fontWeight: 500, width: '100%',
    fontFamily: 'inherit', cursor: 'pointer', appearance: 'none',
  };
  const inputWrap = {
    background: 'rgba(255,255,255,0.07)', border: '1px solid rgba(255,255,255,0.11)',
    borderRadius: 10, padding: '10px 14px', display: 'flex', alignItems: 'center', gap: 8,
  };
  const label = {
    fontSize: 10, fontWeight: 600, letterSpacing: '0.08em', textTransform: 'uppercase',
    color: 'rgba(255,255,255,0.38)', marginBottom: 5, display: 'block',
  };

  return (
    <div style={{ fontFamily: "'DM Sans', sans-serif" }}>
      {/* Trip tabs */}
      <div style={{ display: 'flex', gap: 8, marginBottom: 20 }}>
        {[['oneway','One-way'],['roundtrip','Round-trip'],['multicity','Multi-city']].map(([k,l]) => (
          <button key={k} onClick={() => setTrip(k)} style={{
            padding: '7px 16px', borderRadius: 40, fontSize: 12, fontWeight: 500,
            cursor: 'pointer', fontFamily: 'inherit', transition: 'all 0.15s',
            background: trip === k ? '#6c63ff' : 'transparent',
            border: trip === k ? 'none' : '1px solid rgba(255,255,255,0.15)',
            color: trip === k ? '#fff' : 'rgba(255,255,255,0.5)',
          }}>{l}</button>
        ))}
      </div>

      {/* From / Swap / To */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 36px 1fr', gap: 8, alignItems: 'end', marginBottom: 12 }}>
        <div>
          <span style={label}>From</span>
          <div style={inputWrap}>
            <select style={sel} value={from} onChange={e => setFrom(e.target.value)}>
              {AIRPORTS.map(a => <option key={a.code} value={a.code} style={{ background: '#1a1f35' }}>{a.flag} {a.city} ({a.code})</option>)}
            </select>
          </div>
        </div>
        <button onClick={swap} style={{
          width: 36, height: 36, borderRadius: '50%', marginBottom: 1,
          background: 'rgba(108,99,255,0.2)', border: '1px solid rgba(108,99,255,0.4)',
          cursor: 'pointer', color: '#a78bfa', fontSize: 16, display: 'flex',
          alignItems: 'center', justifyContent: 'center',
        }} title="Swap">⇄</button>
        <div>
          <span style={label}>To</span>
          <div style={inputWrap}>
            <select style={sel} value={to} onChange={e => setTo(e.target.value)}>
              {AIRPORTS.map(a => <option key={a.code} value={a.code} style={{ background: '#1a1f35' }}>{a.flag} {a.city} ({a.code})</option>)}
            </select>
          </div>
        </div>
      </div>

      {/* Dates */}
      <div style={{ display: 'grid', gridTemplateColumns: trip === 'oneway' ? '1fr' : '1fr 1fr', gap: 10, marginBottom: 12 }}>
        <div>
          <span style={label}>Departure</span>
          <div style={inputWrap}>
            <input type="date" style={{ ...sel, colorScheme: 'dark' }} value={dep} onChange={e => setDep(e.target.value)} />
          </div>
        </div>
        {trip !== 'oneway' && (
          <div>
            <span style={label}>Return</span>
            <div style={inputWrap}>
              <input type="date" style={{ ...sel, colorScheme: 'dark' }} value={ret} onChange={e => setRet(e.target.value)} />
            </div>
          </div>
        )}
      </div>

      {/* Pax / Cabin / Flex */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10, marginBottom: 16 }}>
        {[
          { lbl: 'Passengers', val: pax, set: setPax, opts: [1,2,3,4,5,6].map(n => [n, `${n} Adult${n>1?'s':''}`]) },
          { lbl: 'Cabin', val: cabin, set: setCabin, opts: [['economy','Economy'],['premium','Premium Eco'],['business','Business'],['first','First Class']] },
          { lbl: 'Flex Range', val: flex, set: setFlex, opts: [[3,'± 3 days'],[5,'± 5 days'],[7,'± 7 days']] },
        ].map(f => (
          <div key={f.lbl}>
            <span style={label}>{f.lbl}</span>
            <div style={inputWrap}>
              <select style={sel} value={f.val} onChange={e => f.set(e.target.value)}>
                {f.opts.map(([k,l]) => <option key={k} value={k} style={{ background: '#1a1f35' }}>{l}</option>)}
              </select>
            </div>
          </div>
        ))}
      </div>

      <button onClick={handleSearch} disabled={loading} style={{
        width: '100%', padding: 14, background: 'linear-gradient(135deg,#6c63ff,#a78bfa)',
        border: 'none', borderRadius: 12, color: '#fff', fontSize: 15, fontWeight: 600,
        cursor: loading ? 'not-allowed' : 'pointer', fontFamily: 'inherit',
        opacity: loading ? 0.65 : 1, transition: 'opacity 0.2s',
      }}>
        {loading ? 'Analyzing dates…' : '🔍  Search & Optimize Dates'}
      </button>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// FLIGHT CARD
// ─────────────────────────────────────────────────────────────────────────────

function FlightCard({ flight, index, pax }) {
  const best = index === 0;
  const [hov, setHov] = useState(false);
  return (
    <div
      onMouseEnter={() => setHov(true)}
      onMouseLeave={() => setHov(false)}
      style={{
        background: hov ? 'rgba(255,255,255,0.07)' : best ? 'rgba(108,99,255,0.08)' : 'rgba(255,255,255,0.04)',
        border: best ? '1px solid rgba(108,99,255,0.5)' : '1px solid rgba(255,255,255,0.08)',
        borderRadius: 14, padding: '16px 20px', marginBottom: 10,
        position: 'relative', transition: 'all 0.18s', cursor: 'pointer',
      }}
    >
      {best && (
        <div style={{
          position: 'absolute', top: -1, right: 16, background: '#6c63ff', color: '#fff',
          fontSize: 10, fontWeight: 700, padding: '3px 10px', borderRadius: '0 0 8px 8px', letterSpacing: '0.06em',
        }}>BEST PRICE</div>
      )}
      <div style={{ display: 'grid', gridTemplateColumns: '160px 1fr auto', alignItems: 'center', gap: 16 }}>
        {/* Airline */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{
            width: 38, height: 38, borderRadius: 10, background: flight.lightColor,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 11, fontWeight: 700, color: flight.color, flexShrink: 0,
          }}>{flight.code}</div>
          <div>
            <div style={{ fontSize: 13, fontWeight: 500, color: '#fff', lineHeight: 1.2 }}>{flight.airline}</div>
            <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.4)', marginTop: 2 }}>{flight.flightNo}</div>
          </div>
        </div>

        {/* Route */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{ textAlign: 'center', minWidth: 46 }}>
            <div style={{ fontSize: 18, fontWeight: 600, color: '#fff', lineHeight: 1 }}>{flight.depTime}</div>
          </div>
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 3 }}>
            <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.4)' }}>{fmtDur(flight.durationMins)}</div>
            <div style={{ width: '100%', height: 1, background: 'rgba(255,255,255,0.12)', position: 'relative' }}>
              <div style={{ position: 'absolute', left: 0, top: -3, width: 7, height: 7, borderRadius: '50%', background: '#6c63ff' }} />
              {flight.stops > 0 && <div style={{ position: 'absolute', left: '50%', top: -4, width: 9, height: 9, borderRadius: '50%', background: '#f59e0b', border: '2px solid #0a0e1a', transform: 'translateX(-50%)' }} />}
              <div style={{ position: 'absolute', right: 0, top: -3, width: 7, height: 7, borderRadius: '50%', background: '#6c63ff' }} />
            </div>
            <div style={{ fontSize: 10, color: flight.stops === 0 ? '#4ade80' : '#f59e0b' }}>
              {flight.stops === 0 ? 'Nonstop' : `${flight.stops} stop${flight.stops > 1 ? 's' : ''}`}
            </div>
          </div>
          <div style={{ textAlign: 'center', minWidth: 46 }}>
            <div style={{ fontSize: 18, fontWeight: 600, color: '#fff', lineHeight: 1 }}>{flight.arrTime}</div>
          </div>
        </div>

        {/* Price */}
        <div style={{ textAlign: 'right' }}>
          <div style={{ fontSize: 22, fontWeight: 600, color: best ? '#a78bfa' : '#fff', lineHeight: 1 }}>
            ₹{(flight.price * pax).toLocaleString('en-IN')}
          </div>
          {pax > 1 && <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.4)', marginTop: 3 }}>₹{flight.price.toLocaleString('en-IN')}/person</div>}
          <button style={{
            marginTop: 8, padding: '6px 14px',
            background: best ? '#6c63ff' : 'rgba(255,255,255,0.08)',
            border: 'none', borderRadius: 20, color: '#fff', fontSize: 12, fontWeight: 500,
            cursor: 'pointer', fontFamily: 'inherit',
          }}>Select →</button>
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// RECOMMENDATION BANNERS
// ─────────────────────────────────────────────────────────────────────────────

const RECO_COLORS = {
  blue:  { bg: 'rgba(99,102,241,0.12)',  border: 'rgba(99,102,241,0.35)',  badge: '#6366f1', text: '#c7d2fe' },
  green: { bg: 'rgba(74,222,128,0.08)',  border: 'rgba(74,222,128,0.3)',   badge: '#22c55e', text: '#bbf7d0' },
  amber: { bg: 'rgba(251,191,36,0.08)',  border: 'rgba(251,191,36,0.3)',   badge: '#f59e0b', text: '#fde68a' },
};

function RecommendationBanner({ recos }) {
  const [dismissed, setDismissed] = useState([]);
  const visible = recos.filter((_, i) => !dismissed.includes(i));
  if (!visible.length) return null;
  return (
    <div style={{ marginBottom: 20 }}>
      <div style={{ fontSize: 10, fontWeight: 600, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'rgba(255,255,255,0.35)', marginBottom: 10 }}>
        Smart Recommendations
      </div>
      {recos.map((r, i) => {
        if (dismissed.includes(i)) return null;
        const c = RECO_COLORS[r.type] || RECO_COLORS.blue;
        return (
          <div key={i} style={{ background: c.bg, border: `1px solid ${c.border}`, borderRadius: 12, padding: '13px 16px', marginBottom: 8 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, alignItems: 'flex-start' }}>
              <div style={{ display: 'flex', gap: 10 }}>
                <span style={{ fontSize: 18, lineHeight: 1.3, flexShrink: 0 }}>{r.emoji}</span>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <span style={{ fontSize: 13, fontWeight: 600, color: '#fff' }}>{r.headline}</span>
                    <span style={{ background: c.badge, color: '#fff', fontSize: 10, fontWeight: 700, padding: '2px 8px', borderRadius: 20 }}>{r.savings}</span>
                  </div>
                  <p style={{ fontSize: 12, color: c.text, margin: '4px 0 0', lineHeight: 1.5 }}>{r.detail}</p>
                </div>
              </div>
              <button onClick={() => setDismissed(d => [...d, i])} style={{ background: 'none', border: 'none', color: 'rgba(255,255,255,0.3)', cursor: 'pointer', fontSize: 18, lineHeight: 1, padding: 2, flexShrink: 0 }}>×</button>
            </div>
          </div>
        );
      })}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// PRICE CALENDAR
// ─────────────────────────────────────────────────────────────────────────────

const DAYS = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];

function priceColor(norm) {
  if (norm < 0.33) return { bg: `rgba(74,222,128,${0.15 + norm * 0.3})`,  text: '#4ade80' };
  if (norm < 0.66) return { bg: `rgba(251,191,36,${0.12 + norm * 0.2})`,  text: '#fbbf24' };
  return              { bg: `rgba(239,68,68,${0.12 + norm * 0.2})`,        text: '#f87171' };
}

function PriceCalendar({ priceMap, selectedDate, onSelectDate }) {
  const dates   = Object.keys(priceMap).sort();
  const prices  = dates.map(d => priceMap[d]);
  const minP    = Math.min(...prices), maxP = Math.max(...prices);
  const firstDow = new Date(dates[0] + 'T12:00:00').getDay();
  const cheapest = dates.reduce((a,b) => priceMap[a] < priceMap[b] ? a : b);
  const priciest = dates.reduce((a,b) => priceMap[a] > priceMap[b] ? a : b);

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
        <div style={{ fontSize: 10, fontWeight: 600, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'rgba(255,255,255,0.35)' }}>Price Calendar</div>
        <div style={{ display: 'flex', gap: 12, fontSize: 11, color: 'rgba(255,255,255,0.4)' }}>
          <span style={{ color: '#4ade80' }}>● Cheap</span>
          <span style={{ color: '#fbbf24' }}>● Mid</span>
          <span style={{ color: '#f87171' }}>● Pricey</span>
        </div>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7,1fr)', gap: 3, marginBottom: 3 }}>
        {DAYS.map(d => <div key={d} style={{ textAlign: 'center', fontSize: 10, color: 'rgba(255,255,255,0.3)', fontWeight: 600, padding: '3px 0' }}>{d}</div>)}
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7,1fr)', gap: 3 }}>
        {Array.from({ length: firstDow }, (_, i) => <div key={`e${i}`} />)}
        {dates.map(d => {
          const p       = priceMap[d];
          const norm    = maxP === minP ? 0.5 : (p - minP) / (maxP - minP);
          const col     = priceColor(norm);
          const isSelected = d === selectedDate;
          const isCheapest = d === cheapest;
          const dayNum  = new Date(d + 'T12:00:00').getDate();
          return (
            <div key={d} onClick={() => onSelectDate(d)} title={`${fmtDate(d)}: ₹${p.toLocaleString('en-IN')}`}
              style={{
                background: isSelected ? 'rgba(108,99,255,0.4)' : col.bg,
                border: isSelected ? '1.5px solid #6c63ff' : isCheapest ? '1.5px solid #4ade80' : '1px solid rgba(255,255,255,0.06)',
                borderRadius: 8, padding: '6px 3px', textAlign: 'center', cursor: 'pointer', transition: 'transform 0.1s',
              }}
              onMouseEnter={e => e.currentTarget.style.transform = 'scale(1.06)'}
              onMouseLeave={e => e.currentTarget.style.transform = 'scale(1)'}
            >
              <div style={{ fontSize: 12, fontWeight: 600, color: '#fff', lineHeight: 1 }}>{dayNum}</div>
              <div style={{ fontSize: 9, color: isSelected ? '#c7d2fe' : col.text, marginTop: 2 }}>
                ₹{p >= 10000 ? Math.round(p/1000)+'k' : p}
              </div>
              {isCheapest && <div style={{ fontSize: 8, color: '#4ade80', marginTop: 1, fontWeight: 700 }}>BEST</div>}
            </div>
          );
        })}
      </div>
      <div style={{ display: 'flex', gap: 20, marginTop: 12, fontSize: 12, color: 'rgba(255,255,255,0.4)', flexWrap: 'wrap' }}>
        <span>Cheapest: <b style={{ color: '#4ade80' }}>{fmtDate(cheapest)} (₹{priceMap[cheapest].toLocaleString('en-IN')})</b></span>
        <span>Priciest: <b style={{ color: '#f87171' }}>{fmtDate(priciest)} (₹{priceMap[priciest].toLocaleString('en-IN')})</b></span>
      </div>
      <p style={{ fontSize: 11, color: 'rgba(255,255,255,0.3)', marginTop: 10 }}>👆 Click any date to view flights for that day</p>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// PRICE TREND CHART
// ─────────────────────────────────────────────────────────────────────────────

function CustomTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div style={{ background: '#1a1f35', border: '1px solid rgba(108,99,255,0.4)', borderRadius: 8, padding: '8px 12px' }}>
      <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.5)', marginBottom: 2 }}>{label}</div>
      <div style={{ fontSize: 15, fontWeight: 600, color: '#a78bfa' }}>₹{payload[0].value.toLocaleString('en-IN')}</div>
    </div>
  );
}

function PriceTrendChart({ priceMap, selectedDate }) {
  const dates  = Object.keys(priceMap).sort();
  const minP   = Math.min(...dates.map(d => priceMap[d]));
  const data   = dates.map(d => ({ label: fmtDate(d) + ' ' + dayName(d), price: priceMap[d], date: d }));

  return (
    <div>
      <div style={{ fontSize: 10, fontWeight: 600, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'rgba(255,255,255,0.35)', marginBottom: 12 }}>
        Price Trend
      </div>
      <ResponsiveContainer width="100%" height={210}>
        <BarChart data={data} margin={{ top: 4, right: 4, bottom: 4, left: 4 }}>
          <XAxis dataKey="label" tick={{ fill: 'rgba(255,255,255,0.3)', fontSize: 9 }} tickLine={false} axisLine={false} interval={0} angle={-40} textAnchor="end" height={52} />
          <YAxis tick={{ fill: 'rgba(255,255,255,0.3)', fontSize: 9 }} tickLine={false} axisLine={false} tickFormatter={v => '₹' + Math.round(v/1000) + 'k'} width={42} />
          <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(255,255,255,0.04)' }} />
          <Bar dataKey="price" radius={[4,4,0,0]}>
            {data.map((entry, i) => (
              <Cell key={i} fill={entry.date === selectedDate ? '#6c63ff' : entry.price === minP ? '#4ade80' : 'rgba(108,99,255,0.35)'} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
      <div style={{ display: 'flex', gap: 16, fontSize: 11, color: 'rgba(255,255,255,0.35)', marginTop: 4 }}>
        <span><span style={{ color: '#6c63ff' }}>■</span> Your date</span>
        <span><span style={{ color: '#4ade80' }}>■</span> Cheapest</span>
        <span><span style={{ color: 'rgba(108,99,255,0.35)' }}>■</span> Other dates</span>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// MAIN APP
// ─────────────────────────────────────────────────────────────────────────────

const SORT_OPTIONS = [
  { key: 'cheapest', label: 'Cheapest' },
  { key: 'fastest',  label: 'Fastest'  },
  { key: 'best',     label: 'Best value'},
];

function sortFlights(flights, sort) {
  if (sort === 'cheapest') return [...flights].sort((a,b) => a.price - b.price);
  if (sort === 'fastest')  return [...flights].sort((a,b) => a.durationMins - b.durationMins);
  return [...flights].sort((a,b) => (a.price/1000 + a.durationMins/60) - (b.price/1000 + b.durationMins/60));
}

export default function App() {
  const [loading,     setLoading]     = useState(false);
  const [results,     setResults]     = useState(null);
  const [activeTab,   setActiveTab]   = useState('Flights');
  const [sort,        setSort]        = useState('cheapest');
  const [stopFilter,  setStopFilter]  = useState('all');
  const [searchMeta,  setSearchMeta]  = useState(null);

  async function handleSearch(params) {
    setLoading(true);
    setResults(null);
    setSearchMeta(params);
    await new Promise(r => setTimeout(r, 1500));
    const priceMap = buildPriceMap(params.from, params.to, params.dep, params.flex, params.cabin);
    const flights  = generateFlights(params.from, params.to, params.dep, params.cabin, 8);
    const recos    = analyzeRecommendations(priceMap, params.dep);
    setResults({ priceMap, flights, recos, params });
    setActiveTab('Flights');
    setLoading(false);
  }

  function handleCalendarDateSelect(date) {
    if (!results) return;
    const { params } = results;
    const flights = generateFlights(params.from, params.to, date, params.cabin, 8);
    const recos   = analyzeRecommendations(results.priceMap, date);
    setResults(r => ({ ...r, flights, recos, params: { ...r.params, dep: date } }));
    setActiveTab('Flights');
  }

  const fromA = AIRPORTS.find(a => a.code === searchMeta?.from);
  const toA   = AIRPORTS.find(a => a.code === searchMeta?.to);

  const displayedFlights = results
    ? sortFlights(
        results.flights.filter(f =>
          stopFilter === 'nonstop' ? f.stops === 0 :
          stopFilter === '1stop'   ? f.stops <= 1  : true
        ),
        sort
      )
    : [];

  const selPrice  = results ? (results.priceMap[results.params.dep] || 0) : 0;
  const minPrice  = results ? Math.min(...Object.values(results.priceMap)) : 0;
  const potSaving = selPrice - minPrice;

  const panelStyle = {
    background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)',
    borderRadius: 14, padding: 20,
  };

  const tabStyle = (active) => ({
    padding: '8px 16px', background: 'none', border: 'none',
    borderBottom: active ? '2px solid #6c63ff' : '2px solid transparent',
    color: active ? '#a78bfa' : 'rgba(255,255,255,0.4)',
    fontSize: 13, fontWeight: 500, cursor: 'pointer',
    fontFamily: 'inherit', transition: 'color 0.15s', marginBottom: -1,
  });

  const pillStyle = (active) => ({
    padding: '5px 13px', borderRadius: 20, fontSize: 12, cursor: 'pointer',
    fontFamily: 'inherit', transition: 'all 0.15s',
    background: active ? '#6c63ff' : 'rgba(255,255,255,0.07)',
    border: active ? 'none' : '1px solid rgba(255,255,255,0.1)',
    color: '#fff',
  });

  return (
    <div style={{
      minHeight: '100vh',
      background: 'radial-gradient(ellipse at 20% 10%, rgba(108,99,255,0.18) 0%, transparent 50%), radial-gradient(ellipse at 80% 80%, rgba(167,139,250,0.12) 0%, transparent 50%), #0a0e1a',
      fontFamily: "'DM Sans', sans-serif",
      color: '#fff',
      padding: '0 0 80px',
    }}>
      {/* Header */}
      <header style={{ padding: '28px 32px 0', maxWidth: 1100, margin: '0 auto' }}>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 10 }}>
          <span style={{ fontSize: 26, fontFamily: "'Instrument Serif', serif", fontStyle: 'italic', color: '#a78bfa' }}>✈ SkySmart</span>
          <span style={{ fontSize: 12, color: 'rgba(255,255,255,0.3)', letterSpacing: '0.06em' }}>— find smarter, fly cheaper</span>
        </div>
      </header>

      <main style={{ maxWidth: 1100, margin: '0 auto', padding: '24px 32px' }}>
        <div style={{ display: 'grid', gridTemplateColumns: '370px 1fr', gap: 24, alignItems: 'start' }}>

          {/* LEFT – Search panel */}
          <div style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.09)', borderRadius: 20, padding: 24, position: 'sticky', top: 24 }}>
            <div style={{ fontSize: 16, fontWeight: 600, marginBottom: 20 }}>Search Flights</div>
            <SearchForm onSearch={handleSearch} loading={loading} />
          </div>

          {/* RIGHT – Results */}
          <div>
            {/* Empty state */}
            {!results && !loading && (
              <div style={{ textAlign: 'center', paddingTop: 70 }}>
                <div style={{ fontSize: 64, marginBottom: 16 }}>✈️</div>
                <h1 style={{ fontFamily: "'Instrument Serif', serif", fontStyle: 'italic', fontSize: 34, fontWeight: 400, color: '#fff', marginBottom: 10 }}>Find your cheapest flight</h1>
                <p style={{ fontSize: 15, color: 'rgba(255,255,255,0.4)', maxWidth: 360, margin: '0 auto' }}>Our smart engine scans ±7 days of prices and tells you exactly when to fly to save the most money.</p>
                <div style={{ display: 'flex', justifyContent: 'center', gap: 10, marginTop: 28, flexWrap: 'wrap' }}>
                  {['Date optimization','Pattern detection','Price heatmap','Trend charts'].map(f => (
                    <span key={f} style={{ fontSize: 12, color: 'rgba(255,255,255,0.5)', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 20, padding: '6px 14px' }}>✓ {f}</span>
                  ))}
                </div>
              </div>
            )}

            {/* Loading */}
            {loading && (
              <div style={{ textAlign: 'center', paddingTop: 90 }}>
                <div style={{ width: 52, height: 52, borderRadius: '50%', border: '3px solid rgba(108,99,255,0.2)', borderTop: '3px solid #6c63ff', margin: '0 auto 20px', animation: 'spin 0.8s linear infinite' }} />
                <div style={{ fontSize: 14, color: 'rgba(255,255,255,0.5)' }}>Analyzing {searchMeta?.flex * 2 + 1 || 11} date combinations…</div>
                <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.3)', marginTop: 6 }}>Detecting price patterns &amp; best alternatives</div>
                <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
              </div>
            )}

            {/* Results */}
            {results && !loading && (
              <>
                {/* Route + stat cards */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16, flexWrap: 'wrap' }}>
                  <span style={{ fontSize: 20, fontWeight: 600 }}>{fromA?.city}</span>
                  <span style={{ fontSize: 14, color: 'rgba(255,255,255,0.3)' }}>✈</span>
                  <span style={{ fontSize: 20, fontWeight: 600 }}>{toA?.city}</span>
                  <span style={{ fontSize: 13, color: 'rgba(255,255,255,0.4)' }}>· {fmtDate(results.params.dep)}</span>
                  <span style={{ fontSize: 11, background: 'rgba(108,99,255,0.2)', color: '#a78bfa', border: '1px solid rgba(108,99,255,0.3)', borderRadius: 20, padding: '2px 10px' }}>
                    {results.flights.length} flights
                  </span>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10, marginBottom: 20 }}>
                  {[
                    { label: 'Your date price',  val: `₹${selPrice.toLocaleString('en-IN')}`,                          color: '#fff'    },
                    { label: 'Cheapest nearby',   val: `₹${minPrice.toLocaleString('en-IN')}`,                          color: '#4ade80' },
                    { label: 'Potential saving',  val: potSaving > 0 ? `₹${potSaving.toLocaleString('en-IN')}` : '—',  color: '#a78bfa' },
                  ].map(c => (
                    <div key={c.label} style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 12, padding: '12px 16px' }}>
                      <div style={{ fontSize: 10, color: 'rgba(255,255,255,0.4)', marginBottom: 5, fontWeight: 600, letterSpacing: '0.06em', textTransform: 'uppercase' }}>{c.label}</div>
                      <div style={{ fontSize: 20, fontWeight: 600, color: c.color }}>{c.val}</div>
                    </div>
                  ))}
                </div>

                <RecommendationBanner recos={results.recos} />

                {/* Tabs */}
                <div style={{ display: 'flex', borderBottom: '1px solid rgba(255,255,255,0.08)', marginBottom: 18, gap: 4 }}>
                  {['Flights','Price Calendar','Trend Chart'].map(t => (
                    <button key={t} onClick={() => setActiveTab(t)} style={tabStyle(activeTab === t)}>{t}</button>
                  ))}
                </div>

                {/* Flights tab */}
                {activeTab === 'Flights' && (
                  <>
                    <div style={{ display: 'flex', gap: 8, marginBottom: 14, flexWrap: 'wrap', alignItems: 'center' }}>
                      <span style={{ fontSize: 11, color: 'rgba(255,255,255,0.35)' }}>Sort:</span>
                      {SORT_OPTIONS.map(o => <button key={o.key} onClick={() => setSort(o.key)} style={pillStyle(sort === o.key)}>{o.label}</button>)}
                      <span style={{ fontSize: 11, color: 'rgba(255,255,255,0.35)', marginLeft: 8 }}>Stops:</span>
                      {[['all','Any'],['nonstop','Nonstop'],['1stop','≤1 stop']].map(([k,l]) => (
                        <button key={k} onClick={() => setStopFilter(k)} style={pillStyle(stopFilter === k)}>{l}</button>
                      ))}
                    </div>
                    {displayedFlights.length === 0
                      ? <div style={{ textAlign: 'center', padding: 40, color: 'rgba(255,255,255,0.4)' }}>No flights match this filter.</div>
                      : displayedFlights.map((f, i) => <FlightCard key={f.id} flight={f} index={i} pax={results.params.pax} />)
                    }
                  </>
                )}

                {/* Calendar tab */}
                {activeTab === 'Price Calendar' && (
                  <div style={panelStyle}>
                    <PriceCalendar priceMap={results.priceMap} selectedDate={results.params.dep} onSelectDate={handleCalendarDateSelect} />
                  </div>
                )}

                {/* Trend tab */}
                {activeTab === 'Trend Chart' && (
                  <div style={panelStyle}>
                    <PriceTrendChart priceMap={results.priceMap} selectedDate={results.params.dep} />
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
