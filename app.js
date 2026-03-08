// Initialize data and icons
lucide.createIcons();

// --- AUTHENTICATION ---
const checkAuth = () => {
    const session = localStorage.getItem('fortune_session');
    if (session === 'active') {
        document.getElementById('login-screen').classList.add('hidden');
        document.querySelector('.app-container').classList.remove('hidden');
        return true;
    }
    return false;
};

const initAuth = () => {
    if (checkAuth()) {
        updateDashboard();
        return;
    }

    const loginForm = document.getElementById('login-form');
    const loginError = document.getElementById('login-error');

    loginForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const id = document.getElementById('login-id').value;
        const pass = document.getElementById('login-pass').value;

        if (id === 'noor123' && pass === 'noor123') {
            localStorage.setItem('fortune_session', 'active');
            document.getElementById('login-screen').classList.add('hidden');
            document.querySelector('.app-container').classList.remove('hidden');
            updateDashboard();
            lucide.createIcons();
        } else {
            loginError.classList.remove('hidden');
            setTimeout(() => loginError.classList.add('hidden'), 3000);
        }
    });
};

document.getElementById('logout-btn').addEventListener('click', () => {
    localStorage.removeItem('fortune_session');
    location.reload(); // Hard reset to login
});

// --- STATE MANAGEMENT ---
// Load or initialize state for series Surjan (400) and Charmi (211)
const loadData = () => {
    const saved = localStorage.getItem('hutmentDataSeries');
    if (saved) return JSON.parse(saved);

    const data = {
        surjan: {},
        charmi: {}
    };
    
    for(let i=1; i<=400; i++) {
        data.surjan[i] = { id: i, series: 'surjan', issued: false, received: false, demolished: false };
    }
    for(let i=1; i<=211; i++) {
        data.charmi[i] = { id: i, series: 'charmi', issued: false, received: false, demolished: false };
    }
    return data;
};

const saveData = (data) => {
    localStorage.setItem('hutmentDataSeries', JSON.stringify(data));
};

let hutmentData = loadData();

// --- STATE LOGIC ---
const getConditionState = (issued, received, demolished) => {
    if (issued && received && demolished) return 'red';
    if (issued && received && !demolished) return 'green';
    if (issued && !received && !demolished) return 'blue';
    return 'white'; 
};

const getConditionText = (state) => {
    switch(state) {
        case 'red': return 'Demolished';
        case 'green': return 'Key Received';
        case 'blue': return 'Cheque Issued';
        default: return 'Pending';
    }
};

const calculateStats = () => {
    let stats = {
        total: 611, // 400 + 211
        issuedCount: 0, receivedCount: 0, demolishedCount: 0,
        condWhite: 0, condBlue: 0, condGreen: 0, condRed: 0
    };

    const processItem = (h) => {
        if(h.issued) stats.issuedCount++;
        if(h.received) stats.receivedCount++;
        if(h.demolished) stats.demolishedCount++;

        const state = getConditionState(h.issued, h.received, h.demolished);
        if(state === 'white') stats.condWhite++;
        if(state === 'blue') stats.condBlue++;
        if(state === 'green') stats.condGreen++;
        if(state === 'red') stats.condRed++;
    };

    Object.values(hutmentData.surjan).forEach(processItem);
    Object.values(hutmentData.charmi).forEach(processItem);

    return stats;
};

// --- UI UPDATES ---
let pieChartInstance = null;
let barChartInstance = null;

