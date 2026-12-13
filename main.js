const FOLDERS = [
    { id: 'about',      title: 'About Me',   img: 'folder.png',       link: 'about.html' },
    { id: 'experience', title: 'Experience', img: 'folder_multi.png', link: 'experience.html' },
    { id: 'skills',     title: 'Skills',     img: 'folder_multi.png', link: 'skills.html' },
    { id: 'education',  title: 'Education',  img: 'folder_edu.png',   link: 'education.html' },
    { id: 'contact',    title: 'Contact',    img: 'folder_blue.png',  link: 'contact.html' }
];
const PROPERTIES = { id: 'properties', title: 'System Properties', link: 'properties.html', small: true };
const RESUME_URL = 'https://pub-7b952324cae042bb95f046b34f4efcf2.r2.dev/leo_%20resume_2027.pdf';
const IMG_PATH = 'assets/images/';
const WALLPAPERS = ['#018184', '#000080', '#3a6ea5', '#5a4a7a', '#2f4f2f', '#404040'];

const windows = new Map();   // id -> { el, task, folder }
let zTop = 10;
let openCount = 0;

window.addEventListener('load', () => {
    applyWallpaper(Number(localStorage.getItem('wallpaper') || 0));
    addFolders();
    buildStartMenu();
    setupMenus();
    setupSoundToggle();
    startClock();
    boot();
});

/* =========================== BOOT =========================== */

function boot() {
    const bar = document.getElementById('progress-bar');
    const text = document.getElementById('progress-text');
    const DURATION = 1800;
    const start = performance.now();
    const step = () => {
        const width = Math.min(100, (performance.now() - start) / DURATION * 100);
        bar.style.width = width + '%';
        text.textContent = Math.floor(width) + '%';
        if (width < 100) setTimeout(step, 30);
        else waitForStart();
    };
    step();
}

function waitForStart() {
    document.getElementById('loader-content').style.display = 'none';
    closeMenus();
    openWindow(FOLDERS[0]);
    Sound.startup();
}

/* =========================== DESKTOP =========================== */

function addFolders() {
    const container = document.querySelector('.folders');
    FOLDERS.forEach(folder => {
        const el = document.createElement('button');
        el.className = 'folder';
        el.type = 'button';
        el.dataset.id = folder.id;
        el.innerHTML = `<img src="${IMG_PATH + folder.img}" alt=""><h4>${folder.title}</h4>`;
        el.addEventListener('click', () => openWindow(folder));
        container.appendChild(el);
    });

    const resume = document.createElement('a');
    resume.className = 'folder';
    resume.href = RESUME_URL;
    resume.target = '_blank';
    resume.rel = 'noopener';
    resume.innerHTML = `<img src="${IMG_PATH}pdf.svg" alt=""><h4>Resume.pdf</h4>`;
    resume.addEventListener('click', () => Sound.open());
    container.appendChild(resume);
}

function applyWallpaper(i) {
    i = i % WALLPAPERS.length;
    document.getElementById('home').style.backgroundColor = WALLPAPERS[i];
    localStorage.setItem('wallpaper', i);
}

/* =========================== WINDOWS =========================== */

function openWindow(folder) {
    const existing = windows.get(folder.id);
    if (existing) {
        restore(existing);
        return;
    }
    Sound.open();

    const home = document.getElementById('home');
    const el = document.createElement('div');
    el.className = 'window' + (folder.small ? ' small' : '');
    el.innerHTML = `
        <div class="page-header">
            <h2></h2>
            <div class="window-buttons">
                <button type="button" data-btn="min" aria-label="Minimize">_</button>
                <button type="button" data-btn="max" aria-label="Maximize">&#9633;</button>
                <button type="button" data-btn="close" aria-label="Close">X</button>
            </div>
        </div>
        <iframe src="pages/${folder.link}" title="${folder.title}"></iframe>`;
    el.querySelector('h2').textContent = folder.title;
    document.getElementById('windows').appendChild(el);

    // Centre the window, cascading each new one a little down and right.
    const offset = (openCount++ % 6) * 28;
    el.style.left = Math.max(0, (home.clientWidth - el.offsetWidth) / 2 + offset) + 'px';
    el.style.top = Math.max(0, 10 + offset) + 'px';

    const task = document.createElement('button');
    task.type = 'button';
    task.className = 'task-button';
    task.textContent = folder.title;
    document.getElementById('task-buttons').appendChild(task);

    const win = { el, task, folder };
    windows.set(folder.id, win);

    el.addEventListener('pointerdown', () => focusWindow(win));
    el.querySelector('[data-btn="min"]').addEventListener('click', () => minimize(win));
    el.querySelector('[data-btn="max"]').addEventListener('click', () => toggleMax(win));
    el.querySelector('[data-btn="close"]').addEventListener('click', () => closeWindow(win));
    el.querySelector('.page-header').addEventListener('dblclick', e => {
        if (!e.target.closest('.window-buttons')) toggleMax(win);
    });
    task.addEventListener('click', () => {
        const isFront = task.classList.contains('active');
        isFront ? minimize(win) : restore(win);
    });

    makeDraggable(win);
    focusWindow(win);
}

