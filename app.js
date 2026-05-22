// Lokaler Provider für Korschenbroich (Bleibt erhalten)
class KorschenbroichProvider {
    constructor(year) {
        this.year = year;
    }

    getHolidays() {
        const easter = UniversalHolidayLib.Utils.getWesternEaster(this.year);
        const ungesPengsteDate = UniversalHolidayLib.Utils.addDays(easter, 49);
        return [
            {
                name: 'Unges Pengste',
                date: ungesPengsteDate,
                category: 'Lokal (Korschenbroich)',
                isLegal: false,
                isSilent: false,
                description: 'Traditionelles Schützenfest in Korschenbroich'
            }
        ];
    }
}

class HolidayCalendar {
    constructor() {
        this.yearSelect = document.getElementById('year-select');
        this.container = document.getElementById('holidays-container');
        this.nextHolidayContainer = document.getElementById('next-holiday');
        this.footnotesContainer = document.getElementById('footnotes');
        this.emptyState = document.getElementById('empty-state');

        this.filterLegal = document.getElementById('filter-legal');
        this.filterCath = document.getElementById('filter-catholic');
        this.filterProt = document.getElementById('filter-protestant');
        this.filterOrth = document.getElementById('filter-orthodox');
        this.filterJew = document.getElementById('filter-jewish');
        this.filterIslam = document.getElementById('filter-islamic');
        this.filterIranian = document.getElementById('filter-iranian');
        this.filterCult = document.getElementById('filter-cultural');
        this.filterMinorFasting = document.getElementById('filter-minor-fasting');

        this.monthNames = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
        this.weekdayHeaders = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];

