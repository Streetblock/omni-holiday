import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

globalThis.window = {};
await import('../libs/bootstrap.js');
const lib = window.UniversalHolidayLib;
const iso = date => date.toISOString().slice(0, 10);
const holidays = (year, key) => lib.getHolidays(year).filter(h => h.key === key);

test('Both Ramadan beginnings in 2030 are retained, with the calculation model', () => {
  const dates = holidays(2030, 'ramadan_beginn');
  assert.deepEqual(dates.map(h => iso(h.date)), ['2030-01-06', '2030-12-26']);
  assert.ok(dates.every(h => h.calendarModel === 'islamic-civil'));
  assert.equal(iso(lib.Islamic.findDateInGregorianYear(2030, 9, 1)), '2030-01-06');
});

test('Esther uses Adar II in leap years and Thursday when the nominal date is Saturday', () => {
  for (const [year, date] of [[2024,'2024-03-21'], [2026,'2026-03-02'], [2027,'2027-03-22'], [2028,'2028-03-09']]) {
    assert.deepEqual(holidays(year,'fasten_esther').map(h => iso(h.date)), [date]);
    assert.equal(holidays(year,'fasten_esther')[0].startsPreviousEvening, false);
  }
});

test('Jewish festivals use civil dates and explicitly identify their preceding evening', () => {
  for (const [key, date] of [['pessach_1','2026-04-02'], ['rosch_ha_schana_1','2026-09-12'], ['jom_kippur','2026-09-21']]) {
    const [event] = holidays(2026,key);
    assert.equal(iso(event.date), date);
    assert.equal(event.startsPreviousEvening, true);
  }
});

test('Holiday providers stay in the selected Gregorian year, 1900–2100', () => {
  for(let year=1900;year<=2100;year++) {
    const events=lib.getHolidays(year);
    assert.ok(events.every(h => h.date.getUTCFullYear() === year), String(year));
    const ids=events.map(h=>h.key+':'+iso(h.date));
    assert.equal(new Set(ids).size,ids.length, String(year));
  }
});

test('Easter exception years and dependent holidays are corrected', () => {
  for (const [year, date] of [[1954,'1954-04-18'],[1981,'1981-04-19'],[2049,'2049-04-18'],[2076,'2076-04-19']]) {
    assert.equal(iso(lib.Utils.getWesternEaster(year)), date);
  }
  assert.equal(iso(holidays(2049,'karfreitag')[0].date), '2049-04-16');
  // https://www.oca.org/fs/paschal-cycle
  for (const [year,date] of [[2026,'2026-04-12'],[2027,'2027-05-02'],[2028,'2028-04-16'],[2029,'2029-04-08'],[2030,'2030-04-28']]) {
    assert.equal(iso(lib.Utils.getOrthodoxEaster(year)), date);
  }
  // Julian Easter is 2100-04-18; the offset is 14 days in this century.
  assert.equal(iso(lib.Utils.getOrthodoxEaster(2100)), '2100-05-02');
});

test('Advent includes the four Sundays before Christmas Day', () => {
  for (const [year, dates] of [
    [2022, ['11-27', '12-04', '12-11', '12-18']],
    [2023, ['12-03', '12-10', '12-17', '12-24']],
    [2026, ['11-29', '12-06', '12-13', '12-20']],
  ]) {
    const adventSundays = lib.getHolidays(year).filter(h => h.key.startsWith('advent_'));
    assert.deepEqual(adventSundays.map(h => iso(h.date)), dates.map(date => `${year}-${date}`));
    assert.ok(adventSundays.every(h => h.category === 'Christlich' && !h.isLegal && !h.isTradingHoliday));
    assert.deepEqual(holidays(year, 'nikolaus').map(h => iso(h.date)), [`${year}-12-06`]);
  }
});

function createUi() {
  const context={Date,Map,Set,document:{addEventListener(){},createElement(){return {}}},window:{},UniversalHolidayLib:lib};
  vm.createContext(context);
  vm.runInContext(readFileSync(new URL('../app.js',import.meta.url),'utf8')+'\nthis.Calendar=HolidayCalendar;', context);
  const ui=Object.create(context.Calendar.prototype);
  for(const name of ['filterLegal','filterCath','filterProt','filterOrth','filterJew','filterIslam','filterIranian','filterCult','filterMinorFasting']) ui[name]={checked:false};
  return ui;
}

test('Both church filters keep Advent and Nikolaus visible together on December 6', () => {
  const ui = createUi();
  for (const filter of ['filterCath', 'filterProt']) {
    ui[filter].checked = true;
    const filtered = ui.getFilteredHolidays(2026);
    assert.equal(filtered.filter(h => h.key.startsWith('advent_')).length, 4);
    assert.deepEqual(Array.from(ui.groupByDay(filtered).get('2026-12-06'), h => h.name), ['2. Advent', 'Nikolaus']);
    ui[filter].checked = false;
  }

  ui.filterLegal.checked = true;
  assert.ok(!ui.getFilteredHolidays(2026).some(h => h.key === 'nikolaus' || h.key.startsWith('advent_')));
});

test('Ash Wednesday is reachable through Christian filters and respects the minor-fast switch', () => {
  const ui=createUi();
  ui.filterCath.checked=true;
  ui.filterMinorFasting.checked=true;
  assert.equal(iso(ui.getFilteredHolidays(2026).find(h=>h.key==='aschermittwoch').date), '2026-02-18');
  ui.filterMinorFasting.checked=false;
  assert.ok(!ui.getFilteredHolidays(2026).some(h=>h.key==='aschermittwoch'));
  ui.filterMinorFasting.checked=true;
  ui.filterCath.checked=false;
  ui.filterProt.checked=true;
  assert.ok(ui.getFilteredHolidays(2026).some(h=>h.key==='aschermittwoch'));
});

test('Month navigation crosses both year boundaries and extends the year options', () => {
  const ui=createUi();
  ui.yearSelect={value:'2030', options:[{value:'2030'}],add(option,before){this.options.splice(before?this.options.indexOf(before):this.options.length,0,option)}};
  ui.currentMonthIndex=0;
  let renders=0;
  ui.render=()=>renders++;
  ui.moveMonth(-1);
  assert.equal(ui.yearSelect.value,'2029');
  assert.equal(ui.currentMonthIndex,11);
  ui.moveMonth(1);
  assert.equal(ui.yearSelect.value,'2030');
  assert.equal(ui.currentMonthIndex,0);
  ui.currentMonthIndex=11;
  ui.moveMonth(1);
  assert.equal(ui.yearSelect.value,'2031');
  assert.equal(ui.currentMonthIndex,0);
  assert.equal(renders,3);
});

test('Civil date labels and evening notes are independent of the host timezone', () => {
  const ui=createUi();
  const before=process.env.TZ;
  try {
    for(const tz of ['America/New_York','Europe/Berlin','Pacific/Kiritimati']) {
      process.env.TZ=tz;
      ui.listContainer={};
      ui.renderList([{name:'Neujahr',date:new Date('2026-01-01T00:00:00Z'),category:'Staatlich'}]);
      assert.match(ui.listContainer.innerHTML,/Do, 1\.1\.2026/);
      assert.match(ui.getTimingNote(holidays(2026,'jom_kippur')[0]),/20\.9\.2026 abends/);
    }
  } finally {if(before===undefined)delete process.env.TZ;else process.env.TZ=before;}
});