const updateDashboard = () => {
    const stats = calculateStats();
    
    document.getElementById('stat-total').innerText = stats.total;
    document.getElementById('stat-issued').innerText = stats.issuedCount;
    document.getElementById('stat-received').innerText = stats.receivedCount;
    document.getElementById('stat-demolished').innerText = stats.demolishedCount;

    // Calculate Percentages
    const calcPct = (count) => stats.total > 0 ? Math.round((count / stats.total) * 100) : 0;
    
    const pctIssued = calcPct(stats.issuedCount);
    const pctReceived = calcPct(stats.receivedCount);
    const pctDemolished = calcPct(stats.demolishedCount);

    // Update individual stat percentages
    document.getElementById('pct-issued').innerText = `${pctIssued}%`;
    document.getElementById('pct-received').innerText = `${pctReceived}%`;
    document.getElementById('pct-demolished').innerText = `${pctDemolished}%`;

    // Update Overall Progress Card
    document.getElementById('p-val-issued').innerText = `${pctIssued}%`;
    document.getElementById('p-val-received').innerText = `${pctReceived}%`;
    document.getElementById('p-val-demolished').innerText = `${pctDemolished}%`;
    
    // Overall Progress is essentially the average of the 3 or based on the final "Demolished" step?
    // User said "percentage of task completed for [each]... and show overall taskcompleted percentage in progress circle"
    // Usually overall is based on the most advanced step or a weighted average. 
    // Let's use the average or the 'Demolished' as the final goal.
    // Given the phrasing, I'll show the 'Overall Done' based on items that reached the 'Demolished' state
    // OR simply the completion percentage of the most crucial activities.
    // Let's use the 'Demolished' percentage as the focus for "Total Done" if that's the end goal,
    // OR average completion. I'll go with the average of these 3 stages for a more "filled" circle feel.
    const overallPct = Math.round((pctIssued + pctReceived + pctDemolished) / 3);
    document.getElementById('overall-progress-percent').innerText = `${overallPct}%`;
    
    // SVG Dash Array logic: 2 * PI * R (R=45) = 282.7
    const dashOffset = 283 - (283 * overallPct / 100);
    document.getElementById('overall-progress-ring').style.strokeDashoffset = dashOffset;

    Chart.defaults.color = '#94a3b8';
    Chart.defaults.font.family = 'Inter';

    const pieCtx = document.getElementById('statusPieChart').getContext('2d');
    if (pieChartInstance) pieChartInstance.destroy();
    pieChartInstance = new Chart(pieCtx, {
        type: 'doughnut',
        data: {
            labels: ['All Pending', 'Cheque Issued', 'Key Received', 'Demolished'],
            datasets: [{
                data: [stats.condWhite, stats.condBlue, stats.condGreen, stats.condRed],
                backgroundColor: [
                    'rgba(255, 255, 255, 0.8)',
                    'rgba(59, 130, 246, 0.8)',
                    'rgba(34, 197, 94, 0.8)',
                    'rgba(239, 68, 68, 0.8)'
                ],
                borderWidth: 0,
            }]
        },
        options: { responsive: true, maintainAspectRatio: false, cutout: '70%', plugins: { legend: { position: 'bottom' } } }
    });

    const barCtx = document.getElementById('progressBarChart').getContext('2d');
    if (barChartInstance) barChartInstance.destroy();
    barChartInstance = new Chart(barCtx, {
        type: 'bar',
        data: {
            labels: ['Total', 'Issued', 'Received', 'Demolished'],
            datasets: [{
                label: 'Count',
                data: [stats.total, stats.issuedCount, stats.receivedCount, stats.demolishedCount],
                backgroundColor: 'rgba(59, 130, 246, 0.5)',
                borderColor: '#3b82f6',
                borderWidth: 1,
                borderRadius: 4
            }]
        },
        options: {
            responsive: true, maintainAspectRatio: false,
            plugins: { legend: { display: false } },
            scales: { y: { beginAtZero: true, grid: { color: 'rgba(255,255,255,0.05)' } }, x: { grid: { display: false } } }
        }
    });

    renderTable();
    syncMapColors();
};

