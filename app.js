class KorschenbroichProvider {
    constructor(year) {
        this.year = year;
    }

    getHolidays() {
        const easter = UniversalHolidayLib.Utils.getWesternEaster(this.year);
        const ungesPengsteDate = UniversalHolidayLib.Utils.addDays(easter, 48);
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
        this.mobileFilterToggle = document.getElementById('mobile-filter-toggle');
        this.mobileFilterToggleIcon = document.getElementById('mobile-filter-toggle-icon');
        this.filterPanel = document.getElementById('filter-panel');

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
        this.mobileFiltersOpen = false;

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

        this.monthPrevBtn.addEventListener('click', () => this.moveMonth(-1));
        this.monthNextBtn.addEventListener('click', () => this.moveMonth(1));

        this.dayModal.addEventListener('close', () => {
            if (this.modalTrigger && this.modalTrigger.isConnected) this.modalTrigger.focus();
        });
        this.dayModalClose.addEventListener('click', () => this.closeDayModal());
        this.dayModal.addEventListener('click', (e) => {
            if (e.target === this.dayModal) {
                const bounds = this.dayModal.getBoundingClientRect();
                if (e.clientX < bounds.left || e.clientX > bounds.right || e.clientY < bounds.top || e.clientY > bounds.bottom) this.closeDayModal();
            }
        });

        if (this.mobileFilterToggle) {
            this.mobileFilterToggle.addEventListener('click', () => {
                this.mobileFiltersOpen = !this.mobileFiltersOpen;
                this.updateMobileFilterState();
            });
        }
    }

    moveMonth(offset) {
        const month = this.currentMonthIndex + offset;
        const year = Number(this.yearSelect.value) + Math.floor(month / 12);
        if (year < 1 || year > 9999) return;
        this.currentMonthIndex = ((month % 12) + 12) % 12;
        if (![...this.yearSelect.options].some(option => Number(option.value) === year)) {
            const option = document.createElement('option');
            option.value = String(year);
            option.textContent = String(year);
            const next = [...this.yearSelect.options].find(item => Number(item.value) > year);
            this.yearSelect.add(option, next || null);
        }
        this.yearSelect.value = String(year);
        this.render();
    }

    formatDate(date) {
        return date.toLocaleDateString('de-DE', { timeZone: 'UTC' });
    }

    getTimingNote(holiday) {
        if (holiday.startsPreviousEvening) {
            const eve = UniversalHolidayLib.Utils.addDays(holiday.date, -1);
            return 'Beginn: ' + this.formatDate(eve) + ' abends; angezeigt ist der folgende Kalendertag.';
        }
        if (holiday.category === 'Jüdisch' && holiday.isFasting) return 'Fasten von Tagesanbruch bis zum Abend.';
        if (holiday.calendarModel === 'islamic-civil') return 'Tabellarisch berechnet; örtliche Festlegung kann abweichen.';
        return '';
    }

    updateMobileFilterState() {
        if (!this.filterPanel || !this.mobileFilterToggle) return;
        const isDesktop = window.matchMedia('(min-width: 768px)').matches;
        this.mobileFilterToggle.setAttribute('aria-expanded', String(isDesktop || this.mobileFiltersOpen));

        if (isDesktop) {
            this.filterPanel.classList.remove('hidden');
            this.mobileFilterToggle.classList.add('hidden');
            return;
        }

        this.mobileFilterToggle.classList.remove('hidden');
        this.filterPanel.classList.toggle('hidden', !this.mobileFiltersOpen);
        const label = this.mobileFiltersOpen ? 'Filter ausblenden' : 'Filter anzeigen';
        this.mobileFilterToggle.querySelector('span').textContent = label;
        if (this.mobileFilterToggleIcon) this.mobileFilterToggleIcon.textContent = this.mobileFiltersOpen ? '−' : '+';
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

                const isGeneralChristian = [
                    'aschermittwoch', 'karfreitag', 'ostersonntag', 'ostermontag', 'christi_himmelfahrt',
                    'pfingstsonntag', 'pfingstmontag', 'advent_1', 'advent_2', 'advent_3', 'advent_4',
                    'nikolaus', 'heiligabend', '1_weihnachtstag', '2_weihnachtstag'
                ].includes(h.key);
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
        if (h.name === 'Unges Pengste') return { dot: 'bg-green-800', text: 'text-green-900' };
        if (h.isLegal || scope.includes('Bundesweit')) return { dot: 'bg-indigo-500', text: 'text-indigo-700' };
        if (category.includes('Jüdisch')) return { dot: 'bg-purple-500', text: 'text-purple-700' };
        if (category.includes('Islamisch')) return { dot: 'bg-emerald-500', text: 'text-emerald-700' };
        if (category.includes('Iranisch')) return { dot: 'bg-amber-500', text: 'text-amber-700' };
        if (category.includes('Orthodox')) return { dot: 'bg-cyan-500', text: 'text-cyan-700' };
        if (category.includes('Christlich')) return { dot: 'bg-blue-500', text: 'text-blue-700' };
        if (category.includes('Kulturell') || category.includes('Lokal')) return { dot: 'bg-pink-500', text: 'text-pink-700' };
        return { dot: 'bg-gray-400', text: 'text-gray-700' };
    }

    getNextHolidayTheme(items) {
        // If multiple holidays fall on the same day, keep the strong green summary fallback.
        if (items.length > 1) {
            return {
                border: 'border-emerald-500',
                heading: 'text-emerald-700'
            };
        }

        const tone = this.getHolidayTone(items[0]);
        const toneMap = {
            'bg-indigo-500': { border: 'border-indigo-500', heading: 'text-indigo-700' },
            'bg-purple-500': { border: 'border-purple-500', heading: 'text-purple-700' },
            'bg-emerald-500': { border: 'border-emerald-500', heading: 'text-emerald-700' },
            'bg-amber-500': { border: 'border-amber-500', heading: 'text-amber-700' },
            'bg-cyan-500': { border: 'border-cyan-500', heading: 'text-cyan-700' },
            'bg-blue-500': { border: 'border-blue-500', heading: 'text-blue-700' },
            'bg-pink-500': { border: 'border-pink-500', heading: 'text-pink-700' },
            'bg-green-800': { border: 'border-green-800', heading: 'text-green-900' }
        };

        return toneMap[tone.dot] || { border: 'border-emerald-500', heading: 'text-emerald-700' };
    }

    getListBadgeMeta(h) {
        const category = h.category || '';
        const scope = h.scope || '';
        const isUngesPengste = h.name === 'Unges Pengste';
        const catholicKeys = ['heilige_drei_koenige', 'fronleichnam', 'mariae_himmelfahrt', 'allerheiligen'];
        const protestantKeys = ['reformationstag', 'buss_und_bettag', 'totensonntag'];

        let badgeText = h.scope || h.category || 'Feiertag';
        if (h.isLegal) badgeText = h.scope || 'Gesetzlich';
        if (!h.isLegal) {
            if (isUngesPengste) badgeText = 'Lokal (Unges Pengste)';
            else if (category.includes('Kulturell') || category.includes('Lokal')) badgeText = 'Kulturell';
            else if (category.includes('Orthodox')) badgeText = 'Orthodox';
            else if (category.includes('Jüdisch')) badgeText = 'Jüdisch';
            else if (category.includes('Islamisch')) badgeText = 'Islamisch';
            else if (category.includes('Iranisch')) badgeText = 'Iranisch';
            else if (category.includes('Christlich') && catholicKeys.includes(h.key)) badgeText = 'Katholisch';
            else if (category.includes('Christlich') && protestantKeys.includes(h.key)) badgeText = 'Evangelisch';
            else if (category.includes('Christlich')) badgeText = 'Christlich';
        }

        let typeClass = 'bg-gray-100 text-gray-600';
        let borderClass = 'border-transparent';
        let iconColor = 'bg-gray-50 text-gray-500 border-gray-200';

        if (h.isLegal || scope.includes('Bundesweit')) {
            borderClass = 'border-indigo-500';
            typeClass = 'bg-indigo-100/70 text-indigo-700 font-medium';
            iconColor = 'bg-indigo-50 text-indigo-600 border-indigo-100';
        } else if (isUngesPengste) {
            borderClass = 'border-green-800';
            typeClass = 'bg-green-100 text-green-900 font-medium';
            iconColor = 'bg-green-50 text-green-900 border-green-200';
        } else if (category.includes('Jüdisch')) {
            typeClass = 'bg-purple-100/70 text-purple-700';
            iconColor = 'bg-purple-50 text-purple-600 border-purple-100';
        } else if (category.includes('Islamisch')) {
            typeClass = 'bg-emerald-100/70 text-emerald-700';
            iconColor = 'bg-emerald-50 text-emerald-600 border-emerald-100';
        } else if (category.includes('Iranisch')) {
            typeClass = 'bg-amber-100/70 text-amber-700';
            iconColor = 'bg-amber-50 text-amber-600 border-amber-100';
        } else if (category.includes('Orthodox')) {
            typeClass = 'bg-cyan-100/70 text-cyan-700';
            iconColor = 'bg-cyan-50 text-cyan-600 border-cyan-100';
        } else if (category.includes('Christlich')) {
            typeClass = 'bg-blue-100/70 text-blue-700';
            iconColor = 'bg-blue-50 text-blue-600 border-blue-100';
        } else if (category.includes('Kulturell') || category.includes('Lokal')) {
            typeClass = 'bg-pink-100/70 text-pink-700';
            iconColor = 'bg-pink-50 text-pink-600 border-pink-100';
        }

        return { badgeText, typeClass, borderClass, iconColor };
    }

    renderNextHoliday(holidays, selectedYear) {
        const now = new Date();
        const todayUtc = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
        const next = holidays.find((h) => h.date >= todayUtc);

        if (!next) {
            this.nextHolidayContainer.innerHTML = `<div class="card p-4 border border-gray-200"><p class="text-sm text-gray-500">Kein weiterer Termin im Jahr ${selectedYear} für die aktuelle Auswahl.</p></div>`;
            return;
        }

        const sameDay = holidays.filter((h) => h.date.toISOString().slice(0, 10) === next.date.toISOString().slice(0, 10));
        const names = sameDay.map((h) => h.name).join(', ');
        const msPerDay = 24 * 60 * 60 * 1000;
        const daysUntil = Math.round((next.date - todayUtc) / msPerDay);
        const daysLabel = daysUntil === 0 ? 'heute' : (daysUntil === 1 ? 'in 1 Tag' : `in ${daysUntil} Tagen`);
        const theme = this.getNextHolidayTheme(sameDay);

        this.nextHolidayContainer.innerHTML = `
            <div class="card p-5 border-l-4 ${theme.border} fade-in">
                <p class="text-xs font-semibold uppercase tracking-wide ${theme.heading} mb-2">Nächster Termin</p>
                <h3 class="text-lg font-bold text-gray-900">${this.formatDate(next.date)} · ${names}</h3>
                <p class="text-sm text-gray-500 mt-1">${sameDay.length > 1 ? `${sameDay.length} Einträge am selben Tag · ` : ''}${daysLabel}</p>
            </div>
        `;
    }

    openDayModal(dateKey, items) {
        this.modalTrigger = document.activeElement;
        const d = items[0].date;
        this.dayModalTitle.textContent = `${this.formatDate(d)} · ${items.length} ${items.length === 1 ? 'Eintrag' : 'Einträge'}`;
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
                    <p class="text-xs text-gray-600 mt-2">${this.getTimingNote(h)}</p>
                </div>
            `;
        }).join('');

        this.dayModal.showModal();
    }

    closeDayModal() {
        this.dayModal.close();
    }

    renderMonthGrid(year, monthIndex, byDay) {
        this.monthLabel.textContent = `${this.monthNames[monthIndex]} ${year}`;

        const first = new Date(Date.UTC(year, monthIndex, 1));
        const daysInMonth = new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate();
        const firstOffset = (first.getUTCDay() + 6) % 7;
        const now = new Date();
        const todayYear = now.getFullYear();
        const todayMonth = now.getMonth();
        const todayDay = now.getDate();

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
        const dayNames = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'];
        const monthShort = ['Jan', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez'];

        this.listContainer.innerHTML = holidays.map((h) => {
            const { badgeText, typeClass, borderClass, iconColor } = this.getListBadgeMeta(h);
            const day = h.date.getUTCDate();
            const dayName = dayNames[h.date.getUTCDay()];
            const monthLabel = monthShort[h.date.getUTCMonth()].toUpperCase();
            const footnote = h.footnote ? ` <span class="text-indigo-600 font-bold tracking-widest">${h.footnote}</span>` : '';
            const fastingBadge = h.isFasting
                ? `<span class="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-red-100 text-red-800 ml-2 shadow-sm">FASTEN ${h.fastingLevel === 2 ? '(Klein)' : ''}</span>`
                : '';

            return `
            <div class="card flex flex-col sm:flex-row items-start sm:items-center justify-between p-5 border-l-4 ${borderClass} fade-in">
                <div class="flex items-center w-full">
                    <div class="flex flex-col items-center justify-center w-14 h-14 rounded-xl mr-5 border flex-shrink-0 ${iconColor}">
                        <span class="text-xl font-bold">${day}</span>
                        <span class="text-[10px] uppercase font-bold tracking-wider">${monthLabel}</span>
                    </div>
                    <div>
                        <h3 class="font-bold text-gray-800 text-lg leading-tight">${h.name}${footnote} ${fastingBadge}</h3>
                        <p class="text-sm text-gray-500 mt-1 font-medium">
                            ${dayName}, ${this.formatDate(h.date)}
                            ${h.states ? `<span class="hidden sm:inline mx-1 text-gray-300">|</span> <span class="text-xs text-gray-400 font-normal">${h.states}</span>` : ''}
                        </p>
                        <p class="text-xs text-gray-600 mt-1">${this.getTimingNote(h)}</p>
                    </div>
                </div>
                <div class="mt-3 sm:mt-0 sm:ml-4 flex-shrink-0 self-end sm:self-center">
                    <span class="inline-block px-3 py-1 rounded-full text-xs font-medium ${typeClass}">${badgeText}</span>
                </div>
            </div>
            `;
        }).join('');
    }

    renderViewMode() {
        const isMonth = this.viewMode === 'month';
        this.viewMonthBtn.className = `px-4 py-2 text-sm font-semibold transition-colors ${isMonth ? 'bg-indigo-600 text-white' : 'bg-white text-gray-600 hover:bg-gray-50'}`;
        this.viewListBtn.className = `px-4 py-2 text-sm font-semibold transition-colors ${!isMonth ? 'bg-indigo-600 text-white' : 'bg-white text-gray-600 hover:bg-gray-50'}`;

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
        this.updateMobileFilterState();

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
            this.renderMonthGrid(year, this.currentMonthIndex, new Map());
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
