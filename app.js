// ==========================================
// Finixy AI - The "Da Vinci" Visualization Engine (v4.0 Insights)
// ==========================================

let cardCounter = 0;

// 1. CHAT HANDLER
async function handleSend() {
    const inputField = document.getElementById('user-input');
    const question = inputField.value.trim();
    if (!question) return;

    addMessage("user", question);
    inputField.value = "";
    addMessage("system", "Thinking... (Consulting D3 Specialist)");

    try {
        const response = await fetch("http://127.0.0.1:8000/analyze", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ question: question })
        });

        const result = await response.json();
        
        if (result.status === "success") {
            const history = document.getElementById('chat-history');
            const vizType = result.viz_config.type.toUpperCase();
            history.lastElementChild.innerHTML = `✅ D3 Agent selected: **${vizType}**`;
            createNewAnalyticsCard(question, result);
        } else {
            addMessage("system", "Backend Error: " + (result.detail || "Unknown error"));
        }
    } catch (error) {
        console.error(error);
        addMessage("system", "Error connecting to Server.");
    }
}

// 2. CARD GENERATOR (Updated with INSIGHTS Tab)
function createNewAnalyticsCard(question, result) {
    cardCounter++;
    const cardId = `card-${cardCounter}`;
    const feed = document.getElementById('viz-feed');
    document.getElementById('welcome-card')?.remove();

    const insights = result.insights || "No insights available.";

    const cardHTML = `
        <div id="${cardId}" class="bg-gray-800 rounded-xl border border-gray-700 shadow-xl overflow-hidden fade-in mb-6">
            <div class="bg-gray-800 p-4 border-b border-gray-700 flex justify-between items-center">
                <h3 class="font-semibold text-white">Q: ${question}</h3>
                <span class="text-xs font-mono bg-blue-900 text-blue-200 px-2 py-1 rounded">${result.viz_config.type.toUpperCase()}</span>
            </div>
            <div class="flex border-b border-gray-700 bg-gray-750">
                <button onclick="switchCardTab('${cardId}', 'chart')" id="btn-chart-${cardId}" class="tab-btn px-4 py-2 text-sm text-blue-400 font-bold border-b-2 border-blue-400 bg-gray-700">Visual</button>
                <button onclick="switchCardTab('${cardId}', 'insights')" id="btn-insights-${cardId}" class="tab-btn px-4 py-2 text-sm text-gray-400 hover:text-white">Insights 💡</button>
                <button onclick="switchCardTab('${cardId}', 'logic')" id="btn-logic-${cardId}" class="tab-btn px-4 py-2 text-sm text-gray-400 hover:text-white">Logic</button>
                <button onclick="switchCardTab('${cardId}', 'table')" id="btn-table-${cardId}" class="tab-btn px-4 py-2 text-sm text-gray-400 hover:text-white">Data</button>
            </div>
            <div class="p-4 h-[420px]">
                <div id="view-chart-${cardId}" class="view-panel h-full w-full relative">
                    <div id="d3-container-${cardId}" class="h-full w-full"></div>
                </div>
                
                <div id="view-insights-${cardId}" class="view-panel hidden h-full p-4 overflow-auto">
                    <div class="bg-gray-700/50 p-6 rounded-lg border border-gray-600">
                        <h4 class="text-blue-400 font-bold uppercase text-xs mb-4">AI Analysis</h4>
                        <div class="prose prose-invert text-gray-300 text-sm">
                            ${insights}
                        </div>
                    </div>
                </div>

                <div id="view-logic-${cardId}" class="view-panel hidden h-full flex flex-col">
                    <textarea id="sql-editor-${cardId}" class="w-full h-full bg-gray-900 text-green-400 font-mono text-sm p-4 rounded-lg resize-none">${result.sql_query}</textarea>
                    <button onclick="reRunQuery('${cardId}')" class="mt-2 bg-gray-700 hover:bg-gray-600 text-white text-sm py-2 px-4 rounded">▶ Run Code</button>
                </div>

                <div id="view-table-${cardId}" class="view-panel hidden h-full overflow-auto">
                    <table class="w-full text-left border-collapse">
                        <thead class="bg-gray-700 text-gray-300 text-xs uppercase" id="thead-${cardId}"></thead>
                        <tbody class="text-gray-400 text-sm" id="tbody-${cardId}"></tbody>
                    </table>
                </div>
            </div>
        </div>
    `;

    const wrapper = document.createElement('div');
    wrapper.innerHTML = cardHTML;
    feed.insertBefore(wrapper.firstElementChild, feed.firstChild);

    setTimeout(() => {
        renderDynamicChart(result.data, result.viz_config, `d3-container-${cardId}`);
    }, 100);

    renderTable(result.data, cardId);
}