const initDataEntry = () => {
    const seriesSelect = document.getElementById('series-select');
    const numberSelect = document.getElementById('annexure-select');
    
    // Clear and disable until series is chosen
    numberSelect.innerHTML = '<option value="" disabled selected>Select Series First...</option>';
    numberSelect.disabled = true;

    seriesSelect.addEventListener('change', (e) => {
        const series = e.target.value;
        numberSelect.disabled = false;
        numberSelect.innerHTML = '<option value="" disabled selected>Select an Annexure...</option>';
        
        const count = series === 'surjan' ? 400 : 211;
        for(let i=1; i<=count; i++) {
            const opt = document.createElement('option');
            opt.value = i;
            opt.textContent = `${series.charAt(0).toUpperCase() + series.slice(1)} #${i}`;
            numberSelect.appendChild(opt);
        }
        
        // Reset switches
        document.getElementById('check-issued').checked = false;
        document.getElementById('key-received').checked = false;
        document.getElementById('demolished-status').checked = false;
    });

    numberSelect.addEventListener('change', (e) => {
        const series = seriesSelect.value;
        const id = parseInt(e.target.value);
        if(!series || !id) return;
        
        const data = hutmentData[series][id];
        document.getElementById('check-issued').checked = data.issued;
        document.getElementById('key-received').checked = data.received;
        document.getElementById('demolished-status').checked = data.demolished;
    });

    document.getElementById('save-status-btn').addEventListener('click', () => {
        const series = seriesSelect.value;
        const id = parseInt(numberSelect.value);
        if (!series || !id || isNaN(id)) return alert('Please select a series and annexure first.');
        
        hutmentData[series][id] = {
            id: id,
            series: series,
            issued: document.getElementById('check-issued').checked,
            received: document.getElementById('key-received').checked,
            demolished: document.getElementById('demolished-status').checked
        };
        
        saveData(hutmentData);
        updateDashboard();
        
        const btn = document.getElementById('save-status-btn');
        const origText = btn.innerHTML;
        btn.innerHTML = '<i data-lucide="check"></i> Saved!';
        btn.style.background = '#22c55e';
        lucide.createIcons();
        setTimeout(() => {
            btn.innerHTML = origText;
            btn.style.background = '';
        }, 1500);
    });
};

const renderTable = () => {
    const tbody = document.querySelector('#updates-table tbody');
    tbody.innerHTML = '';
    
    // Only show recent/modified ones to avoid 600 rows crashing DOM
    const allItems = [...Object.values(hutmentData.surjan), ...Object.values(hutmentData.charmi)];
    const activeItems = allItems.filter(item => item.issued || item.received || item.demolished);
    
    // Fallback if none active
    if(activeItems.length === 0) {
        tbody.innerHTML = '<tr><td colspan="5" style="text-align:center; color:var(--text-secondary);">No updates recorded yet.</td></tr>';
        return;
    }

    activeItems.forEach(item => {
        const state = getConditionState(item.issued, item.received, item.demolished);
        const tr = document.createElement('tr');
        const seriesName = item.series.charAt(0).toUpperCase() + item.series.slice(1);
        tr.innerHTML = `
            <td><strong>${seriesName} #${item.id}</strong></td>
            <td>${item.issued ? '<i data-lucide="check" class="text-green-500"></i> Yes' : '-'}</td>
            <td>${item.received ? '<i data-lucide="check" class="text-green-500"></i> Yes' : '-'}</td>
            <td>${item.demolished ? '<i data-lucide="check" class="text-green-500"></i> Yes' : '-'}</td>
            <td><span class="badge ${state}">${getConditionText(state)}</span></td>
        `;
        tbody.appendChild(tr);
    });
    lucide.createIcons();
};

// --- NAVIGATION LOGIC ---
document.querySelectorAll('.nav-item').forEach(btn => {
    btn.addEventListener('click', (e) => {
        document.querySelectorAll('.nav-item').forEach(b => b.classList.remove('active'));
        e.currentTarget.classList.add('active');

        const targetId = e.currentTarget.getAttribute('data-target');
        document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
        document.getElementById(targetId).classList.add('active');
        
        if(targetId === 'map-view') {
            adjustMapOverlay();
        }

        // Close mobile menu on nav
        document.querySelector('.sidebar').classList.remove('mobile-open');
    });
});

// Mobile Menu Toggle
document.getElementById('mobile-menu-btn').addEventListener('click', () => {
    document.querySelector('.sidebar').classList.toggle('mobile-open');
});

// --- CUSTOM SVG MAP GENERATION ---
const svgOverlay = document.getElementById('map-svg-overlay');

