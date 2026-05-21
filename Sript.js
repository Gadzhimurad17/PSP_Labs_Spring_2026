// ========== Калькулятор ==========
let a = '';
let b = '';
let op = null;
let shouldReset = false;
const screen = document.getElementById("screen");
const historyDiv = document.getElementById("history");

// ========== UNDO / REDO СТЕК ==========
const MAX_STACK = 30;
let undoStack = [];
let redoStack = [];

function updateHistory() {
    if (op === null) {
        if (a === '') {
            historyDiv.innerHTML = '';
        } else {
            historyDiv.innerHTML = a;
        }
    } else {
        if (b !== '') {
            historyDiv.innerHTML = `${a} ${op} ${b}`;
        } else {
            historyDiv.innerHTML = `${a} ${op}`;
        }
    }
}

function saveState() {
    const state = { a, b, op, shouldReset, screenValue: screen.innerHTML };
    undoStack.push(state);
    if (undoStack.length > MAX_STACK) undoStack.shift();
    redoStack = [];
}

function restoreState(state) {
    if (!state) return;
    a = state.a;
    b = state.b;
    op = state.op;
    shouldReset = state.shouldReset;
    screen.innerHTML = state.screenValue;
    updateHistory();
}

function undo() {
    if (undoStack.length === 0) return;
    const currentState = { a, b, op, shouldReset, screenValue: screen.innerHTML };
    redoStack.push(currentState);
    if (redoStack.length > MAX_STACK) redoStack.shift();
    const prevState = undoStack.pop();
    restoreState(prevState);
}

function redo() {
    if (redoStack.length === 0) return;
    const nextState = redoStack.pop();
    if (!nextState) return;
    const currentState = { a, b, op, shouldReset, screenValue: screen.innerHTML };
    undoStack.push(currentState);
    if (undoStack.length > MAX_STACK) undoStack.shift();
    restoreState(nextState);
}

function withSave(fn) {
    return function(...args) {
        saveState();
        fn(...args);
        updateHistory();
    };
}

// ========== ОСНОВНЫЕ ФУНКЦИИ ==========
function addDigitImpl(d) {
    if (shouldReset) {
        if (!op) a = '';
        else b = '';
        shouldReset = false;
    }
    if (!op) {
        if (a.length < 12) { a += d; screen.innerHTML = a || '0'; }
    } else {
        if (b.length < 12) { b += d; screen.innerHTML = b || '0'; }
    }
}

function addDotImpl() {
    if (shouldReset) {
        if (!op) a = '0';
        else b = '0';
        shouldReset = false;
    }
    if (!op) {
        if (!a.includes('.')) { if (a === '') a = '0'; a += '.'; screen.innerHTML = a; }
    } else {
        if (!b.includes('.')) { if (b === '') b = '0'; b += '.'; screen.innerHTML = b; }
    }
}

function setOpImpl(operation) {
    if (b !== '') calculateImpl();
    if (a === '') return;
    op = operation;
    shouldReset = false;
}

function squareImpl() {
    if (!op) {
        if (a === '') return;
        let val = +a;
        if (isNaN(val)) { a = ''; screen.innerHTML = 'Ошибка'; resetSilent(); updateHistory(); return; }
        a = String(val ** 2);
        screen.innerHTML = a;
    } else {
        if (b === '') return;
        let val = +b;
        if (isNaN(val)) { b = ''; screen.innerHTML = 'Ошибка'; resetSilent(); updateHistory(); return; }
        b = String(val ** 2);
        screen.innerHTML = b;
    }
}

function calculateImpl() {
    if (a === '' || !op) return;
    if (b === '' && op) return;
    let numA = +a, numB = +b, res = 0;
    if (op === '+') res = numA + numB;
    else if (op === '-') res = numA - numB;
    else if (op === '*') res = numA * numB;
    else if (op === '/') {
        if (numB === 0) {
            screen.innerHTML = '❌ ДЕЛЕНИЕ НА НОЛЬ';
            a = ''; b = ''; op = null; shouldReset = false;
            updateHistory();
            setTimeout(() => {
                if (screen.innerHTML === '❌ ДЕЛЕНИЕ НА НОЛЬ') screen.innerHTML = '0';
                updateHistory();
            }, 1200);
            return;
        }
        res = numA / numB;
    }
    if (Number.isFinite(res)) res = parseFloat(res.toFixed(8));
    else { screen.innerHTML = 'Ошибка Измерения'; resetSilent(); updateHistory(); return; }

    historyDiv.innerHTML = `${a} ${op} ${b} = ${res}`;
    a = String(res);
    b = '';
    op = null;
    shouldReset = true;
    screen.innerHTML = a;
}

