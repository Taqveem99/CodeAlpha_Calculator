// ================================================================
//  LOADER
// ================================================================
const loaderBar = document.getElementById('loaderBar');
const loaderPercent = document.getElementById('loaderPercent');
const loaderStatus = document.getElementById('loaderStatus');
const loaderSymbols = document.getElementById('loaderSymbols');

const syms = ['∑','∫','π','√','∞','Δ','θ','λ','±','≈','∂','ƒ','φ','Ω','μ','ℝ','∂x','²','³','√x'];
syms.forEach((s, i) => {
    const el = document.createElement('span');
    el.className = 'math-sym';
    el.textContent = s;
    el.style.left = Math.random() * 100 + '%';
    el.style.top = Math.random() * 100 + '%';
    el.style.fontSize = (Math.random() * 28 + 14) + 'px';
    el.style.animationDelay = (Math.random() * 3.5) + 's';
    el.style.animationDuration = (Math.random() * 2.5 + 2) + 's';
    loaderSymbols.appendChild(el);
});

const stages = [
    { pct: 12, text: 'Loading core modules...' },
    { pct: 28, text: 'Initializing math engine...' },
    { pct: 45, text: 'Configuring functions...' },
    { pct: 62, text: 'Building UI components...' },
    { pct: 78, text: 'Applying visual effects...' },
    { pct: 90, text: 'Finalizing...' },
    { pct: 100, text: 'Welcome to CalcPro!' },
];
let si = 0;
function runLoader() {
    if (si >= stages.length) {
        setTimeout(() => {
            document.getElementById('loader').classList.add('hidden');
            setTimeout(() => {
                document.querySelectorAll('.calc-wrapper').forEach((el, i) => {
                    setTimeout(() => el.classList.add('show'), i * 180);
                });
            }, 250);
        }, 500);
        return;
    }
    const s = stages[si];
    loaderBar.style.width = s.pct + '%';
    loaderPercent.textContent = s.pct + '%';
    loaderStatus.textContent = s.text;
    loaderStatus.classList.add('show');
    si++;
    setTimeout(runLoader, 320 + Math.random() * 350);
}
setTimeout(runLoader, 700);


// ================================================================
//  CALCULATOR ENGINE
// ================================================================
const expressionEl = document.getElementById('expression');
const resultEl = document.getElementById('result');
const modePill = document.getElementById('modePill');
const memBadge = document.getElementById('memBadge');
const ansBadge = document.getElementById('ansBadge');
const degBtn = document.getElementById('degBtn');
const historyList = document.getElementById('historyList');

let currentExpression = '';
let currentResult = '0';
let justEvaluated = false;
let isDegree = true;
let memory = 0;
let lastAnswer = null; // ANS storage
let history = [];

// ---- TABS ----
document.querySelectorAll('.calc-tab').forEach(tab => {
    tab.addEventListener('click', () => {
        document.querySelectorAll('.calc-tab').forEach(t => t.classList.remove('active'));
        tab.classList.add('active');
        const target = tab.dataset.tab;
        document.getElementById('panel-basic').style.display = target === 'basic' ? '' : 'none';
        document.getElementById('panel-scientific').style.display = target === 'scientific' ? '' : 'none';
        const hp = document.getElementById('panel-history');
        if (target === 'history') {
            hp.style.display = 'block';
            setTimeout(() => hp.classList.add('open'), 10);
        } else {
            hp.classList.remove('open');
            setTimeout(() => { if (!hp.classList.contains('open')) hp.style.display = 'none'; }, 500);
        }
    });
});

// ---- RIPPLE ----
document.querySelectorAll('.calc-btn').forEach(btn => {
    btn.addEventListener('click', function(e) {
        const rip = document.createElement('span');
        rip.className = 'ripple';
        const r = this.getBoundingClientRect();
        const sz = Math.max(r.width, r.height) * 2;
        rip.style.width = rip.style.height = sz + 'px';
        rip.style.left = (e.clientX - r.left - sz/2) + 'px';
        rip.style.top = (e.clientY - r.top - sz/2) + 'px';
        this.appendChild(rip);
        setTimeout(() => rip.remove(), 650);
    });
});

// ---- DISPLAY ----
function updateDisplay() {
    expressionEl.textContent = currentExpression;
    resultEl.textContent = currentResult;
    resultEl.classList.remove('error', 'computing');
    // Auto-scroll expression to end
    expressionEl.scrollLeft = expressionEl.scrollWidth;
    resultEl.scrollLeft = resultEl.scrollWidth;
}

