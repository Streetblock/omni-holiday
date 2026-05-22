class KorschenbroichProvider {
    constructor(year) {
        this.year = year;
    }

    getHolidays() {
        const easter = UniversalHolidayLib.Utils.getWesternEaster(this.year);
        const ungesPengsteDate = UniversalHolidayLib.Utils.addDays(easter, 49);
        return [{
            name: 'Unges Pengste',
            date: ungesPengsteDate,
            category: 'Lokal (Korschenbroich)',
            isLegal: false,
            isSilent: false,
            description: 'Traditionelles Schützenfest in Korschenbroich'
        }];
    }
}

class HolidayCalendar {
    constructor() {
        this.yearSelect = document.getElementById('year-select');
        this.monthContainer = document.getElementById('holidays-container');
        this.listContainer = document.getElementById('holidays-list');
        this.nextHolidayContainer = document.getElementById('next-holiday');
        this.footnotesContainer = document.getElementById('footnotes');
        this.emptyState = document.getElementById('empty-state');

        this.viewMonthBtn = document.getElementById('view-month');
        this.viewListBtn = document.getElementById('view-list');
        this.monthNav = document.getElementById('month-nav');
        this.monthPrevBtn = document.getElementById('month-prev');
        this.monthNextBtn = document.getElementById('month-next');
        this.monthLabel = document.getElementById('month-label');

        this.dayModal = document.getElementById('day-modal');
        this.dayModalTitle = document.getElementById('day-modal-title');
        this.dayModalContent = document.getElementById('day-modal-content');
        this.dayModalClose = document.getElementById('day-modal-close');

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

        const now = new Date();
        this.viewMode = 'month';
        this.currentMonthIndex = now.getMonth();
        this.cachedFilteredHolidays = [];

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
        const filterElements = [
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

        filterElements.forEach((el) => el.addEventListener('change', () => {
            if (el === this.yearSelect) {
                const now = new Date();
                const selectedYear = parseInt(this.yearSelect.value, 10);
                this.currentMonthIndex = selectedYear === now.getFullYear() ? now.getMonth() : 0;
            }
            this.render();
        }));

        this.viewMonthBtn.addEventListener('click', () => {
            this.viewMode = 'month';
            this.renderViewMode();
        });

        this.viewListBtn.addEventListener('click', () => {
            this.viewMode = 'list';
            this.renderViewMode();
        });

        this.monthPrevBtn.addEventListener('click', () => {
            this.currentMonthIndex = (this.currentMonthIndex + 11) % 12;
            this.renderCalendarOnly();
        });

        this.monthNextBtn.addEventListener('click', () => {
            this.currentMonthIndex = (this.currentMonthIndex + 1) % 12;
            this.renderCalendarOnly();
        });

        this.dayModalClose.addEventListener('click', () => this.closeDayModal());
        this.dayModal.addEventListener('click', (e) => {
            if (e.target === this.dayModal) this.closeDayModal();
        });
    }

    getFilteredHolidays(year) {
        const libHolidays = UniversalHolidayLib.getHolidays(year);
        const localHolidays = new KorschenbroichProvider(year).getHolidays();
        const allHolidays = [...libHolidays, ...localHolidays];

        return allHolidays
            .filter((h) => {
                const category = h.category || '';
                const scope = h.scope || '';
                const isLegalOrTrading = h.isLegal || h.isTradingHoliday || scope === 'Bundesweit' || scope === 'Regional' || scope.includes('Lokal');

                let categoryActive = false;
                if (this.filterLegal.checked && isLegalOrTrading) categoryActive = true;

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

                if (h.isFasting && (h.fastingLevel || 0) === 2) {
                    return this.filterMinorFasting.checked;
                }

                return true;
            })
            .sort((a, b) => a.date - b.date);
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

    getHolidayTone(h) {
        const category = h.category || '';
        const scope = h.scope || '';
        if (h.isLegal || scope.includes('Bundesweit')) return { dot: 'bg-indigo-500', text: 'text-indigo-700' };
        if (category.includes('Jüdisch')) return { dot: 'bg-purple-500', text: 'text-purple-700' };
        if (category.includes('Islamisch')) return { dot: 'bg-emerald-500', text: 'text-emerald-700' };
        if (category.includes('Iranisch')) return { dot: 'bg-amber-500', text: 'text-amber-700' };
        if (category.includes('Orthodox')) return { dot: 'bg-cyan-500', text: 'text-cyan-700' };
        if (category.includes('Christlich')) return { dot: 'bg-blue-500', text: 'text-blue-700' };
        if (category.includes('Kulturell') || category.includes('Lokal')) return { dot: 'bg-pink-500', text: 'text-pink-700' };
        return { dot: 'bg-gray-400', text: 'text-gray-700' };
    }

    renderNextHoliday(holidays, selectedYear) {
        const now = new Date();
        const todayUtc = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
        const next = holidays.find((h) => h.date >= todayUtc);

        if (!next) {
            this.nextHolidayContainer.innerHTML = `<div class="card p-4 border border-gray-200"><p class="text-sm text-gray-500">Kein zukünftiger Feiertag mehr im Jahr ${selectedYear} für die aktuelle Auswahl.</p></div>`;
            return;
        }

        const sameDay = holidays.filter((h) => h.date.toISOString().slice(0, 10) === next.date.toISOString().slice(0, 10));
        const names = sameDay.map((h) => h.name).join(', ');
        const msPerDay = 24 * 60 * 60 * 1000;
        const daysUntil = Math.round((next.date - todayUtc) / msPerDay);
        const daysLabel = daysUntil === 0 ? 'heute' : (daysUntil === 1 ? 'in 1 Tag' : `in ${daysUntil} Tagen`);

        this.nextHolidayContainer.innerHTML = `
            <div class="card p-5 border-l-4 border-emerald-500 fade-in">
                <p class="text-xs font-semibold uppercase tracking-wide text-emerald-700 mb-2">Nächster Feiertag</p>
                <h3 class="text-lg font-bold text-gray-900">${next.date.toLocaleDateString('de-DE')} · ${names}</h3>
                <p class="text-sm text-gray-500 mt-1">${sameDay.length > 1 ? `${sameDay.length} Feiertage am selben Tag` : '1 Feiertag'} · ${daysLabel}</p>
            </div>
        `;
    }

    openDayModal(dateKey, items) {
        const d = items[0].date;
        this.dayModalTitle.textContent = `${d.toLocaleDateString('de-DE')} · ${items.length} Feiertag${items.length > 1 ? 'e' : ''}`;
        this.dayModalContent.innerHTML = items.map((h) => {
            const badge = h.scope || h.category || 'Feiertag';
            const tone = this.getHolidayTone(h);
            return `
                <div class="p-3 rounded-lg border border-gray-100 bg-gray-50">
                    <div class="font-semibold ${tone.text} flex items-center gap-2">
                        <span class="inline-block w-2 h-2 rounded-full ${tone.dot}"></span>
                        ${h.name}
                    </div>
                    <div class="text-xs text-gray-500 mt-1">${badge}${h.states ? ` · ${h.states}` : ''}</div>
                </div>
            `;
        }).join('');

        this.dayModal.classList.remove('hidden');
        this.dayModal.classList.add('flex');
    }

    closeDayModal() {
        this.dayModal.classList.add('hidden');
        this.dayModal.classList.remove('flex');
    }

    renderMonthGrid(year, monthIndex, byDay) {
        this.monthLabel.textContent = `${this.monthNames[monthIndex]} ${year}`;

        const first = new Date(Date.UTC(year, monthIndex, 1));
        const daysInMonth = new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate();
        const firstOffset = (first.getUTCDay() + 6) % 7;
        const now = new Date();
        const todayYear = now.getUTCFullYear();
        const todayMonth = now.getUTCMonth();
        const todayDay = now.getUTCDate();

        let cells = '';
        for (let i = 0; i < firstOffset; i++) {
            cells += '<div class="min-h-[92px] p-2 rounded-lg bg-gray-50/60 border border-transparent"></div>';
        }

        for (let day = 1; day <= daysInMonth; day++) {
            const dateKey = new Date(Date.UTC(year, monthIndex, day)).toISOString().slice(0, 10);
            const items = byDay.get(dateKey) || [];
            const isToday = year === todayYear && monthIndex === todayMonth && day === todayDay;
            const previewItems = items.slice(0, 2).map((h) => {
                const tone = this.getHolidayTone(h);
                return `
                    <div class="truncate text-[10px] leading-4 ${tone.text} flex items-center gap-1">
                        <span class="inline-block w-1.5 h-1.5 rounded-full ${tone.dot}"></span>
                        <span class="truncate">${h.name}</span>
                    </div>
                `;
            }).join('');
            const more = items.length > 2 ? `<div class="text-[10px] text-gray-400">+${items.length - 2} weitere</div>` : '';
            const hasHoliday = items.length > 0;
            const holidayClass = hasHoliday ? 'border-indigo-200 bg-indigo-50/50 cursor-pointer hover:bg-indigo-100/60' : 'border-gray-200 bg-white';
            const todayClass = isToday ? 'ring-2 ring-emerald-500 border-emerald-300 bg-emerald-50/70' : '';

            cells += `
                <button ${hasHoliday ? `data-date="${dateKey}"` : ''} class="min-h-[96px] p-2.5 rounded-lg border ${holidayClass} ${todayClass} overflow-hidden text-left transition-colors" ${hasHoliday ? '' : 'type="button" disabled'}>
                    <div class="flex items-center justify-between mb-1">
                        <span class="text-xs font-bold ${isToday ? 'text-emerald-700' : (hasHoliday ? 'text-indigo-700' : 'text-gray-700')}">${day}${isToday ? ' · Heute' : ''}</span>
                        ${hasHoliday ? `<span class="text-[10px] px-1.5 py-0.5 rounded-full bg-indigo-100 text-indigo-700 font-semibold">${items.length}</span>` : ''}
                    </div>
                    <div>${previewItems}${more}</div>
                </button>
            `;
        }

        this.monthContainer.innerHTML = `
            <div class="card p-4 fade-in">
                <div class="grid grid-cols-7 gap-1 mb-2 rounded-lg bg-gray-100 p-1">
                    ${this.weekdayHeaders.map((d) => `<div class="text-center text-[11px] font-bold text-gray-700 py-1.5 uppercase tracking-wide">${d}</div>`).join('')}
                </div>
                <div class="grid grid-cols-7 gap-1">${cells}</div>
            </div>
        `;

        this.monthContainer.querySelectorAll('button[data-date]').forEach((btn) => {
            btn.addEventListener('click', () => {
                const key = btn.getAttribute('data-date');
                const items = byDay.get(key) || [];
                if (items.length) this.openDayModal(key, items);
            });
        });
    }

    renderList(holidays) {
        this.listContainer.innerHTML = holidays.map((h) => {
            const tone = this.getHolidayTone(h);
            return `
            <div class="card flex items-start justify-between p-4 fade-in">
                <div>
                    <div class="font-semibold ${tone.text} flex items-center gap-2">
                        <span class="inline-block w-2 h-2 rounded-full ${tone.dot}"></span>
                        ${h.name}
                    </div>
                    <div class="text-sm text-gray-500">${h.date.toLocaleDateString('de-DE')} · ${h.scope || h.category || 'Feiertag'}</div>
                </div>
                ${h.states ? `<div class="text-xs text-gray-400">${h.states}</div>` : ''}
            </div>
        `;
        }).join('');
    }

    renderViewMode() {
        const isMonth = this.viewMode === 'month';
        this.viewMonthBtn.className = `px-4 py-2 text-sm font-semibold ${isMonth ? 'bg-indigo-600 text-white' : 'bg-white text-gray-600'}`;
        this.viewListBtn.className = `px-4 py-2 text-sm font-semibold ${!isMonth ? 'bg-indigo-600 text-white' : 'bg-white text-gray-600'}`;

        this.monthNav.classList.toggle('hidden', !isMonth);
        this.monthContainer.classList.toggle('hidden', !isMonth);
        this.listContainer.classList.toggle('hidden', isMonth);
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
                if (footnoteDefinitions[key]) notesHtml += `<p class="mb-1.5 leading-relaxed text-xs">${footnoteDefinitions[key]}</p>`;
            });
        }