        this.init();
    }

    init() {
        this.populateYearSelect();
        this.bindEvents();
        this.render();
    }

    populateYearSelect() {
        const currentYear = new Date().getFullYear();
        for (let year = currentYear - 5; year <= currentYear + 10; year++) {
            const option = document.createElement('option');
            option.value = year;
            option.textContent = year;
            if (year === currentYear) option.selected = true;
            this.yearSelect.appendChild(option);
        }
    }

    bindEvents() {
        const elements = [
            this.yearSelect,
            this.filterLegal,
            this.filterCath,
            this.filterProt,
            this.filterOrth,
            this.filterJew,
            this.filterIslam,
            this.filterIranian,
            this.filterCult,
            this.filterMinorFasting
        ];
        elements.forEach((el) => el.addEventListener('change', () => this.render()));
    }

    getFilteredHolidays(year) {
        const libHolidays = UniversalHolidayLib.getHolidays(year);
        const localHolidays = new KorschenbroichProvider(year).getHolidays();
        const allHolidays = [...libHolidays, ...localHolidays];

        const filtered = allHolidays.filter((h) => {
            const category = h.category || '';
            const scope = h.scope || '';

            const isLegalOrTrading = h.isLegal || h.isTradingHoliday || scope === 'Bundesweit' || scope === 'Regional' || scope.includes('Lokal');

            let categoryActive = false;

            if (this.filterLegal.checked && isLegalOrTrading) {
                categoryActive = true;
            }

            const isGeneralChristian = ['karfreitag', 'ostersonntag', 'ostermontag', 'christi_himmelfahrt', 'pfingstsonntag', 'pfingstmontag', 'heiligabend', '1_weihnachtstag', '2_weihnachtstag', 'nikolaus'].includes(h.key);
            const isCatholicSpecific = ['heilige_drei_koenige', 'fronleichnam', 'mariae_himmelfahrt', 'allerheiligen'].includes(h.key);
            const isProtestantSpecific = ['reformationstag', 'buss_und_bettag', 'totensonntag'].includes(h.key);

            if (this.filterCath.checked && category === 'Christlich' && (isGeneralChristian || isCatholicSpecific)) categoryActive = true;
            if (this.filterProt.checked && category === 'Christlich' && (isGeneralChristian || isProtestantSpecific)) categoryActive = true;
            if (this.filterOrth.checked && category.includes('Orthodox')) categoryActive = true;
            if (this.filterJew.checked && category.includes('Jüdisch')) categoryActive = true;
            if (this.filterIslam.checked && category.includes('Islamisch')) categoryActive = true;
            if (this.filterIranian.checked && category.includes('Iranisch')) categoryActive = true;
            if (this.filterCult.checked && (category.includes('Kulturell') || category.includes('Lokal') || (category === 'Staatlich' && !h.isLegal))) categoryActive = true;

            if (!categoryActive) return false;

            if (h.isFasting) {
                const level = h.fastingLevel || 0;
                if (level === 2) return this.filterMinorFasting.checked;
            }

            return true;
        });

        return filtered.sort((a, b) => a.date - b.date);
    }

    groupByDay(holidays) {
        const byDay = new Map();
        holidays.forEach((h) => {
            const key = h.date.toISOString().slice(0, 10);
            if (!byDay.has(key)) byDay.set(key, []);
            byDay.get(key).push(h);
        });
        return byDay;
    }

    renderNextHoliday(holidays, selectedYear) {
        const now = new Date();
        const todayUtc = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));

        const next = holidays.find((h) => h.date >= todayUtc);

        if (!next) {
            this.nextHolidayContainer.innerHTML = `
                <div class="card p-4 border border-gray-200">
                    <p class="text-sm text-gray-500">Kein zukünftiger Feiertag mehr im Jahr ${selectedYear} für die aktuelle Auswahl.</p>
                </div>
            `;
            return;
        }

        const sameDay = holidays.filter((h) => h.date.toISOString().slice(0, 10) === next.date.toISOString().slice(0, 10));
        const names = sameDay.map((h) => h.name).join(', ');

        this.nextHolidayContainer.innerHTML = `
            <div class="card p-5 border-l-4 border-emerald-500 fade-in">
                <p class="text-xs font-semibold uppercase tracking-wide text-emerald-700 mb-2">Nächster Feiertag</p>
                <h3 class="text-lg font-bold text-gray-900">${next.date.toLocaleDateString('de-DE')} · ${names}</h3>
                <p class="text-sm text-gray-500 mt-1">${sameDay.length > 1 ? `${sameDay.length} Feiertage am selben Tag` : '1 Feiertag'}</p>
            </div>
        `;
    }

    renderMonthGrid(year, monthIndex, byDay) {
        const first = new Date(Date.UTC(year, monthIndex, 1));
        const daysInMonth = new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate();

        // Convert JS Sunday=0..Saturday=6 to Monday-first offset 0..6
        const firstOffset = (first.getUTCDay() + 6) % 7;

        let cells = '';
        for (let i = 0; i < firstOffset; i++) {
            cells += '<div class="min-h-[92px] p-2 rounded-lg bg-gray-50/60 border border-transparent"></div>';
        }

        for (let day = 1; day <= daysInMonth; day++) {
            const dateKey = new Date(Date.UTC(year, monthIndex, day)).toISOString().slice(0, 10);
            const items = byDay.get(dateKey) || [];

            const previewItems = items.slice(0, 2).map((h) => `<div class="truncate text-[10px] leading-4 text-gray-600">• ${h.name}</div>`).join('');
            const more = items.length > 2 ? `<div class="text-[10px] text-gray-400">+${items.length - 2} weitere</div>` : '';

            const hasHoliday = items.length > 0;
            const holidayClass = hasHoliday ? 'border-indigo-200 bg-indigo-50/40' : 'border-gray-100 bg-white';

            cells += `
                <div class="min-h-[92px] p-2 rounded-lg border ${holidayClass} overflow-hidden">
                    <div class="flex items-center justify-between mb-1">
                        <span class="text-xs font-bold ${hasHoliday ? 'text-indigo-700' : 'text-gray-700'}">${day}</span>
                        ${hasHoliday ? `<span class="text-[10px] px-1.5 py-0.5 rounded-full bg-indigo-100 text-indigo-700 font-semibold">${items.length}</span>` : ''}
                    </div>
                    <div>${previewItems}${more}</div>
                </div>
            `;
        }

        return `
            <div class="card p-4 fade-in">
                <h3 class="text-base font-bold text-gray-800 mb-3">${this.monthNames[monthIndex]} ${year}</h3>
                <div class="grid grid-cols-7 gap-1 mb-1">
                    ${this.weekdayHeaders.map((d) => `<div class="text-center text-[11px] font-semibold text-gray-400 py-1">${d}</div>`).join('')}
                </div>
                <div class="grid grid-cols-7 gap-1">
                    ${cells}
                </div>
            </div>
        `;
    }

    renderFootnotes(holidays) {
        const activeFootnotes = new Set();
        holidays.forEach((h) => {
            if (!h.footnote) return;
            h.footnote.split(' ').forEach((f) => {
                if (f.trim()) activeFootnotes.add(f.trim());
            });
        });

        const footnoteDefinitions = {
            '*': '<strong>*In Sachsen:</strong> Nur in bestimmten katholisch geprägten Gemeinden des sorbischen Siedlungsgebietes.',
            '**': '<strong>**In Thüringen:</strong> Nur in bestimmten Gemeinden im Landkreis Eichsfeld sowie Teilen des Unstrut-Hainich-Kreises und des Wartburgkreises.',
            '***': '<strong>***In Bayern:</strong> Nur in Gemeinden mit überwiegend katholischer Bevölkerung.'
        };

        let notesHtml = '';
        if (activeFootnotes.size > 0) {
            notesHtml += '<h5 class="font-bold text-gray-800 mt-4 mb-2 text-xs uppercase tracking-wider">Besonderheiten bei regionalen Feiertagen</h5>';
            [...activeFootnotes].sort().forEach((key) => {
                if (footnoteDefinitions[key]) {
                    notesHtml += `<p class="mb-1.5 leading-relaxed text-xs">${footnoteDefinitions[key]}</p>`;
                }
            });
        }

        this.footnotesContainer.classList.remove('hidden');
        this.footnotesContainer.innerHTML = `
            <div class="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <div>
                    <h4 class="font-bold text-gray-900 mb-3 flex items-center text-sm">
                        <svg class="w-4 h-4 mr-2 text-indigo-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
                        Abkürzungen der Bundesländer
                    </h4>
                    <div class="text-xs text-gray-600 leading-6 bg-white bg-opacity-60 rounded-lg p-3 border border-blue-100">
                        <span class="font-bold text-gray-800">BW:</span> Baden-Württemberg,
                        <span class="font-bold text-gray-800">BY:</span> Bayern,
                        <span class="font-bold text-gray-800">BE:</span> Berlin,
                        <span class="font-bold text-gray-800">BB:</span> Brandenburg,
                        <span class="font-bold text-gray-800">HB:</span> Bremen,
                        <span class="font-bold text-gray-800">HH:</span> Hamburg,
                        <span class="font-bold text-gray-800">HE:</span> Hessen,
                        <span class="font-bold text-gray-800">MV:</span> Mecklenburg-Vorpommern,
                        <span class="font-bold text-gray-800">NI:</span> Niedersachsen,
                        <span class="font-bold text-gray-800">NW:</span> Nordrhein-Westfalen,
                        <span class="font-bold text-gray-800">RP:</span> Rheinland-Pfalz,
                        <span class="font-bold text-gray-800">SL:</span> Saarland,
                        <span class="font-bold text-gray-800">SN:</span> Sachsen,
                        <span class="font-bold text-gray-800">ST:</span> Sachsen-Anhalt,
                        <span class="font-bold text-gray-800">SH:</span> Schleswig-Holstein,
                        <span class="font-bold text-gray-800">TH:</span> Thüringen
                    </div>
                </div>
                <div>
                    <h4 class="font-bold text-gray-900 mb-3 text-sm">Wichtige Hinweise</h4>
                    <div class="text-xs text-gray-600">
                        <p class="mb-3 italic">Entscheidend bei gesetzlichen Feiertagen ist der Arbeitsort, nicht der Wohnort der Arbeitnehmer*innen.</p>
                        ${notesHtml}
                    </div>
                </div>
            </div>
        `;
    }

    render() {
        const year = parseInt(this.yearSelect.value, 10);
        const filteredHolidays = this.getFilteredHolidays(year);

        this.container.innerHTML = '';
        this.nextHolidayContainer.innerHTML = '';
        this.footnotesContainer.innerHTML = '';

        if (filteredHolidays.length === 0) {
            this.emptyState.classList.remove('hidden');
            this.footnotesContainer.classList.add('hidden');
            return;
        }

        this.emptyState.classList.add('hidden');

        this.renderNextHoliday(filteredHolidays, year);

        const byDay = this.groupByDay(filteredHolidays);
        let monthCards = '';
        for (let monthIndex = 0; monthIndex < 12; monthIndex++) {
            monthCards += this.renderMonthGrid(year, monthIndex, byDay);
        }
        this.container.innerHTML = monthCards;

        this.renderFootnotes(filteredHolidays);
    }
}

document.addEventListener('DOMContentLoaded', () => {
    new HolidayCalendar();
});