// 3. TAB LOGIC
function switchCardTab(cardId, tabName) {
    const card = document.getElementById(cardId);
    card.querySelectorAll('.view-panel').forEach(el => el.classList.add('hidden'));
    card.querySelectorAll('.tab-btn').forEach(el => {
        el.classList.remove('text-blue-400', 'font-bold', 'border-b-2', 'border-blue-400', 'bg-gray-700');
        el.classList.add('text-gray-400');
    });
    document.getElementById(`view-${tabName}-${cardId}`).classList.remove('hidden');
    document.getElementById(`btn-${tabName}-${cardId}`).classList.add('text-blue-400', 'font-bold', 'border-b-2', 'border-blue-400', 'bg-gray-700');
}

// ==========================================
// 4. CHART CORE (Keep existing D3 functions below)
// ==========================================

function renderDynamicChart(data, config, containerId) {
    const container = d3.select(`#${containerId}`);
    container.html("");

    if (!data || data.length === 0) {
        container.html("<div class='flex items-center justify-center h-full text-gray-500'>No Data Available</div>");
        return;
    }

    const width = container.node().clientWidth;
    const height = container.node().clientHeight;
    if (width === 0 || height === 0) return;

    const margin = { top: 40, right: 30, bottom: 60, left: 60 };

    const keys = Object.keys(data[0]);
    const xKey = keys[0]; 
    const yKey = keys.find(k => !isNaN(parseFloat(data[0][k]))) || keys[1];

    const fmt = (d) => {
        const rawPrefix = config.prefix || "";
        let suffix = config.suffix || "";
        let prefix = rawPrefix;
        if (rawPrefix.includes("x")) { prefix = ""; suffix = "x"; }
        if (Math.abs(d) >= 1000000) return prefix + (d / 1000000).toFixed(1) + "M" + suffix;
        if (Math.abs(d) >= 1000) return prefix + (d / 1000).toFixed(1) + "K" + suffix;
        return prefix + d.toFixed(0) + suffix;
    };

    if (config.type === 'big_number') {
        const val = parseFloat(data[0][yKey] || data[0][xKey]);
        const suffix = config.suffix || "";
        container.html(`
            <div class="flex flex-col items-center justify-center h-full fade-in">
                <h4 class="text-gray-400 text-sm uppercase tracking-widest mb-2">${config.title}</h4>
                <div class="text-7xl font-bold text-white tracking-tight">${Math.round(val)}${suffix}</div>
                <div class="text-sm text-green-400 mt-4 bg-green-900/30 px-3 py-1 rounded-full border border-green-800">▲ Latest Estimate</div>
            </div>
        `);
        return;
    }

    const svg = container.append("svg").attr("width", width).attr("height", height).append("g").attr("transform", `translate(${margin.left},${margin.top})`);
    
    // Global Tooltip
    let tooltip = d3.select("body").select(".d3-tooltip");
    if (tooltip.empty()) {
        tooltip = d3.select("body").append("div").attr("class", "d3-tooltip")
            .style("position", "absolute").style("background", "#111827").style("color", "#fff")
            .style("padding", "8px").style("border-radius", "4px").style("opacity", 0)
            .style("pointer-events", "none").style("border", "1px solid #374151").style("z-index", "50");
    }

    svg.append("text").attr("x", (width - margin.left - margin.right) / 2).attr("y", -15).attr("text-anchor", "middle").style("fill", "#9ca3af").style("font-size", "12px").style("font-weight", "500").style("text-transform", "uppercase").text(config.title);

    if (config.type === 'treemap') return drawTreemap(svg, data, xKey, yKey, width - margin.left - margin.right, height - margin.top - margin.bottom, tooltip, fmt);
    if (config.type === 'gauge') return drawGauge(svg, data, yKey, width - margin.left - margin.right, height - margin.top - margin.bottom, tooltip, fmt);
    if (config.type === 'scatter') return drawScatter(svg, data, xKey, yKey, width - margin.left - margin.right, height - margin.top - margin.bottom, tooltip, fmt);
    if (config.type === 'waterfall') return drawWaterfall(svg, data, xKey, yKey, width - margin.left - margin.right, height - margin.top - margin.bottom, tooltip, fmt);
    if (config.type === 'donut') return drawDonut(svg, data, xKey, yKey, width - margin.left - margin.right, height - margin.top - margin.bottom, tooltip, fmt);
    if (config.type === 'area') return drawArea(svg, data, xKey, yKey, width - margin.left - margin.right, height - margin.top - margin.bottom, tooltip, fmt);
    drawBar(svg, data, xKey, yKey, width - margin.left - margin.right, height - margin.top - margin.bottom, tooltip, fmt);
}