const generateCustomMap = () => {
    svgOverlay.innerHTML = '';
    
    // Dimensions
    const charmiCols = 15;
    const surjanCols = 20;
    const boxSize = 25;
    const gap = 4;
    
    const drawGrid = (seriesData, title, startX, startY, cols) => {
        // Group label
        const text = document.createElementNS("http://www.w3.org/2000/svg", "text");
        text.setAttribute('x', startX);
        text.setAttribute('y', startY - 10);
        text.setAttribute('fill', 'white');
        text.setAttribute('font-size', '14');
        text.setAttribute('font-weight', 'bold');
        text.textContent = title;
        svgOverlay.appendChild(text);

        const items = Object.values(seriesData);
        
        items.forEach((item, index) => {
            const row = Math.floor(index / cols);
            const col = index % cols;
            
            const x = startX + (col * (boxSize + gap));
            const y = startY + (row * (boxSize + gap));
            
            const g = document.createElementNS("http://www.w3.org/2000/svg", "g");
            g.setAttribute('class', 'map-hutment slide-in-bottom');
            
            // Random sub-1s stagger for a wave effect
            g.style.animationDelay = `${(row * 0.03) + (Math.random() * 0.1)}s`;
            
            const rect = document.createElementNS("http://www.w3.org/2000/svg", "rect");
            rect.setAttribute('x', x);
            rect.setAttribute('y', y);
            rect.setAttribute('width', boxSize);
            rect.setAttribute('height', boxSize);
            rect.setAttribute('rx', 2); // rounded corners
            rect.setAttribute('data-series', item.series);
            rect.setAttribute('data-id', item.id);
            
            // Text number inside
            const t = document.createElementNS("http://www.w3.org/2000/svg", "text");
            t.setAttribute('x', x + boxSize/2);
            t.setAttribute('y', y + boxSize/2 + 4);
            t.setAttribute('text-anchor', 'middle');
            t.setAttribute('fill', '#000');
            t.setAttribute('font-size', '8');
            t.setAttribute('font-weight', 'bold');
            t.setAttribute('pointer-events', 'none');
            t.textContent = item.id;
            
            // Tooltip
            const titleEl = document.createElementNS("http://www.w3.org/2000/svg", "title");
            
            g.appendChild(rect);
            g.appendChild(t);
            g.appendChild(titleEl);
            svgOverlay.appendChild(g);
        });
    };
    
    // Charmi top block (211 items)
    drawGrid(hutmentData.charmi, "Charmi Plot (1-211)", 50, 40, charmiCols);
    
    // Surjan bottom block (400 items)
    // Calculate where Surjan should start based on rows of Charmi
    const charmiRows = Math.ceil(211 / charmiCols);
    const surjanStartY = 40 + (charmiRows * (boxSize + gap)) + 40;
    
    drawGrid(hutmentData.surjan, "Surjan Plot (1-400)", 50, surjanStartY, surjanCols);
};

const syncMapColors = () => {
    const rects = svgOverlay.querySelectorAll('rect');
    rects.forEach(rect => {
        const series = rect.getAttribute('data-series');
        const id = parseInt(rect.getAttribute('data-id'));
        if(!series || !id || !hutmentData[series]) return;
        
        const data = hutmentData[series][id];
        const stateColor = getConditionState(data.issued, data.received, data.demolished);
        
        rect.setAttribute('fill', `var(--cond-${stateColor})`);
        rect.setAttribute('stroke', `var(--cond-${stateColor}-stroke)`);
        rect.setAttribute('stroke-width', '1');
        
        const titleEl = rect.parentNode.querySelector('title');
        if(titleEl) {
            titleEl.textContent = `${series.charAt(0).toUpperCase() + series.slice(1)} #${id} - ${getConditionText(stateColor)}`;
        }
    });
};

const adjustMapOverlay = () => {
    // The total height needed for the generated map
    const viewBoxWidth = 800; // Arbitrary wide canvas
    // 211 / 15 = 15 rows. 15 * 29 = 435. Start Surjan at 515.
    // 400 / 20 = 20 rows. 20 * 29 = 580. Total height = 515 + 580 = 1095.
    const viewBoxHeight = 1200; // Increased to fit all 400 plots with padding
    svgOverlay.setAttribute('viewBox', `0 0 ${viewBoxWidth} ${viewBoxHeight}`);
};

window.addEventListener('resize', adjustMapOverlay);

document.getElementById('export-report-btn').addEventListener('click', () => {
    window.print();
});


// Initialization
initDataEntry();
generateCustomMap();
initAuth(); 
adjustMapOverlay();