        this.footnotesContainer.classList.remove('hidden');
        this.footnotesContainer.innerHTML = `
            <div class="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <div>
                    <h4 class="font-bold text-gray-900 mb-3 text-sm">Abkürzungen der Bundesländer</h4>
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

    renderCalendarOnly() {
        const year = parseInt(this.yearSelect.value, 10);
        const byDay = this.groupByDay(this.cachedFilteredHolidays);
        this.renderMonthGrid(year, this.currentMonthIndex, byDay);
        this.renderViewMode();
    }

    render() {
        const year = parseInt(this.yearSelect.value, 10);
        const filteredHolidays = this.getFilteredHolidays(year);
        this.cachedFilteredHolidays = filteredHolidays;

        this.monthContainer.innerHTML = '';
        this.listContainer.innerHTML = '';
        this.nextHolidayContainer.innerHTML = '';
        this.footnotesContainer.innerHTML = '';

        if (filteredHolidays.length === 0) {
            this.emptyState.classList.remove('hidden');
            this.footnotesContainer.classList.add('hidden');
            this.renderViewMode();
            return;
        }

        this.emptyState.classList.add('hidden');
        this.renderNextHoliday(filteredHolidays, year);

        const byDay = this.groupByDay(filteredHolidays);
        this.renderMonthGrid(year, this.currentMonthIndex, byDay);
        this.renderList(filteredHolidays);
        this.renderViewMode();
        this.renderFootnotes(filteredHolidays);
    }
}

document.addEventListener('DOMContentLoaded', () => {
    new HolidayCalendar();
});