function flashResult() {
    resultEl.classList.remove('flash');
    void resultEl.offsetWidth;
    resultEl.classList.add('flash');
}

// ---- FORMAT ----
function formatNumber(num) {
    if (typeof num === 'string') return num;
    if (isNaN(num) || !isFinite(num)) return 'Error';
    if (Math.abs(num) > 1e15 || (Math.abs(num) < 1e-10 && num !== 0)) {
        return num.toExponential(8).replace(/\.?0+e/, 'e');
    }
    const str = parseFloat(num.toPrecision(12)).toString();
    const parts = str.split('.');
    parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return parts.join('.');
}

// ---- FACTORIAL ----
function factorial(n) {
    if (n < 0) return NaN;
    if (n === 0 || n === 1) return 1;
    if (n > 170) return Infinity;
    if (!Number.isInteger(n)) return gamma(n + 1);
    let r = 1;
    for (let i = 2; i <= n; i++) r *= i;
    return r;
}
function gamma(z) {
    if (z < 0.5) return Math.PI / (Math.sin(Math.PI * z) * gamma(1 - z));
    z -= 1;
    const g = 7;
    const c = [0.99999999999980993,676.5203681218851,-1259.1392167224028,771.32342877765313,-176.61502916214059,12.507343278686905,-0.13857109526572012,9.9843695780195716e-6,1.5056327351493116e-7];
    let x = c[0];
    for (let i = 1; i < g + 2; i++) x += c[i] / (z + i);
    const t = z + g + 0.5;
    return Math.sqrt(2 * Math.PI) * Math.pow(t, z + 0.5) * Math.exp(-t) * x;
}