function focusWindow(win) {
    if (!win || win.el.classList.contains('minimized')) return;
    win.el.style.zIndex = ++zTop;
    windows.forEach(w => {
        const active = w === win;
        w.el.classList.toggle('inactive', !active);
        w.task.classList.toggle('active', active);
    });
    document.querySelectorAll('.folder').forEach(f =>
        f.classList.toggle('selected', f.dataset.id === win.folder.id));
}

function topWindow() {
    let top = null;
    windows.forEach(w => {
        if (w.el.classList.contains('minimized')) return;
        if (!top || Number(w.el.style.zIndex) > Number(top.el.style.zIndex)) top = w;
    });
    return top;
}

function focusTopOrNone() {
    const top = topWindow();
    if (top) return focusWindow(top);
    windows.forEach(w => w.task.classList.remove('active'));
    document.querySelectorAll('.folder').forEach(f => f.classList.remove('selected'));
}

function restore(win) {
    win.el.classList.remove('minimized');
    focusWindow(win);
}

function minimize(win) {
    Sound.minimize();
    win.el.classList.add('minimized');
    win.task.classList.remove('active');
    focusTopOrNone();
}

function toggleMax(win) {
    win.el.classList.toggle('maximized');
}

function closeWindow(win) {
    Sound.close();
    win.el.remove();
    win.task.remove();
    windows.delete(win.folder.id);
    focusTopOrNone();
}

function makeDraggable(win) {
    const home = document.getElementById('home');
    const { el } = win;
    const header = el.querySelector('.page-header');
    let dragging = false, startX = 0, startY = 0, startL = 0, startT = 0;

    header.addEventListener('pointerdown', e => {
        if (e.target.closest('.window-buttons')) return;
        if (e.button !== 0 && e.pointerType !== 'touch') return;
        if (el.classList.contains('maximized')) return;
        dragging = true;
        header.setPointerCapture(e.pointerId);
        home.classList.add('dragging');
        startX = e.clientX;
        startY = e.clientY;
        startL = el.offsetLeft;
        startT = el.offsetTop;
        e.preventDefault();
    });

    header.addEventListener('pointermove', e => {
        if (!dragging) return;
        const maxL = home.clientWidth - el.offsetWidth;
        const maxT = home.clientHeight - header.offsetHeight;
        el.style.left = Math.max(0, Math.min(startL + e.clientX - startX, maxL)) + 'px';
        el.style.top = Math.max(0, Math.min(startT + e.clientY - startY, maxT)) + 'px';
    });

    const stopDrag = e => {
        if (!dragging) return;
        dragging = false;
        home.classList.remove('dragging');
        try { header.releasePointerCapture(e.pointerId); } catch (_) {}
    };
    header.addEventListener('pointerup', stopDrag);
    header.addEventListener('pointercancel', stopDrag);
}

/* =========================== MENUS =========================== */

function buildStartMenu() {
    const items = document.querySelector('#start-menu .start-items');
    const add = (label, icon, onClick) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.innerHTML = `<span class="menu-icon">${icon}</span>${label}`;
        b.addEventListener('click', () => { closeMenus(); onClick(); });
        items.appendChild(b);
    };
    const icons = { about: '&#128100;', experience: '&#128188;', skills: '&#128295;', education: '&#127891;', contact: '&#9993;' };
    FOLDERS.forEach(f => add(f.title, icons[f.id], () => openWindow(f)));
    items.appendChild(document.createElement('hr'));
    add('Resume.pdf', '&#128196;', () => window.open(RESUME_URL, '_blank', 'noopener'));
    add('System Properties', '&#128187;', () => openWindow(PROPERTIES));
    items.appendChild(document.createElement('hr'));
    add('Shut Down...', '&#9211;', shutDown);
}

function setupMenus() {
    const start = document.getElementById('start-menu');
    const startBtn = document.getElementById('start-button');
    const ctx = document.getElementById('context-menu');
    const home = document.getElementById('home');

    startBtn.addEventListener('click', e => {
        e.stopPropagation();
        const opening = start.hidden;
        closeMenus();
        if (opening) {
            start.hidden = false;
            startBtn.classList.add('pressed');
        }
    });

    home.addEventListener('contextmenu', e => {
        // Only on the bare desktop, not on windows.
        if (e.target.closest('.window')) return;
        e.preventDefault();
        closeMenus();
        Sound.click();
        ctx.hidden = false;
        const x = Math.min(e.clientX, innerWidth - ctx.offsetWidth - 4);
        const y = Math.min(e.clientY, home.clientHeight - ctx.offsetHeight - 4);
        ctx.style.left = x + 'px';
        ctx.style.top = y + 'px';
    });

    ctx.addEventListener('click', e => {
        const action = e.target.closest('[data-action]')?.dataset.action;
        if (!action) return;
        closeMenus();
        if (action === 'wallpaper') applyWallpaper(Number(localStorage.getItem('wallpaper') || 0) + 1);
        if (action === 'sound') Sound.toggle();
        if (action === 'close-all') [...windows.values()].forEach(closeWindow);
        if (action === 'refresh') refreshDesktop();
        if (action === 'properties') openWindow(PROPERTIES);
    });

    document.addEventListener('click', e => {
        if (!e.target.closest('.menu')) closeMenus();
    });
    document.addEventListener('keydown', e => { if (e.key === 'Escape') closeMenus(); });

    // Clicks inside an iframe never reach this document. When focus moves
    // into one, treat it as a click on that window.
    window.addEventListener('blur', () => {
        setTimeout(() => {
            const frame = document.activeElement;
            if (frame?.tagName !== 'IFRAME') return;
            closeMenus();
            const win = [...windows.values()].find(w => w.el.contains(frame));
            if (win) focusWindow(win);
        });
    });
}