// ... (KEEP drawGauge, drawWaterfall, drawBar, drawTreemap, drawScatter, drawDonut, drawArea, addMessage, renderTable, reRunQuery exactly as they were in the previous version) ...
// Copy pasting previous chart functions below for completeness:

function drawGauge(svg, data, yKey, width, height, tooltip, fmt) {
    let value = parseFloat(data[0][yKey]);
    let displayValue = value;
    let gaugePercent = value; 
    
    if (value <= 10) {
        gaugePercent = (value / 5) * 100; 
        if (gaugePercent > 100) gaugePercent = 100;
    }

    const radius = Math.min(width, height) / 2 - 20; 
    const g = svg.append("g").attr("transform", `translate(${width/2},${height - 10})`);
    
    const arc = d3.arc().innerRadius(radius * 0.75).outerRadius(radius).startAngle(-Math.PI/2);
    
    g.append("path").datum({endAngle: Math.PI/2}).style("fill", "#374151").attr("d", arc);
    const color = value > 1.5 ? "#10b981" : (value > 1.0 ? "#f59e0b" : "#ef4444");
    
    g.append("path").datum({endAngle: -Math.PI/2}).style("fill", color)
     .transition().duration(1500)
     .attrTween("d", function(d) {
         const i = d3.interpolate(d.endAngle, (Math.PI * (gaugePercent/100)) - (Math.PI/2));
         return function(t) { d.endAngle = i(t); return arc(d); }
     });

    g.append("text").attr("text-anchor", "middle").attr("y", -20)
        .style("fill", "white").style("font-size", "42px").style("font-weight", "bold")
        .text(displayValue.toFixed(1) + "x");
}

function drawWaterfall(svg, data, xKey, yKey, width, height, tooltip, fmt) {
    const x = d3.scaleBand().range([0, width]).domain(data.map(d => d[xKey])).padding(0.3);
    const y = d3.scaleLinear().range([height, 0]);
    
    let minVal = d3.min(data, d => parseFloat(d[yKey]));
    let maxVal = d3.max(data, d => parseFloat(d[yKey]));
    y.domain([Math.min(0, minVal * 1.2), Math.max(0, maxVal * 1.2)]);

    svg.append("g").attr("transform", `translate(0,${y(0)})`).call(d3.axisBottom(x).tickFormat(""));
       
    svg.append("g").attr("transform", `translate(0,${height})`)
       .call(d3.axisBottom(x))
       .selectAll("text").attr("transform", "translate(-10,10)rotate(-45)") 
       .style("text-anchor", "end").style("fill", "#9ca3af").style("font-size", "11px");
    
    svg.append("g").call(d3.axisLeft(y).tickFormat(fmt)).style("fill", "#9ca3af");
    svg.append("g").attr("class", "grid").call(d3.axisLeft(y).tickSize(-width).tickFormat("")).style("stroke-dasharray", "3,3").style("opacity", 0.1);

    svg.selectAll(".bar").data(data).enter().append("rect")
        .attr("x", d => x(d[xKey]))
        .attr("y", d => parseFloat(d[yKey]) >= 0 ? y(parseFloat(d[yKey])) : y(0))
        .attr("width", x.bandwidth())
        .attr("height", d => Math.abs(y(parseFloat(d[yKey])) - y(0)))
        .attr("fill", d => parseFloat(d[yKey]) >= 0 ? "#10b981" : "#ef4444")
        .attr("rx", 3)
        .on("mouseover", (e, d) => {
             const val = parseFloat(d[yKey]);
             const color = val >= 0 ? "#10b981" : "#ef4444";
             tooltip.style("opacity", 1).html(`<div style='border-left:4px solid ${color};padding-left:8px;'><div style='font-weight:bold;color:white;'>${d[xKey]}</div><div style='color:${color};font-size:1.1em;'>${fmt(val)}</div></div>`)
                    .style("left", (e.pageX+10)+"px").style("top", (e.pageY-20)+"px");
             d3.select(e.target).style("opacity", 0.8);
        })
        .on("mouseout", (e) => { d3.select(e.target).style("opacity", 1); tooltip.style("opacity", 0); });
}