function clearAllImpl() {
    a = '';
    b = '';
    op = null;
    shouldReset = false;
    screen.innerHTML = '0';
}

function backspaceImpl() {
    if (shouldReset) {
        if (!op) a = '';
        else b = '';
        shouldReset = false;
    }
    if (!op) {
        if (a.length > 0) {
            a = a.slice(0, -1);
            screen.innerHTML = a === '' ? '0' : a;
        }
    } else {
        if (b.length > 0) {
            b = b.slice(0, -1);
            screen.innerHTML = b === '' ? '0' : b;
        }
    }
}

// ========== СМЕНА ЗНАКА ==========
function toggleSignImpl() {
    if (!op) {
        if (a === '') return;
        let val = +a;
        val = -val;
        a = String(val);
        screen.innerHTML = a;
    } else {
        if (b === '') return;
        let val = +b;
        val = -val;
        b = String(val);
        screen.innerHTML = b;
    }
}

function resetSilent() {
    a = '';
    b = '';
    op = null;
    shouldReset = false;
}

// Обёрнутые функции для вызова из HTML
window.addDigit = withSave(addDigitImpl);
window.addDot = withSave(addDotImpl);
window.setOp = withSave(setOpImpl);
window.square = withSave(squareImpl);
window.calculate = function() {
    saveState();
    calculateImpl();
    updateHistory();
};
window.clearAll = withSave(clearAllImpl);
window.backspace = withSave(backspaceImpl);
window.toggleSign = withSave(toggleSignImpl);
window.undo = undo;
window.redo = redo;

// ========== ПОДДЕРЖКА КЛАВИАТУРЫ ==========
function handleKeyboard(e) {
    const key = e.key;
    if (/^[0-9]$/.test(key)) {
        e.preventDefault();
        window.addDigit(key);
    }
    else if (key === '.' || key === ',') {
        e.preventDefault();
        window.addDot();
    }
    else if (key === '+') {
        e.preventDefault();
        window.setOp('+');
    }
    else if (key === '-') {
        e.preventDefault();
        window.setOp('-');
    }
    else if (key === '*') {
        e.preventDefault();
        window.setOp('*');
    }
    else if (key === '/') {
        e.preventDefault();
        window.setOp('/');
    }
    else if (key === 'Enter' || key === '=') {
        e.preventDefault();
        window.calculate();
    }
    else if (key === 'Escape') {
        e.preventDefault();
        window.clearAll();
    }
    else if (key === 'Backspace') {
        e.preventDefault();
        window.backspace();
    }
    else if (key === 'x' || key === 'X' || key === '²') {
        e.preventDefault();
        window.square();
    }
    // Смена знака по клавише _ (минус на цифровой клавиатуре) или ± (нестандартно)
    else if (key === '_' || key === '±') {
        e.preventDefault();
        window.toggleSign();
    }
    else if ((e.ctrlKey || e.metaKey) && key === 'z' && !e.shiftKey) {
        e.preventDefault();
        window.undo();
    }
    else if ((e.ctrlKey || e.metaKey) && (key === 'y' || (key === 'z' && e.shiftKey))) {
        e.preventDefault();
        window.redo();
    }
}

window.addEventListener('keydown', handleKeyboard);

// ========== ПЕРЕКЛЮЧЕНИЕ СТРАНИЦ ==========
function showPage(pageName) {
    document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
    document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
    document.getElementById('page-' + pageName).classList.add('active');
    if (pageName === 'calc') document.querySelectorAll('.tab')[0].classList.add('active');
    else document.querySelectorAll('.tab')[1].classList.add('active');
}

window.addEventListener('load', () => {
    clearAllImpl();
    saveState();
    updateHistory();
});