function closeMenus() {
    document.getElementById('start-menu').hidden = true;
    document.getElementById('context-menu').hidden = true;
    document.getElementById('start-button').classList.remove('pressed');
}

function refreshDesktop() {
    const folders = document.querySelector('.folders');
    folders.style.visibility = 'hidden';
    setTimeout(() => { folders.style.visibility = ''; }, 150);
}

function shutDown() {
    Sound.shutdown();
    const screen = document.getElementById('shutdown-screen');
    setTimeout(() => {
        screen.hidden = false;
        screen.addEventListener('click', () => location.reload(), { once: true });
    }, 600);
}

/* =========================== SOUND =========================== */

// All sounds are synthesised with the Web Audio API, so there are no audio files to load.
const Sound = (() => {
    let ctx = null;
    let muted = localStorage.getItem('muted') === '1';

    const ac = () => {
        if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
        if (ctx.state === 'suspended') ctx.resume();
        return ctx;
    };

    function tone(freq, start, dur, { type = 'sine', vol = 0.15, endFreq } = {}) {
        if (muted) return;
        const a = ac();
        const t = a.currentTime + start;
        const osc = a.createOscillator();
        const gain = a.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, t);
        if (endFreq) osc.frequency.exponentialRampToValueAtTime(endFreq, t + dur);
        gain.gain.setValueAtTime(0.0001, t);
        gain.gain.exponentialRampToValueAtTime(vol, t + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        osc.connect(gain).connect(a.destination);
        osc.start(t);
        osc.stop(t + dur + 0.05);
    }

    const api = {
        click()    { tone(1800, 0, 0.03, { type: 'square', vol: 0.04 }); },
        open()     { tone(520, 0, 0.08, { type: 'triangle' }); tone(780, 0.07, 0.12, { type: 'triangle' }); },
        close()    { tone(780, 0, 0.08, { type: 'triangle' }); tone(440, 0.07, 0.12, { type: 'triangle' }); },
        minimize() { tone(900, 0, 0.12, { type: 'triangle', vol: 0.1, endFreq: 300 }); },
        startup() {
            // Browsers block audio until the visitor interacts with the page.
            // If it is blocked now, play the chime on their first click or key.
            const a = ac();
            if (a.state !== 'running') {
                const later = () => {
                    removeEventListener('pointerdown', later, true);
                    removeEventListener('keydown', later, true);
                    a.resume().then(() => api.startup());
                };
                addEventListener('pointerdown', later, true);
                addEventListener('keydown', later, true);
                return;
            }
            // A soft, rising major-seventh swell.
            [262, 330, 392, 494, 523].forEach((f, i) => tone(f, i * 0.16, 1.6 - i * 0.12, { vol: 0.09 }));
            tone(131, 0, 2, { type: 'triangle', vol: 0.08 });
        },
        shutdown() {
            [523, 392, 330, 262].forEach((f, i) => tone(f, i * 0.15, 0.6, { vol: 0.09 }));
        },
        get muted() { return muted; },
        toggle() {
            muted = !muted;
            localStorage.setItem('muted', muted ? '1' : '0');
            updateSoundUI();
            api.click();
        }
    };
    return api;
})();

function setupSoundToggle() {
    document.getElementById('sound-toggle').addEventListener('click', () => Sound.toggle());
    updateSoundUI();

    // Every button press on the desktop gets a soft click.
    document.addEventListener('pointerdown', e => {
        if (e.target.closest('button, .menu button')) Sound.click();
    });
}

function updateSoundUI() {
    document.getElementById('sound-toggle').innerHTML = Sound.muted ? '&#128263;' : '&#128266;';
    document.querySelector('#context-menu .sound-state').textContent = Sound.muted ? 'Off' : 'On';
}

/* =========================== CLOCK =========================== */

function startClock() {
    const clock = document.getElementById('clock');
    const tick = () => {
        const now = new Date();
        clock.textContent = now.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
        clock.title = now.toLocaleDateString([], { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
    };
    tick();
    setInterval(tick, 10000);
}