function drawBar(svg, data, xKey, yKey, width, height, tooltip, fmt) {
    const x = d3.scaleBand().range([0, width]).domain(data.map(d => d[xKey])).padding(0.3);
    const y = d3.scaleLinear().range([height, 0]).domain([0, d3.max(data, d => parseFloat(d[yKey]))*1.1]);
    const color = d3.scaleOrdinal(d3.schemeSpectral[11]);

    svg.append("g").attr("transform", `translate(0,${height})`).call(d3.axisBottom(x))
       .selectAll("text").attr("transform", "translate(-10,0)rotate(-45)").style("text-anchor", "end").style("fill", "#9ca3af");
    svg.append("g").call(d3.axisLeft(y).tickFormat(fmt)).style("fill", "#9ca3af");
    svg.append("g").attr("class", "grid").call(d3.axisLeft(y).tickSize(-width).tickFormat("")).style("stroke-dasharray", "3,3").style("opacity", 0.1);

    svg.selectAll("rect").data(data).enter().append("rect")
        .attr("x", d => x(d[xKey])).attr("y", d => y(parseFloat(d[yKey])))
        .attr("width", x.bandwidth()).attr("height", d => height - y(parseFloat(d[yKey])))
        .attr("fill", (d, i) => color(i))
        .attr("rx", 3)
        .on("mouseover", (e, d) => {
            d3.select(e.target).style("opacity", 0.8);
            tooltip.style("opacity", 1).html(`<b>${d[xKey]}</b><br>${fmt(parseFloat(d[yKey]))}`).style("left", (e.pageX+10)+"px").style("top", (e.pageY-20)+"px");
        })
        .on("mouseout", (e) => { d3.select(e.target).style("opacity", 1); tooltip.style("opacity", 0); });
}

function drawTreemap(svg, data, xKey, yKey, width, height, tooltip, fmt) {
    if (!data || data.length === 0) return;
    const rootData = { name: "Root", children: data.map(d => ({ name: d[xKey], value: parseFloat(d[yKey]) })) };
    const root = d3.hierarchy(rootData).sum(d => d.value).sort((a, b) => b.value - a.value);
    d3.treemap().size([width, height]).paddingOuter(4).paddingInner(1)(root);

    const leaves = root.leaves();
    const color = d3.scaleOrdinal(d3.schemeSpectral[11]);
    const nodes = svg.selectAll("g").data(leaves).enter().append("g").attr("transform", d => `translate(${d.x0},${d.y0})`);

    nodes.append("rect")
        .attr("width", d => Math.max(0, d.x1 - d.x0)).attr("height", d => Math.max(0, d.y1 - d.y0))
        .attr("fill", (d, i) => color(i)).attr("stroke", "#1f2937").attr("rx", 4)
        .on("mouseover", (e, d) => {
            tooltip.style("opacity", 1).html(`<b>${d.data.name}</b><br>${fmt(d.data.value)}`).style("left", (e.pageX+10)+"px").style("top", (e.pageY-20)+"px");
            d3.select(e.target).style("opacity", 0.8);
        })
        .on("mouseout", (e) => { tooltip.style("opacity", 0); d3.select(e.target).style("opacity", 1); });

    nodes.append("text").attr("x", 4).attr("y", 14)
        .text(d => (d.x1 - d.x0 > 60 && d.y1 - d.y0 > 20) ? d.data.name : "")
        .style("font-size", "11px").style("font-weight", "600").style("fill", "#1f2937").style("pointer-events", "none");
}

function drawScatter(svg, data, xKey, yKey, width, height, tooltip, fmt) {
    const x = d3.scaleLinear().domain([0, d3.max(data, d => parseFloat(d[xKey]))*1.1]).range([0, width]);
    const y = d3.scaleLinear().domain([0, d3.max(data, d => parseFloat(d[yKey]))*1.1]).range([height, 0]);
    svg.append("g").attr("transform", `translate(0,${height})`).call(d3.axisBottom(x)).style("color","#6b7280");
    svg.append("g").call(d3.axisLeft(y).tickFormat(fmt)).style("color","#6b7280");
    svg.selectAll("circle").data(data).enter().append("circle")
        .attr("cx", d => x(parseFloat(d[xKey]))).attr("cy", d => y(parseFloat(d[yKey])))
        .attr("r", 5).style("fill", "#60a5fa").style("opacity", 0.7)
        .on("mouseover", (e, d) => {
            tooltip.style("opacity", 1).html(`${xKey}: ${d[xKey]}<br>${yKey}: ${fmt(d[yKey])}`).style("left", (e.pageX+10)+"px").style("top", (e.pageY-20)+"px");
        })
        .on("mouseout", () => tooltip.style("opacity", 0));
}