// ---- PREPARE & EVALUATE ----
function prepareExpression(expr) {
    let p = expr;
    // Factorial
    p = p.replace(/([\d.]+)!/g, 'factorial($1)');
    // Operators
    p = p.replace(/×/g, '*');
    p = p.replace(/÷/g, '/');
    p = p.replace(/−/g, '-');
    // Degree mode trig wrapping
    if (isDegree) {
        p = p.replace(/sin\(/g, '__sinD(');
        p = p.replace(/cos\(/g, '__cosD(');
        p = p.replace(/tan\(/g, '__tanD(');
        p = p.replace(/asin\(/g, '__asinD(');
        p = p.replace(/acos\(/g, '__acosD(');
        p = p.replace(/atan\(/g, '__atanD(');
    }
    // ln -> log (natural)
    p = p.replace(/\bln\(/g, 'log(');
    // Implicit multiplication
    p = p.replace(/(\d)(pi|e\b)/g, '$1*$2');
    p = p.replace(/(\d)\(/g, '$1*(');
    p = p.replace(/\)(\d)/g, ')*$1');
    p = p.replace(/\)\(/g, ')*(');
    p = p.replace(/(pi|e)(\d)/g, '$1*$2');
    p = p.replace(/(pi|e)\(/g, '$1*(');
    return p;
}

function evaluate(expr) {
    try {
        let prepared = prepareExpression(expr);
        const d2r = x => x * (Math.PI / 180);
        const r2d = x => x * (180 / Math.PI);
        const scope = {
            pi: Math.PI, e: Math.E,
            __sinD: x => Math.sin(d2r(x)),
            __cosD: x => Math.cos(d2r(x)),
            __tanD: x => Math.tan(d2r(x)),
            __asinD: x => r2d(Math.asin(x)),
            __acosD: x => r2d(Math.acos(x)),
            __atanD: x => r2d(Math.atan(x)),
            factorial, sqrt: Math.sqrt, cbrt: Math.cbrt,
            log: Math.log10, log2: Math.log2, ln: Math.log,
            abs: Math.abs,
        };
        return math.evaluate(prepared, scope);
    } catch (e) { return null; }
}

// ---- LIVE PREVIEW ----
function livePreview() {
    if (!currentExpression) { currentResult = '0'; updateDisplay(); return; }
    resultEl.classList.add('computing');
    const r = evaluate(currentExpression);
    if (r !== null && !isNaN(r) && isFinite(r)) {
        currentResult = formatNumber(r);
    }
    updateDisplay();
}

// ---- HISTORY ----
function addHistory(expr, result) {
    history.unshift({ expr, result });
    if (history.length > 50) history.pop();
    renderHistory();
}
function renderHistory() {
    if (!history.length) {
        historyList.innerHTML = '<div class="history-empty"><i class="fa-solid fa-clock-rotate-left"></i>No calculations yet</div>';
        return;
    }
    historyList.innerHTML = history.map((item, i) => `
        <div class="history-item" data-index="${i}">
            <div class="history-expr">${item.expr}</div>
            <div class="history-result">= ${item.result}</div>
        </div>
    `).join('') + '<button class="history-clear-btn" id="clearHistoryBtn"><i class="fa-solid fa-trash-can mr-1"></i> Clear All History</button>';

    historyList.querySelectorAll('.history-item').forEach(item => {
        item.addEventListener('click', () => {
            const idx = parseInt(item.dataset.index);
            currentExpression = history[idx].result.replace(/,/g, '');
            currentResult = history[idx].result;
            justEvaluated = true;
            updateDisplay();
            flashResult();
            showToast('Value recalled');
        });
    });
    const clearBtn = document.getElementById('clearHistoryBtn');
    if (clearBtn) clearBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        history = [];
        renderHistory();
        showToast('History cleared');
    });
}

// ---- TOAST ----
function showToast(msg) {
    const t = document.getElementById('toast');
    document.getElementById('toastMsg').textContent = msg;
    t.classList.add('show');
    clearTimeout(t._timer);
    t._timer = setTimeout(() => t.classList.remove('show'), 2000);
}

// ---- SMART BACKSPACE ----
function smartBackspace() {
    if (!currentExpression) return;
    // Check function names
    const funcNames = ['asin(','acos(','atan(','log2(','sqrt(','cbrt(','sin(','cos(','tan(','log(','abs(','ln('];
    for (const fn of funcNames) {
        if (currentExpression.endsWith(fn)) {
            currentExpression = currentExpression.slice(0, -fn.length);
            return;
        }
    }
    // Check "pi" or "e" or "ANS"
    if (currentExpression.endsWith('pi')) { currentExpression = currentExpression.slice(0, -2); return; }
    if (currentExpression.endsWith('ANS')) { currentExpression = currentExpression.slice(0, -3); return; }
    // Default: remove 1 char
    currentExpression = currentExpression.slice(0, -1);
}

// ---- BUTTON ACTIONS ----
document.querySelectorAll('.calc-btn').forEach(btn => {
    btn.addEventListener('click', () => {
        const action = btn.dataset.action;
        const val = btn.dataset.val;

        switch (action) {
            case 'number':
                if (justEvaluated) { currentExpression = ''; justEvaluated = false; }
                currentExpression += val;
                livePreview();
                break;

            case 'operator':
                if (justEvaluated) justEvaluated = false;
                currentExpression += val;
                livePreview();
                break;

            case 'decimal':
                if (justEvaluated) { currentExpression = '0'; justEvaluated = false; }
                currentExpression += '.';
                livePreview();
                break;

            case 'equals': {
                if (!currentExpression) break;
                const eqResult = evaluate(currentExpression);
                if (eqResult !== null && !isNaN(eqResult) && isFinite(eqResult)) {
                    const formatted = formatNumber(eqResult);
                    addHistory(currentExpression, formatted);
                    expressionEl.textContent = currentExpression + ' =';
                    currentResult = formatted;
                    lastAnswer = eqResult; // Store for ANS
                    ansBadge.classList.add('show');
                    currentExpression = formatted.replace(/,/g, '');
                    justEvaluated = true;
                    flashResult();
                } else {
                    currentResult = 'Error';
                    resultEl.classList.add('error');
                    justEvaluated = true;
                }
                updateDisplay();
                return;
            }

            case 'clear':
                currentExpression = '';
                currentResult = '0';
                justEvaluated = false;
                updateDisplay();
                return;

            case 'backspace':
                if (justEvaluated) {
                    currentExpression = '';
                    currentResult = '0';
                    justEvaluated = false;
                } else {
                    smartBackspace();
                    livePreview();
                }
                updateDisplay();
                return;

            case 'percent':
                if (currentExpression) {
                    const pr = evaluate(currentExpression);
                    if (pr !== null) {
                        currentExpression = String(pr / 100);
                        currentResult = formatNumber(pr / 100);
                        justEvaluated = true;
                    }
                }
                updateDisplay();
                return;

            case 'negate':
                if (currentExpression) {
                    currentExpression = currentExpression.startsWith('-')
                        ? currentExpression.slice(1)
                        : '-' + currentExpression;
                    livePreview();
                }
                updateDisplay();
                return;

            case 'ans':
                // Insert the last answer into expression
                if (lastAnswer !== null) {
                    if (justEvaluated) { currentExpression = ''; justEvaluated = false; }
                    const ansStr = String(lastAnswer);
                    currentExpression += ansStr;
                    ansBadge.classList.add('show');
                    livePreview();
                    showToast('ANS = ' + formatNumber(lastAnswer));
                } else {
                    showToast('No previous answer');
                }
                updateDisplay();
                return;

            case 'func':
                if (justEvaluated && val.includes('(')) {
                    currentExpression = val;
                    justEvaluated = false;
                } else {
                    currentExpression += val;
                }
                livePreview();
                break;

            case 'square': {
                if (currentExpression) {
                    const sqE = '(' + currentExpression + ')^2';
                    const sqR = evaluate(sqE);
                    if (sqR !== null) {
                        const f = formatNumber(sqR);
                        addHistory(currentExpression + '²', f);
                        expressionEl.textContent = currentExpression + '² =';
                        currentResult = f;
                        lastAnswer = sqR; ansBadge.classList.add('show');
                        currentExpression = String(sqR);
                        justEvaluated = true; flashResult();
                    }
                }
                updateDisplay(); return;
            }

            case 'cube': {
                if (currentExpression) {
                    const cbE = '(' + currentExpression + ')^3';
                    const cbR = evaluate(cbE);
                    if (cbR !== null) {
                        const f = formatNumber(cbR);
                        addHistory(currentExpression + '³', f);
                        expressionEl.textContent = currentExpression + '³ =';
                        currentResult = f;
                        lastAnswer = cbR; ansBadge.classList.add('show');
                        currentExpression = String(cbR);
                        justEvaluated = true; flashResult();
                    }
                }
                updateDisplay(); return;
            }

            case 'factorial': {
                if (currentExpression) {
                    const fe = currentExpression + '!';
                    const fr = evaluate(fe);
                    if (fr !== null && !isNaN(fr) && isFinite(fr)) {
                        const f = formatNumber(fr);
                        addHistory(fe, f);
                        expressionEl.textContent = fe + ' =';
                        currentResult = f;
                        lastAnswer = fr; ansBadge.classList.add('show');
                        currentExpression = String(fr);
                        justEvaluated = true; flashResult();
                    } else {
                        currentResult = 'Error';
                        resultEl.classList.add('error');
                        justEvaluated = true;
                    }
                }
                updateDisplay(); return;
            }

            case 'power':
                if (justEvaluated) justEvaluated = false;
                currentExpression += '^';
                livePreview();
                break;

            case 'constant':
                if (justEvaluated) { currentExpression = ''; justEvaluated = false; }
                currentExpression += val === 'pi' ? 'pi' : 'e';
                livePreview();
                break;

            case 'paren':
                if (justEvaluated && val === '(') { currentExpression = ''; justEvaluated = false; }
                currentExpression += val;
                livePreview();
                break;

            case 'abs':
                if (justEvaluated) { currentExpression = 'abs(' + currentExpression + ')'; justEvaluated = false; }
                else { currentExpression += 'abs('; }
                livePreview();
                break;

            case 'mc':
                memory = 0; memBadge.classList.remove('show');
                showToast('Memory cleared'); return;

            case 'mr':
                if (memory !== 0) {
                    if (justEvaluated) { currentExpression = String(memory); justEvaluated = false; }
                    else { currentExpression += String(memory); }
                    livePreview();
                }
                updateDisplay(); return;

            case 'mplus': {
                if (currentExpression) {
                    const mr = evaluate(currentExpression);
                    if (mr !== null) {
                        memory += mr;
                        memBadge.classList.add('show');
                        showToast('M+ = ' + formatNumber(memory));
                    }
                }
                return;
            }

            case 'mminus': {
                if (currentExpression) {
                    const mr = evaluate(currentExpression);
                    if (mr !== null) {
                        memory -= mr;
                        memBadge.classList.add('show');
                        showToast('M− = ' + formatNumber(memory));
                    }
                }
                return;
            }

            case 'deg':
                isDegree = !isDegree;
                degBtn.textContent = isDegree ? 'DEG' : 'RAD';
                degBtn.style.color = isDegree ? 'var(--brand)' : 'var(--ans-color)';
                degBtn.style.background = isDegree ? 'var(--brand-dim)' : 'var(--ans-dim)';
                modePill.innerHTML = `<i class="fa-solid fa-circle text-[4px]"></i> ${isDegree ? 'DEG' : 'RAD'}`;
                showToast('Switched to ' + (isDegree ? 'Degree' : 'Radian') + ' mode');
                return;
        }
        updateDisplay();
    });
});


// ================================================================
//  KEYBOARD
// ================================================================
document.addEventListener('keydown', (e) => {
    const k = e.key;
    if ('0123456789.+-*/%^'.includes(k) || ['Enter','Escape','Backspace','Delete'].includes(k) || k.toLowerCase() === 'a') {
        e.preventDefault();
    }

    if (k >= '0' && k <= '9') {
        if (justEvaluated) { currentExpression = ''; justEvaluated = false; }
        currentExpression += k; livePreview(); updateDisplay();
    } else if (k === '.') {
        if (justEvaluated) { currentExpression = '0'; justEvaluated = false; }
        currentExpression += '.'; livePreview(); updateDisplay();
    } else if (k === '+') {
        if (justEvaluated) justEvaluated = false;
        currentExpression += '+'; livePreview(); updateDisplay();
    } else if (k === '-') {
        if (justEvaluated) justEvaluated = false;
        currentExpression += '-'; livePreview(); updateDisplay();
    } else if (k === '*') {
        if (justEvaluated) justEvaluated = false;
        currentExpression += '×'; livePreview(); updateDisplay();
    } else if (k === '/') {
        if (justEvaluated) justEvaluated = false;
        currentExpression += '÷'; livePreview(); updateDisplay();
    } else if (k === '%') {
        if (currentExpression) {
            const pr = evaluate(currentExpression);
            if (pr !== null) {
                currentExpression = String(pr / 100);
                currentResult = formatNumber(pr / 100);
                justEvaluated = true;
            }
        }
        updateDisplay();
    } else if (k === '^') {
        if (justEvaluated) justEvaluated = false;
        currentExpression += '^'; livePreview(); updateDisplay();
    } else if (k === '(' || k === ')') {
        if (justEvaluated && k === '(') { currentExpression = ''; justEvaluated = false; }
        currentExpression += k; livePreview(); updateDisplay();
    } else if (k === 'Enter' || k === '=') {
        if (!currentExpression) return;
        const eqResult = evaluate(currentExpression);
        if (eqResult !== null && !isNaN(eqResult) && isFinite(eqResult)) {
            const formatted = formatNumber(eqResult);
            addHistory(currentExpression, formatted);
            expressionEl.textContent = currentExpression + ' =';
            currentResult = formatted;
            lastAnswer = eqResult; ansBadge.classList.add('show');
            currentExpression = formatted.replace(/,/g, '');
            justEvaluated = true; flashResult();
        } else {
            currentResult = 'Error'; resultEl.classList.add('error');
            justEvaluated = true;
        }
        updateDisplay();
    } else if (k === 'Escape') {
        currentExpression = ''; currentResult = '0'; justEvaluated = false; updateDisplay();
    } else if (k === 'Backspace' || k === 'Delete') {
        if (justEvaluated) {
            currentExpression = ''; currentResult = '0'; justEvaluated = false;
        } else {
            smartBackspace(); livePreview();
        }
        updateDisplay();
    } else if (k.toLowerCase() === 'a') {
        // ANS via keyboard
        if (lastAnswer !== null) {
            if (justEvaluated) { currentExpression = ''; justEvaluated = false; }
            currentExpression += String(lastAnswer);
            ansBadge.classList.add('show');
            livePreview();
            showToast('ANS = ' + formatNumber(lastAnswer));
        }
        updateDisplay();
    }
});


// ================================================================
//  THEME
// ================================================================
const themeToggle = document.getElementById('themeToggle');
const themeIcon = document.getElementById('themeIcon');
themeToggle.addEventListener('click', () => {
    const html = document.documentElement;
    const next = html.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    html.setAttribute('data-theme', next);
    themeIcon.className = next === 'dark' ? 'fa-solid fa-moon text-xs' : 'fa-solid fa-sun text-xs';
    localStorage.setItem('calc-theme', next);
});
const saved = localStorage.getItem('calc-theme');
if (saved) {
    document.documentElement.setAttribute('data-theme', saved);
    themeIcon.className = saved === 'dark' ? 'fa-solid fa-moon text-xs' : 'fa-solid fa-sun text-xs';
}

updateDisplay();