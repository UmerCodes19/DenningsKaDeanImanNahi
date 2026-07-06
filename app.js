// ═══════════════════════════════════════════════════════
// Uni Guide — App Engine (Dynamic Folder Scanning Edition)
// ═══════════════════════════════════════════════════════

document.addEventListener("DOMContentLoaded", () => {
    if (typeof UNIVERSITY_DATA === 'undefined') {
        console.error("UNIVERSITY_DATA not loaded.");
        return;
    }

    // ─── State ──────────────────────────────────────
    let preferences = { discipline: "", budget: "", commute: "", vibe: "" };
    let chatStep = 1;
    let searchQuery = "";
    let currentSort = "vibe-desc";
    let calendarFilter = "all";
    let activeScreen = 0;
    
    // Carousel State
    let currentCardIndex = 0;
    let filteredData = [];

    // ─── DOM ────────────────────────────────────────
    const chatThread = document.getElementById("chat-thread");
    const chatPromptsArea = document.getElementById("chat-prompts-area");
    const carouselTrack = document.getElementById("carousel-track");
    const carouselCounter = document.getElementById("carousel-counter");
    const carouselDotsContainer = document.getElementById("carousel-dots");
    const carouselPrev = document.getElementById("carousel-prev");
    const carouselNext = document.getElementById("carousel-next");
    const deadlinesList = document.getElementById("deadlines-list");
    const searchInput = document.getElementById("search-input");
    const sortSelect = document.getElementById("sort-select");
    const prefTagsCloud = document.getElementById("pref-tags-cloud");
    const alertsContainer = document.getElementById("sidebar-alerts-container");
    const btnDownloadPDF = document.getElementById("btn-download-pdf");
    const tabItems = document.querySelectorAll(".tab-item");
    const screens = document.querySelectorAll(".screen");

    // ─── Chat Script (No Emojis) ────────────────────
    const chatScript = {
        1: {
            botMsg: "Suno Amna, pehle to gehra saans lo. Dennings waalon ne jo kiya hai, woh bilkul ghatiya aur non-professional tha. Par hum in ki wajah se haar nahi manein ge. Gap year ka ab koi sawal nahi — hum mil kar solid backup nikaaltay hain. Tum kis field ki taraf dekhna chahti ho?",
            prompts: [
                { text: "Local Law LLB", value: "law-local" },
                { text: "British Law UoL", value: "law-british" },
                { text: "Business and HR", value: "business" },
                { text: "Media and Comms", value: "media" },
                { text: "Computing and Tech", value: "cs" }
            ]
        },
        2: {
            botMsg: "Samajh aa gayi. Ab budget ki baat — per semester kitni fee tak manage ho sakti hai? Tension mat lo, sab options dikhain ge.",
            prompts: [
                { text: "50k se kam", value: "low" },
                { text: "100k - 250k", value: "mid" },
                { text: "300k - 500k", value: "high" },
                { text: "Sab dikhao", value: "all" }
            ]
        },
        3: {
            botMsg: "Acha. Karachi ki traffic insaan ko thaka deti hai — daily kitna travel karna theek rahe ga?",
            prompts: [
                { text: "Sirf Clifton / DHA", value: "clifton" },
                { text: "Central Areas", value: "central" },
                { text: "Kahin bhi chalega", value: "all" }
            ]
        },
        4: {
            botMsg: "Last cheez — kaisa mahaul pasand hai? High-pressure competitive ya balanced chill?",
            prompts: [
                { text: "Competitive", value: "intense" },
                { text: "Balanced and Chill", value: "chill" }
            ]
        },
        5: {
            botMsg: "Done! Tumhari preferences ke mutabiq options ready hain. Options tab par jao ya neeche tap karo.",
            prompts: [
                { text: "Options dikhao", value: "go-hub" },
                { text: "Dobara shuru karein", value: "restart" }
            ]
        }
    };

    // ─── Init ───────────────────────────────────────
    init();

    function init() {
        initTheme();
        initChecklist();
        setupControls();
        setupCalendarFilters();
        setupPDFDownloader();
        setupNavigation();
        setupCarouselControls();
        runChatStep(1);
        applyControls();
        generateDeadlines();
    }

    // ─── Navigation ─────────────────────────────────
    function setupNavigation() {
        tabItems.forEach(tab => {
            tab.addEventListener("click", () => {
                const target = parseInt(tab.getAttribute("data-screen"));
                switchScreen(target);
            });
        });
    }

    function switchScreen(index) {
        activeScreen = index;

        screens.forEach((screen, i) => {
            if (i === index) {
                screen.classList.add("active");
            } else {
                screen.classList.remove("active");
            }
        });

        tabItems.forEach((tab, i) => {
            if (i === index) {
                tab.classList.add("active");
            } else {
                tab.classList.remove("active");
            }
        });

        const activeScroll = screens[index]?.querySelector('.screen-scroll');
        if (activeScroll) activeScroll.scrollTop = 0;

        if (index === 1) {
            setTimeout(scrollToActiveCard, 100);
        }
    }

    // ─── Theme ──────────────────────────────────────
    function initTheme() {
        const btn = document.getElementById("theme-toggle");
        const saved = localStorage.getItem("theme") || "dark";

        if (saved === "light") document.body.classList.add("light-mode");
        else document.body.classList.remove("light-mode");

        updateThemeMeta();

        if (btn) {
            btn.addEventListener("click", () => {
                document.body.classList.toggle("light-mode");
                const isLight = document.body.classList.contains("light-mode");
                localStorage.setItem("theme", isLight ? "light" : "dark");
                updateThemeMeta();
            });
        }
    }

    function updateThemeMeta() {
        const meta = document.querySelector('meta[name="theme-color"]');
        if (meta) {
            meta.content = document.body.classList.contains("light-mode") ? "#f5f5f8" : "#070709";
        }
    }

    // ─── Chat Logic ─────────────────────────────────
    function runChatStep(step) {
        chatStep = step;
        const config = chatScript[step];
        if (!config) return;

        printBubble(config.botMsg, "bot");

        chatPromptsArea.innerHTML = "";
        config.prompts.forEach(p => {
            const btn = document.createElement("button");
            btn.className = "btn-chat-chip";
            btn.textContent = p.text;
            btn.addEventListener("click", () => {
                printBubble(p.text, "user");
                handleChoice(step, p.value);
            });
            chatPromptsArea.appendChild(btn);
        });
    }

    function printBubble(text, sender) {
        const el = document.createElement("div");
        el.className = `chat-bubble ${sender}`;
        el.innerHTML = text;
        chatThread.appendChild(el);
        chatThread.scrollTop = chatThread.scrollHeight;
    }

    function handleChoice(step, value) {
        const responses = {
            1: {
                "law-local": "Local Law — HEC aur PBC approved LLB campuses ko tarjeeh dein ge.",
                "law-british": "British Law — SZABIST ka UoL program best option hai.",
                "business": "BBA/HR — corporate sector mein scope bohot acha hai.",
                "media": "Media — creativity aur content seekhne ka mauqa.",
                "cs": "Tech track — FAST/NUST best hain par workload heavy hai."
            },
            2: {
                "low": "Kam budget — KU jaisi public universities dekhtay hain.",
                "mid": "Mid range — Ziauddin, SZABIST achi private options hain.",
                "high": "Premium — corporate links mazboot hain par fees high.",
                "all": "Sari fee structures dekhtay hain."
            },
            3: {
                "clifton": "Clifton/DHA — Ziauddin aur SZABIST behtareen fit hain.",
                "central": "Central — Bahria aur SZABIST easy commute hain.",
                "all": "Door ke campuses bhi dekhein ge."
            },
            4: {
                "intense": "Competitive — FAST/IBA mein mehnat zyada, seekhna bhi zyada.",
                "chill": "Balanced — SZABIST/Ziauddin ka mahaul friendly hai."
            }
        };

        const keys = ["discipline", "budget", "commute", "vibe"];
        if (step >= 1 && step <= 4) {
            preferences[keys[step - 1]] = value;
            const comment = responses[step]?.[value] || "Noted.";
            printBubble(comment, "bot");
            setTimeout(() => runChatStep(step + 1), 700);
        } else if (step === 5) {
            if (value === "go-hub") {
                switchScreen(1); // Navigates to Options tab
            } else {
                chatThread.innerHTML = "";
                preferences = { discipline: "", budget: "", commute: "", vibe: "" };
                runChatStep(1);
            }
        }

        updatePrefs();
        updateAlerts();
        applyControls();
        generateDeadlines();
    }

    function updatePrefs() {
        if (!prefTagsCloud) return;
        prefTagsCloud.innerHTML = "";

        const items = [];
        if (preferences.discipline) items.push(`Field: ${preferences.discipline}`);
        if (preferences.budget) items.push(`Budget: ${preferences.budget}`);
        if (preferences.commute) items.push(`Area: ${preferences.commute}`);
        if (preferences.vibe) items.push(`Vibe: ${preferences.vibe}`);

        if (items.length === 0) {
            prefTagsCloud.innerHTML = `<span class="pref-tag-empty">Pehle Preferences tab complete karein.</span>`;
            return;
        }

        items.forEach(txt => {
            const span = document.createElement("span");
            span.className = "pref-tag-pill";
            span.textContent = txt;
            prefTagsCloud.appendChild(span);
        });
    }

    // observation alerts without emojis
    function updateAlerts() {
        if (!alertsContainer) return;
        alertsContainer.innerHTML = "";

        const alerts = [];

        if (preferences.commute === "clifton" && preferences.discipline === "law-local") {
            alerts.push({ type: "warn", text: "Clifton se sirf Ziauddin ka local LLB campus accessible hai. SZABIST sirf British Law deta hai." });
        }
        if (preferences.budget === "low" && preferences.discipline === "law-british") {
            alerts.push({ type: "warn", text: "British Law (SZABIST) ki fees 4 lacs+ hain — budget se zyada hai." });
        }
        if (preferences.discipline === "cs") {
            alerts.push({ type: "info", text: "FAST aur NUST PNEC best hain par workload intense hai." });
        }
        alerts.push({ type: "info", text: "Schedule tab mein deadlines check karna mat bhoolo!" });

        alerts.forEach(al => {
            const div = document.createElement("div");
            div.className = `sidebar-alert-item ${al.type}`;
            div.textContent = al.text;
            alertsContainer.appendChild(div);
        });
    }

    // ─── Checklist ──────────────────────────────────
    function initChecklist() {
        const list = document.getElementById("checklist-items-list");
        if (!list) return;
        const state = JSON.parse(localStorage.getItem("checklistState") || "{}");

        list.querySelectorAll("input[type='checkbox']").forEach(cb => {
            const key = cb.getAttribute("data-doc");
            if (state[key]) cb.checked = true;
            cb.addEventListener("change", () => {
                state[key] = cb.checked;
                localStorage.setItem("checklistState", JSON.stringify(state));
            });
        });
    }

    // ─── Grouped Deadlines (University-wise Flow) ────
    function parseDateStr(str) {
        if (!str || /not published|tba/i.test(str)) return null;
        let clean = str.replace(/w\.e\.f/gi, "").replace(/expected/gi, "")
            .replace(/\(monday\)|\(thursday\)|\(friday\)|\(saturday\)|\(sunday\)/gi, "")
            .replace(/\./g, "").trim();

        if (clean.includes("-")) {
            const parts = clean.split("-");
            clean = parts[0].trim();
            const yearMatch = str.match(/\b\d{4}\b/);
            const year = yearMatch ? yearMatch[0] : "2026";
            if (!clean.match(/[a-zA-Z]+/)) {
                const monthMatch = parts[1].match(/[a-zA-Z]+/);
                if (monthMatch) clean = `${monthMatch[0]} ${clean}, ${year}`;
            } else if (!clean.includes(year)) {
                clean = `${clean}, ${year}`;
            }
        }

        const d = Date.parse(clean);
        if (!isNaN(d)) return new Date(d);

        const monthYear = clean.match(/([a-zA-Z]+)\s+(\d{4})/);
        if (monthYear) return new Date(`${monthYear[1]} 1, ${monthYear[2]}`);
        return null;
    }

    function generateDeadlines() {
        if (!deadlinesList) return;
        deadlinesList.innerHTML = "";

        const today = new Date("2026-07-06");

        UNIVERSITY_DATA.forEach(uni => {
            let relevant = true;
            const hasLaw = /law/i.test(uni.discipline);
            const hasTech = /cs|engineering/i.test(uni.discipline);
            const hasBiz = /management|business/i.test(uni.discipline);

            if (calendarFilter === "law" && !hasLaw) relevant = false;
            if (calendarFilter === "business" && !hasBiz) relevant = false;
            if (calendarFilter === "tech-other" && !hasTech) relevant = false;

            if (!relevant) return;

            // Gather and parse events for this uni
            let uniEvents = uni.admission_dates_2026.map(ev => {
                return {
                    event: ev.event,
                    dateStr: ev.date,
                    parsed: parseDateStr(ev.date)
                };
            }).filter(e => e.parsed !== null);

            // Filter for upcoming future deadlines only
            let futureEvents = uniEvents.filter(e => Math.ceil((e.parsed - today) / 86400000) >= 0);

            if (futureEvents.length === 0) return;

            // Sort chronology for visual flow
            futureEvents.sort((a, b) => a.parsed - b.parsed);

            // Create a group card for this university
            const groupCard = document.createElement("div");
            groupCard.className = "uni-deadline-group-card";

            let stepsHTML = futureEvents.map(ev => {
                const days = Math.ceil((ev.parsed - today) / 86400000);
                let countdownClass = "still-enough-time";
                let countdownText = `${days} days left`;
                
                if (days === 0) { countdownText = "TODAY"; countdownClass = "closing-soon"; }
                else if (days === 1) { countdownText = "TOMORROW"; countdownClass = "closing-soon"; }
                else if (days <= 5) { countdownText = `CLOSING SOON (${days}d)`; countdownClass = "closing-soon"; }

                const isActive = days <= 5 ? "active" : "";

                return `
                    <div class="timeline-step-item ${isActive}">
                        <span class="step-dot"></span>
                        <div class="timeline-step-info">
                            <span class="step-event-name">${ev.event}</span>
                            <span class="step-event-date">${ev.dateStr}</span>
                        </div>
                        <span class="deadline-countdown ${countdownClass}">${countdownText}</span>
                    </div>
                `;
            }).join("");

            groupCard.innerHTML = `
                <h3 class="uni-deadline-group-title">${uni.name}</h3>
                <div class="timeline-step-list">
                    ${stepsHTML}
                </div>
            `;
            deadlinesList.appendChild(groupCard);
        });

        if (deadlinesList.children.length === 0) {
            deadlinesList.innerHTML = `<div class="info-card"><div class="info-card-icon-styled">Note</div><div class="info-card-body"><strong>No deadlines found</strong><p>Is criteria ke liye koi upcoming deadlines active nahi hain.</p></div></div>`;
        }
    }

    function setupCalendarFilters() {
        document.querySelectorAll(".chip-filter").forEach(btn => {
            btn.addEventListener("click", () => {
                document.querySelectorAll(".chip-filter").forEach(b => b.classList.remove("active"));
                btn.classList.add("active");
                calendarFilter = btn.getAttribute("data-cal-filter");
                generateDeadlines();
            });
        });
    }

    // ─── Swipeable Carousel Controls ────────────────
    function setupCarouselControls() {
        if (carouselPrev) {
            carouselPrev.addEventListener("click", () => {
                if (currentCardIndex > 0) {
                    currentCardIndex--;
                    scrollToActiveCard();
                }
            });
        }

        if (carouselNext) {
            carouselNext.addEventListener("click", () => {
                if (currentCardIndex < filteredData.length - 1) {
                    currentCardIndex++;
                    scrollToActiveCard();
                }
            });
        }

        if (carouselTrack) {
            let scrollTimeout;
            carouselTrack.addEventListener("scroll", () => {
                clearTimeout(scrollTimeout);
                scrollTimeout = setTimeout(() => {
                    const cardWidth = carouselTrack.querySelector(".uni-card")?.offsetWidth || 0;
                    if (cardWidth > 0) {
                        const index = Math.round(carouselTrack.scrollLeft / cardWidth);
                        if (index !== currentCardIndex && index >= 0 && index < filteredData.length) {
                            currentCardIndex = index;
                            updateCarouselIndicators();
                        }
                    }
                }, 100);
            });
        }
    }

    function scrollToActiveCard() {
        if (!carouselTrack) return;
        const cardWidth = carouselTrack.querySelector(".uni-card")?.offsetWidth || 0;
        carouselTrack.scrollTo({
            left: cardWidth * currentCardIndex,
            behavior: "smooth"
        });
        updateCarouselIndicators();
    }

    function updateCarouselIndicators() {
        if (carouselCounter) {
            carouselCounter.textContent = `${filteredData.length > 0 ? currentCardIndex + 1 : 0} / ${filteredData.length}`;
        }

        const dots = carouselDotsContainer.querySelectorAll(".carousel-dot");
        dots.forEach((dot, idx) => {
            if (idx === currentCardIndex) {
                dot.classList.add("active");
            } else {
                dot.classList.remove("active");
            }
        });
    }

    function renderCarouselDots() {
        if (!carouselDotsContainer) return;
        carouselDotsContainer.innerHTML = "";
        
        filteredData.forEach((_, idx) => {
            const dot = document.createElement("span");
            dot.className = "carousel-dot";
            if (idx === currentCardIndex) dot.classList.add("active");
            
            dot.addEventListener("click", () => {
                currentCardIndex = idx;
                scrollToActiveCard();
            });
            carouselDotsContainer.appendChild(dot);
        });
    }

    // ─── Hub Controls ───────────────────────────────
    function setupControls() {
        if (searchInput) {
            searchInput.addEventListener("input", (e) => {
                searchQuery = e.target.value.toLowerCase().trim();
                applyControls();
            });
        }
        if (sortSelect) {
            sortSelect.addEventListener("change", (e) => {
                currentSort = e.target.value;
                applyControls();
            });
        }
    }

    // ─── PDF Downloader ─────────────────────────────
    function setupPDFDownloader() {
        if (!btnDownloadPDF) return;
        btnDownloadPDF.addEventListener("click", () => {
            const title = "Karachi University Admission Guide — Compiled for Amna";
            const win = window.open("", "_blank");
            let html = `<html><head><title>${title}</title>
                <style>
                    body{font-family:Arial,sans-serif;color:#333;padding:40px;line-height:1.6}
                    h1{font-size:24px;border-bottom:2px solid #C88D2B;padding-bottom:10px;color:#111}
                    h2{font-size:18px;color:#C88D2B;margin-top:28px;border-bottom:1px solid #ddd;padding-bottom:5px}
                    h3{font-size:14px;margin-top:16px;color:#444}
                    p,li{font-size:13px;color:#555;margin-bottom:10px}
                    ul{padding-left:20px}
                    .section{page-break-inside:avoid;border:1px solid #eee;padding:20px;margin-bottom:24px;border-radius:8px;background:#fafafa}
                    .meta{font-size:11px;color:#888;margin-bottom:12px}
                    .footer{margin-top:40px;text-align:center;font-size:10px;color:#999;border-top:1px solid #eee;padding-top:16px}
                </style></head><body><h1>${title}</h1>
                <p>Compiled: July 7, 2026. Personalized backup options after the Dennings disaster.</p>`;

            UNIVERSITY_DATA.forEach(uni => {
                const progs = uni.detailed_programs.map(p =>
                    `<li><strong>${p.name}</strong> (${p.duration} | ${p.cost})<br>${p.scope}</li>`
                ).join("");
                html += `<div class="section">
                    <h2>${uni.name}</h2>
                    <div class="meta">Type: ${uni.type} | Location: ${uni.location} | Grade: ${uni.vibe_grade}</div>
                    <h3>Atmosphere</h3><p>${uni.atmosphere}</p>
                    <h3>Mashwara</h3><p><em>${uni.suggestion}</em></p>
                    <h3>Programs</h3><ul>${progs}</ul>
                    <h3>Fees</h3><p>${uni.costings}</p>
                    <h3>How to Apply</h3><p>${uni.how_to_apply}</p>
                </div>`;
            });

            html += `<div class="footer">Amna ke liye compiled guide. Sab theek hoga.</div></body></html>`;
            win.document.write(html);
            win.document.close();
            win.onload = () => win.print();
        });
    }

    // ─── Tier Evaluation ────────────────────────────
    function evaluateTier(uni) {
        if (!preferences.discipline && !preferences.budget && !preferences.commute && !preferences.vibe) return "neutral";

        const cost = uni.detailed_programs[0] ? parseFee(uni.detailed_programs[0].cost) : 999999;
        let budgetOk = true;
        if (preferences.budget === "low" && cost > 50000) budgetOk = false;
        if (preferences.budget === "mid" && (cost <= 50000 || cost > 250000)) budgetOk = false;
        if (preferences.budget === "high" && cost <= 250000) budgetOk = false;

        let commuteOk = true;
        if (preferences.commute === "clifton" && /hamdard|iobm/i.test(uni.id)) commuteOk = false;
        if (preferences.commute === "central" && /hamdard|iobm|fast/i.test(uni.id)) commuteOk = false;

        let fieldOk = true;
        const hasLaw = /law/i.test(uni.discipline);
        const hasTech = /cs|engineering/i.test(uni.discipline);
        if (preferences.discipline === "law-local") fieldOk = hasLaw && uni.id !== "szabist";
        else if (preferences.discipline === "law-british") fieldOk = uni.id === "szabist";
        else if (preferences.discipline === "business") fieldOk = /management|business/i.test(uni.discipline);
        else if (preferences.discipline === "media") fieldOk = /media/i.test(uni.discipline);
        else if (preferences.discipline === "cs") fieldOk = hasTech;

        if (!fieldOk) return "low-fit";
        if (budgetOk && commuteOk) return "top-fit";
        if (!budgetOk) return "premium";
        if (!commuteOk) return "risky";
        return "safe";
    }

    function getRecommendation(uni) {
        const tier = evaluateTier(uni);
        const reasons = {
            "top-fit": uni.id === "ziauddin" ? "Local law ka best backup. Clifton commute safe aur fees budget mein." :
                       uni.id === "szabist" ? "British LLB ka best program. Clifton campus, strong links." :
                       "Tumhare target field, budget aur commute se perfect match.",
            "premium": "Quality bohot achi hai par fees budget se zyada hain. Aid milne par best option.",
            "risky": "Program sahi hai par commute lamba hai — daily travel mushkil ho sakta hai.",
            "low-fit": "Is uni mein tumhari field offered nahi hai.",
            "safe": "Solid backup jahan parhai aur exposure dono mil saktay hain.",
            "neutral": "Sab options explore karo — abhi preferences set nahi hain."
        };
        return { reason: reasons[tier] || reasons.neutral, tier, isRec: tier === "top-fit" || tier === "safe" };
    }

    function fitScore(uni) {
        const map = { "top-fit": 95, "safe": 80, "premium": 70, "risky": 60, "low-fit": 20, "neutral": 50 };
        return map[evaluateTier(uni)] || 50;
    }

    // ─── Render Cards ───────────────────────────────
    function applyControls() {
        filteredData = UNIVERSITY_DATA.filter(u =>
            !searchQuery ||
            u.name.toLowerCase().includes(searchQuery) ||
            u.location.toLowerCase().includes(searchQuery) ||
            u.detailed_programs.some(p => p.name.toLowerCase().includes(searchQuery))
        );

        if (currentSort === "name-asc") filteredData.sort((a, b) => a.name.localeCompare(b.name));
        else if (currentSort === "vibe-desc") filteredData.sort((a, b) => vibeScore(b.vibe_grade) - vibeScore(a.vibe_grade));
        else if (currentSort === "fee-asc") filteredData.sort((a, b) => firstFee(a) - firstFee(b));
        else if (currentSort === "fee-desc") filteredData.sort((a, b) => firstFee(b) - firstFee(a));

        currentCardIndex = 0;
        
        renderCards(filteredData);
        renderCarouselDots();
        updateCarouselIndicators();
    }

    function renderCards(data) {
        carouselTrack.innerHTML = "";

        if (data.length === 0) {
            carouselTrack.innerHTML = `<div class="info-card" style="width:100%; flex-shrink:0;"><div class="info-card-icon-styled">Note</div><div class="info-card-body"><strong>Koi match nahi mila</strong><p>Search ya filter change karke dobara try karo.</p></div></div>`;
            return;
        }

        data.forEach(uni => {
            const { reason, tier, isRec } = getRecommendation(uni);
            const score = fitScore(uni);
            const card = document.createElement("div");
            card.className = `uni-card`;

            const recHTML = isRec
                ? `<div class="recommendation-badge-banner"><span class="rec-badge-pill">RECOMMENDATION</span><p class="rec-badge-reason">${reason}</p></div>`
                : (tier !== "low-fit"
                    ? `<div class="recommendation-badge-banner" style="border-left-color:var(--text-muted);"><span class="rec-badge-pill" style="color:var(--text-muted);">NOTE</span><p class="rec-badge-reason">${reason}</p></div>`
                    : "");

            const imgHTML = `<div style="position:relative;">
                <img data-src-uni="${uni.id}" data-src-cat="campus" src="./images/${uni.id}/campus/1.jpg" class="uni-image-frame" alt="${uni.name}" onerror="this.style.display='none';this.nextElementSibling.style.display='flex';">
                <div class="uni-image-placeholder-frame" style="display:none;"><span>${uni.name}</span></div>
            </div>`;

            const detailHTML = buildDetailHTML(uni);

            card.innerHTML = `
                ${recHTML}
                ${imgHTML}
                <div class="card-badges-row">
                    <span class="badge fit-score">${score}% Match</span>
                    <span class="badge commute-tag">${uni.location.split(",")[0]}</span>
                    <span class="badge budget-tag">${uni.type}</span>
                </div>
                <div class="uni-header">
                    <div>
                        <h3 class="uni-name">${uni.name}</h3>
                        <span class="uni-meta">${uni.type} · ${uni.location}</span>
                    </div>
                    <div class="vibe-badge">${uni.vibe_grade}</div>
                </div>
                <div class="vibe-summary-box"><p>${uni.atmosphere}</p></div>
                <div class="suggestion-block">
                    <div class="suggestion-title">Mera Mashwara</div>
                    <div class="suggestion-text">${uni.suggestion}</div>
                </div>
                <button class="btn-more-details">Details ↓</button>
                <div class="uni-detail-inline">${detailHTML}</div>
            `;

            const btn = card.querySelector(".btn-more-details");
            btn.addEventListener("click", (e) => {
                e.stopPropagation();
                const expanded = card.classList.toggle("expanded");
                btn.textContent = expanded ? "Close ↑" : "Details ↓";
            });

            carouselTrack.appendChild(card);
        });

        // Scan folders for dynamic names right after rendering
        resolveDynamicImages();
    }

    function buildDetailHTML(uni) {
        const bentoHTML = `<div class="bento-container-wrapper" id="bento-wrapper-${uni.id}"></div>`;

        const fee0 = uni.detailed_programs[0];
        const semFee = fee0 ? fee0.cost : "N/A";
        const feesHTML = `<div class="fee-cards-container">
            <div class="fee-card"><span class="fee-card-title">Semester Fee</span><span class="fee-card-amount">${semFee}</span><span class="fee-card-desc">Standard bachelors fee.</span></div>
            <div class="fee-card"><span class="fee-card-title">Costings Detail</span><span class="fee-card-desc" style="color:var(--text-primary);font-weight:600;margin-top:0.3rem;">${uni.costings}</span></div>
        </div>`;

        const steps = uni.how_to_apply.split(".").map(s => s.trim()).filter(s => s.length > 3);
        const stepsHTML = steps.map((s, i) => `
            <div style="display:flex;gap:0.75rem;align-items:flex-start;margin-bottom:1rem;">
                <span style="font-weight:800;font-size:0.85rem;color:var(--accent);background:var(--bg-elevated);padding:0.3rem 0.6rem;border-radius:6px;line-height:1;flex-shrink:0;">${i + 1}</span>
                <p style="font-size:0.88rem;color:var(--text-secondary);line-height:1.55;margin:0;">${s}.</p>
            </div>
        `).join("");

        const progsHTML = uni.detailed_programs.map(p => `
            <div style="background:var(--bg-elevated);border:1px solid var(--border);border-radius:var(--radius-md);padding:1.25rem;margin-bottom:0.75rem;">
                <div style="display:flex;justify-content:space-between;align-items:flex-start;flex-wrap:wrap;gap:0.5rem;border-bottom:1px solid var(--border);padding-bottom:0.75rem;margin-bottom:0.75rem;">
                    <div>
                        <h4 style="font-size:1.05rem;font-weight:700;color:var(--text-primary);margin:0;">${p.name}</h4>
                        <span style="font-size:0.75rem;color:var(--text-muted);font-weight:700;text-transform:uppercase;display:block;margin-top:0.15rem;">${p.duration} · ${p.cost}</span>
                    </div>
                </div>
                <p style="font-size:0.88rem;color:var(--text-secondary);line-height:1.6;margin:0;">${p.scope}</p>
                ${p.roadmap ? `<div style="background:var(--bg-card);border:1px dashed var(--border);border-radius:8px;padding:1rem;margin-top:0.75rem;">
                    <strong style="display:block;font-size:0.7rem;text-transform:uppercase;color:var(--accent);letter-spacing:0.5px;margin-bottom:0.3rem;">Syllabus Roadmap</strong>
                    <p style="font-size:0.82rem;color:var(--text-secondary);margin:0;line-height:1.55;">${p.roadmap}</p>
                </div>` : ''}
            </div>
        `).join("");

        const citeHTML = uni.citations.map(c => `
            <a href="${c.url}" target="_blank" class="citation-link-pill">
                <span class="citation-title-text">${c.title}</span>
                <span class="citation-icon-text">Verify →</span>
            </a>
        `).join("");

        const prosHTML = uni.pros.map(p => `<li style="margin-bottom:0.35rem;">${p}</li>`).join("");
        const consHTML = uni.cons.map(c => `<li style="margin-bottom:0.35rem;">${c}</li>`).join("");

        return `
            ${bentoHTML}
            <div class="detail-grid-layout">
                <div>
                    <h3 style="font-size:1.15rem;font-weight:800;margin-bottom:1rem;">Programs</h3>
                    ${progsHTML}
                </div>
                <div>
                    <h3 style="font-size:1.15rem;font-weight:800;margin-bottom:1rem;">Fees</h3>
                    ${feesHTML}
                </div>
                <div style="background:var(--bg-card);border:1px solid var(--border);border-radius:var(--radius-lg);padding:1.25rem;">
                    <h3 style="font-size:1rem;font-weight:800;margin-bottom:1rem;border-bottom:1px solid var(--border);padding-bottom:0.5rem;">Apply Kaise Karein?</h3>
                    ${stepsHTML}
                    <a href="${uni.apply_url}" target="_blank" style="display:block;text-align:center;padding:0.8rem;margin-top:1rem;background:var(--accent);color:#0a0a0c;border-radius:100px;font-weight:700;font-size:0.85rem;text-decoration:none;">Apply Portal →</a>
                </div>
                <div style="background:var(--bg-card);border:1px solid var(--border);border-radius:var(--radius-lg);padding:1.25rem;">
                    <h3 style="font-size:1rem;font-weight:800;margin-bottom:0.75rem;border-bottom:1px solid var(--border);padding-bottom:0.5rem;">Reviews & Mahaul</h3>
                    <p style="font-size:0.88rem;color:var(--text-secondary);line-height:1.55;margin-bottom:1rem;">${uni.reviews}</p>
                    <div style="display:flex;flex-direction:column;gap:1rem;">
                        <div>
                            <strong style="color:var(--accent);font-size:0.78rem;display:block;margin-bottom:0.35rem;">FAYDE:</strong>
                            <ul style="padding-left:1rem;font-size:0.85rem;color:var(--text-secondary);">${prosHTML}</ul>
                        </div>
                        <div>
                            <strong style="color:var(--danger);font-size:0.78rem;display:block;margin-bottom:0.35rem;">KHAYAAL:</strong>
                            <ul style="padding-left:1rem;font-size:0.85rem;color:var(--text-secondary);">${consHTML}</ul>
                        </div>
                    </div>
                </div>
                <div>
                    <h3 style="font-size:1rem;font-weight:800;margin-bottom:0.75rem;">Verified Sources</h3>
                    ${citeHTML}
                </div>
            </div>
        `;
    }

    // ─── Dynamic Image Folder Scanner & Bento Grid builder ───
    async function resolveDynamicImages() {
        const uniCards = document.querySelectorAll(".uni-card");
        const categories = ["campus", "facilities", "student_life", "library"];

        uniCards.forEach(async (card) => {
            const coverImg = card.querySelector("img[data-src-uni]");
            if (!coverImg) return;
            const uniId = coverImg.getAttribute("data-src-uni");

            const foundImages = [];

            // Scan all 4 categories in parallel
            await Promise.all(categories.map(async (cat) => {
                // Try reading from manifest first (works under file:// and prevents empty CORS indices)
                if (window.UNIVERSITY_IMAGES && window.UNIVERSITY_IMAGES[uniId] && window.UNIVERSITY_IMAGES[uniId][cat]) {
                    foundImages.push({
                        category: cat,
                        url: `./images/${uniId}/${window.UNIVERSITY_IMAGES[uniId][cat]}`
                    });
                    return;
                }

                const folderPath = `./images/${uniId}/${cat}/`;
                try {
                    const response = await fetch(folderPath);
                    if (!response.ok) return;
                    const htmlText = await response.text();

                    const parser = new DOMParser();
                    const doc = parser.parseFromString(htmlText, "text/html");
                    const links = Array.from(doc.querySelectorAll("a"));

                    const imageLink = links.find(l => {
                        const href = l.getAttribute("href");
                        return href && /\.(jpg|jpeg|png|webp|gif)$/i.test(href);
                    });

                    if (imageLink) {
                        foundImages.push({
                            category: cat,
                            url: folderPath + imageLink.getAttribute("href")
                        });
                    }
                } catch (e) {
                    // Fail silently
                }
            }));

            // Resolve main cover image (use campus image if available, else first found, else keep placeholder)
            if (foundImages.length > 0) {
                const campusImg = foundImages.find(img => img.category === "campus");
                coverImg.src = campusImg ? campusImg.url : foundImages[0].url;
            } else {
                coverImg.style.display = "none";
                const placeholder = coverImg.nextElementSibling;
                if (placeholder) placeholder.style.display = "flex";
            }

            // Build dynamic bento grid inside the inline details section
            const bentoWrapper = card.querySelector(`#bento-wrapper-${uniId}`);
            if (!bentoWrapper) return;

            if (foundImages.length === 0) {
                bentoWrapper.style.display = "none";
                return;
            }

            bentoWrapper.style.display = "block";

            let bentoItemsHTML = "";
            const count = foundImages.length;

            if (count === 1) {
                bentoItemsHTML = `
                    <div class="bento-image-grid" style="grid-template-columns: 1fr;">
                        <div class="bento-item bento-large" style="height: 250px;">
                            <img src="${foundImages[0].url}" alt="${foundImages[0].category}">
                            <div class="bento-caption"><strong>${foundImages[0].category.toUpperCase()}</strong></div>
                        </div>
                    </div>
                `;
            } else if (count === 2) {
                bentoItemsHTML = `
                    <div class="bento-image-grid" style="grid-template-columns: 1fr 1fr;">
                        <div class="bento-item" style="height: 180px;">
                            <img src="${foundImages[0].url}" alt="${foundImages[0].category}">
                            <div class="bento-caption"><strong>${foundImages[0].category.toUpperCase()}</strong></div>
                        </div>
                        <div class="bento-item" style="height: 180px;">
                            <img src="${foundImages[1].url}" alt="${foundImages[1].category}">
                            <div class="bento-caption"><strong>${foundImages[1].category.toUpperCase()}</strong></div>
                        </div>
                    </div>
                `;
            } else if (count === 3) {
                bentoItemsHTML = `
                    <div class="bento-image-grid">
                        <div class="bento-item bento-large" style="height: 180px;">
                            <img src="${foundImages[0].url}" alt="${foundImages[0].category}">
                            <div class="bento-caption"><strong>${foundImages[0].category.toUpperCase()}</strong></div>
                        </div>
                        <div class="bento-item">
                            <img src="${foundImages[1].url}" alt="${foundImages[1].category}">
                            <div class="bento-caption"><strong>${foundImages[1].category.toUpperCase()}</strong></div>
                        </div>
                        <div class="bento-item">
                            <img src="${foundImages[2].url}" alt="${foundImages[2].category}">
                            <div class="bento-caption"><strong>${foundImages[2].category.toUpperCase()}</strong></div>
                        </div>
                    </div>
                `;
            } else {
                bentoItemsHTML = `
                    <div class="bento-image-grid">
                        <div class="bento-item bento-large">
                            <img src="${foundImages[0].url}" alt="${foundImages[0].category}">
                            <div class="bento-caption"><strong>${foundImages[0].category.toUpperCase()}</strong></div>
                        </div>
                        <div class="bento-item">
                            <img src="${foundImages[1].url}" alt="${foundImages[1].category}">
                            <div class="bento-caption"><strong>${foundImages[1].category.toUpperCase()}</strong></div>
                        </div>
                        <div class="bento-item">
                            <img src="${foundImages[2].url}" alt="${foundImages[2].category}">
                            <div class="bento-caption"><strong>${foundImages[2].category.toUpperCase()}</strong></div>
                        </div>
                        <div class="bento-item">
                            <img src="${foundImages[3].url}" alt="${foundImages[3].category}">
                            <div class="bento-caption"><strong>${foundImages[3].category.toUpperCase()}</strong></div>
                        </div>
                    </div>
                `;
            }

            bentoWrapper.innerHTML = bentoItemsHTML;
        });
    }

    // ─── Helpers ─────────────────────────────────────
    function parseFee(text) {
        const t = text.toLowerCase();
        if (/lac|lakh/.test(t)) { const m = t.match(/([\d.]+)/); return m ? Number(m[0]) * 100000 : 0; }
        const clean = t.replace(/,/g, "");
        const m = clean.match(/(\d+)/);
        return m ? Number(m[0]) : 0;
    }

    function firstFee(uni) {
        return uni.detailed_programs[0] ? parseFee(uni.detailed_programs[0].cost) : 0;
    }

    function vibeScore(grade) {
        return { "A+": 10, "A": 9, "A-": 8, "B+": 7, "B": 6, "B-": 5, "C+": 4, "C": 3, "C-": 2, "D+": 1.5, "D": 1, "D-": 0.5 }[grade] || 0;
    }
});