function drawDonut(svg, data, xKey, yKey, width, height, tooltip, fmt) {
    const radius = Math.min(width, height) / 2;
    const g = svg.append("g").attr("transform", `translate(${width/2},${height/2})`);
    const color = d3.scaleOrdinal(d3.schemeSet3);
    const pie = d3.pie().value(d => parseFloat(d[yKey]));
    const arc = d3.arc().innerRadius(radius * 0.6).outerRadius(radius);
    g.selectAll("path").data(pie(data)).enter().append("path")
       .attr("d", arc).attr("fill", d => color(d.data[xKey])).attr("stroke", "#1f2937").style("stroke-width", "2px")
       .on("mouseover", (e, d) => { tooltip.style("opacity", 1).html(`<b>${d.data[xKey]}</b><br>${fmt(d.data[yKey])}`).style("left", (e.pageX+10)+"px").style("top", (e.pageY-20)+"px"); })
       .on("mouseout", () => tooltip.style("opacity", 0));
}

function drawArea(svg, data, xKey, yKey, width, height, tooltip, fmt) {
    const x = d3.scalePoint().range([0, width]).domain(data.map(d => d[xKey]));
    const y = d3.scaleLinear().range([height, 0]).domain([0, d3.max(data, d => parseFloat(d[yKey]))*1.1]);
    const gradient = svg.append("defs").append("linearGradient").attr("id", "areaGrad").attr("x1","0%").attr("y1","0%").attr("x2","0%").attr("y2","100%");
    gradient.append("stop").attr("offset","0%").attr("stop-color","#3b82f6").attr("stop-opacity", 0.6);
    gradient.append("stop").attr("offset","100%").attr("stop-color","#3b82f6").attr("stop-opacity", 0);
    svg.append("g").attr("transform", `translate(0,${height})`).call(d3.axisBottom(x)).selectAll("text").style("display", "none");
    svg.append("g").call(d3.axisLeft(y).tickFormat(fmt));
    svg.append("path").datum(data).attr("fill", "url(#areaGrad)").attr("stroke", "#3b82f6").attr("stroke-width", 2)
       .attr("d", d3.area().x(d => x(d[xKey])).y0(y(0)).y1(d => y(parseFloat(d[yKey]))).curve(d3.curveMonotoneX));
}

function addMessage(role, text) { 
    const history = document.getElementById('chat-history');
    const msgDiv = document.createElement('div');
    msgDiv.className = role === 'user' ? "bg-blue-900 ml-auto p-3 rounded-lg text-sm max-w-[80%] mb-2" : "bg-gray-800 p-3 rounded-lg text-sm max-w-[80%] mb-2 border border-gray-700";
    msgDiv.innerHTML = text; 
    history.appendChild(msgDiv);
    history.scrollTop = history.scrollHeight;
}
function renderTable(data, cardId) { 
    const tbody = document.getElementById(`tbody-${cardId}`);
    const thead = document.getElementById(`thead-${cardId}`);
    if(!data.length) return;
    const trH = document.createElement('tr');
    Object.keys(data[0]).forEach(k => { const th = document.createElement('th'); th.className="p-2 border-b border-gray-600"; th.innerText=k; trH.appendChild(th); });
    thead.appendChild(trH);
    data.slice(0,5).forEach(r => {
        const tr = document.createElement('tr');
        Object.values(r).forEach(v => { const td = document.createElement('td'); td.className="p-2 border-b border-gray-700"; td.innerText=v; tr.appendChild(td); });
        tbody.appendChild(tr);
    });
}
async function reRunQuery(cardId) {
    const sqlEditor = document.getElementById(`sql-editor-${cardId}`);
    const newSQL = sqlEditor.value.trim();
    const btn = document.querySelector(`#view-logic-${cardId} button`);
    const originalText = btn.innerHTML;
    btn.innerHTML = "⏳ Running...";
    try {
        const response = await fetch("http://127.0.0.1:8000/execute_sql", {
            method: "POST", headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ sql: newSQL, viz_config: { type: 'bar' } }) 
        });
        const result = await response.json();
        if (result.status === "success") {
            renderDynamicChart(result.data, { type: 'bar', title: 'Manual Run' }, `d3-container-${cardId}`);
            renderTable(result.data, cardId);
            switchCardTab(cardId, 'chart');
            btn.innerHTML = "✅ Updated";
            setTimeout(() => btn.innerHTML = originalText, 2000);
        } else { alert("Error: " + result.detail); btn.innerHTML = "❌ Error"; }
    } catch (e) { console.error(e); btn.innerHTML = "❌ Error"; }
}