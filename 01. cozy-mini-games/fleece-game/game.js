// ==================================================
// 붉은 양털 찾기 - 게임 동작
//
//  1. 설정          털 색, 단계
//  2. 게임 상태     지금 몇 단계인지, 남은 시간 등
//  3. 양 그림       위쪽과 카드에 나오는 양
//  4. 털 만들기     털 그림, 털 더미 쌓기
//  5. 헤치기, 집기  문지르기와 누르기
//  6. 화면 글자     시간, 안내 카드, 알림
//  7. 단계 진행     시작, 통과, 실패
//  8. 소리
//  9. 입력          버튼, 마우스, 터치, 키보드
// 10. 그리기
// 11. 반복 실행     매 순간 움직임 계산
// 12. 시작
// ==================================================


// ---------- 1. 설정 ----------

// 털 색: 그림자, 바탕, 밝은 면, 곱슬결
const COLORS = {
    white:  { shadow: '#cfc3b6', base: '#f3eadf', light: '#fffaf2', curl: '#cdbfae' },
    cream:  { shadow: '#cdb08a', base: '#efd9b5', light: '#fbecd0', curl: '#c5a77d' },
    gray:   { shadow: '#85817f', base: '#b5b0ac', light: '#d0ccc8', curl: '#85807c' },
    brown:  { shadow: '#5c3d2b', base: '#8a6148', light: '#a67a5d', curl: '#5c3d2b' },
    pink:   { shadow: '#cf8289', base: '#f0aeb2', light: '#fccdce', curl: '#cd7f87' },
    orange: { shadow: '#b4521c', base: '#e07b35', light: '#f29a58', curl: '#ad4d18' },
    rose:   { shadow: '#a53457', base: '#d3567b', light: '#e57d9b', curl: '#9c2f51' },
    plum:   { shadow: '#561830', base: '#842a4a', light: '#a0446a', curl: '#521630' },
    red:    { shadow: '#8f0f1a', base: '#d81f2a', light: '#f04a4a', curl: '#ffd36b' }
};

// 단계 설정
//   count: 숨은 붉은 털 개수 (모든 단계의 합은 15)
//   seconds: 제한 시간,  layers: 털이 쌓인 층수
//   colors: 섞이는 털 색 (여러 번 쓰면 그만큼 많이 나옴)
//   dark: 밤,  wind: 바람
const STAGES = [
    {
        title: '흰 양털 더미',
        text: '흰 털 속에 붉은 털이 하나 숨어 있어요.',
        count: 1, seconds: 40, layers: 2,
        colors: ['white', 'white', 'cream']
    },
    {
        title: '섞인 털 더미',
        text: '크림색과 회색 털이 섞이고 더미가 더 두꺼워졌어요.',
        count: 1, seconds: 40, layers: 3,
        colors: ['white', 'cream', 'gray']
    },
    {
        title: '분홍 양 우리',
        text: '분홍 털에 속지 마세요. 붉은 털은 두 개예요.',
        count: 2, seconds: 50, layers: 3,
        colors: ['white', 'cream', 'pink', 'pink']
    },
    {
        title: '노을빛 들판',
        text: '주황 털과 갈색 털 사이에 두 개가 있어요.',
        count: 2, seconds: 50, layers: 3,
        colors: ['cream', 'brown', 'orange', 'orange']
    },
    {
        title: '닮은 색 소동',
        text: '진분홍과 자두색까지 모였어요. 금빛 결을 보고 세 개를 찾으세요.',
        count: 3, seconds: 60, layers: 3,
        colors: ['pink', 'rose', 'orange', 'plum', 'white']
    },
    {
        title: '달밤의 목장',
        text: '등불이 비추는 곳만 보여요. 세 개를 찾으세요.',
        count: 3, seconds: 75, layers: 3, dark: true,
        colors: ['white', 'cream', 'gray', 'pink']
    },
    {
        title: '바람 부는 그믐밤',
        text: '바람이 불 때마다 털이 움직여요. 마지막 세 개예요.',
        count: 3, seconds: 90, layers: 3, dark: true, wind: true,
        colors: ['white', 'pink', 'rose', 'orange', 'brown']
    }
];

const TOTAL_WOOL = 15;      // 양을 완성하는 데 필요한 털
const HINT_COUNT = 3;       // 힌트 횟수
const PENALTY = 2;          // 틀렸을 때 줄어드는 시간(초)
const FRICTION = 0.72;      // 1에 가까울수록 털이 멀리 미끄러짐
const TAP_DISTANCE = 8;     // 이만큼 안 움직였으면 문지르기가 아니라 누르기
const FLY_TIME = 0.7;       // 찾은 털이 양에게 날아가는 시간(초)
const FULL_CIRCLE = Math.PI * 2;


// ---------- 2. 게임 상태 ----------

const find = id => document.getElementById(id);
const canvas = find('cv');
const pen = canvas.getContext('2d');

// 기기에서 '동작 줄이기'를 켰는지
const reduceMotion = matchMedia('(prefers-reduced-motion:reduce)').matches;

let mode = 'intro';         // intro 첫 화면, play 진행, wait 통과 직후, next 다음 대기, fail 실패, end 완료
let stageIndex = 0;         // 지금 단계 (0부터)
let foundCount = 0;         // 지금까지 찾은 붉은 털
let leftCount = 0;          // 이번 단계에 남은 붉은 털
let timeLeft = 0;           // 남은 시간
let timeUsed = 0;           // 전체 기록
let hintsLeft = HINT_COUNT;
let bestTime = 0;           // 최고 기록 (0이면 없음)
let soundOn = true;

let wools = [];             // 게임판의 털 (뒤에 있을수록 위층)
let flyingWools = [];       // 양에게 날아가는 털
let woolImages = {};        // 미리 그려 둔 털 그림

let boardWidth = 0;
let boardHeight = 0;
let woolSize = 30;          // 털 반지름
let pixelRatio = 1;

let hintTime = 0;           // 힌트 표시가 남은 시간
let windTimer = 5;          // 다음 바람까지 남은 시간
let needDraw = true;        // 화면을 다시 그려야 하는지
let lastTime = 0;

// 마우스나 손가락 위치
const pointer = { x: 0, y: 0, startX: 0, startY: 0, id: null, visible: false, down: false, moved: 0 };

function loadSaved() {
    try {
        bestTime = Number(localStorage.getItem('redwool-best')) || 0;
        soundOn = localStorage.getItem('redwool-snd') !== '0';
    } catch {
        // 저장을 막아 둔 브라우저에서는 기본값으로 시작
    }
}

function save(key, value) {
    try {
        localStorage.setItem(key, value);
    } catch {
        // 저장하지 못해도 게임은 계속
    }
}


// ---------- 3. 양 그림 ----------

// 양 몸에 붙는 털 15개의 위치: 둘레 10개, 가운데 4개, 머리 1개
function makePuffPlaces() {
    const places = [];

    for (let i = 0; i < 10; i++) {
        const angle = i * 0.628 + 0.3;
        places.push({
            x: 137 + 58 * Math.cos(angle),
            y: 88 + 37 * Math.sin(angle),
            size: 23
        });
    }

    places.push({ x: 108, y: 82, size: 24 });
    places.push({ x: 136, y: 72, size: 24 });
    places.push({ x: 162, y: 86, size: 24 });
    places.push({ x: 134, y: 100, size: 24 });
    places.push({ x: 62, y: 38, size: 19 });

    return places;
}

const PUFF_PLACES = makePuffPlaces();

// 붉은 털 한 뭉치. isNew이면 뿅 하고 나타남
function puffSvg(place, isNew) {
    const { x, y, size } = place;

    return `
        <g class="${isNew ? 'new' : ''}">
            <circle cx="${x}" cy="${y + 3}" r="${size}" fill="#a31420"/>
            <circle cx="${x}" cy="${y}" r="${size - 1}" fill="#dc2630"/>
            <path d="M${x - 9} ${y + 3}a9 9 0 1 1 13 7a6 6 0 1 1-4-10"
                fill="none" stroke="#ffd36b" stroke-width="2.6" stroke-linecap="round"/>
        </g>`;
}

// 붉은 털이 count개 붙은 양
function sheepSvg(count, newest = false) {
    const bodyPuffs = PUFF_PLACES
        .slice(0, Math.min(count, 14))
        .map((place, i) => puffSvg(place, newest && i === count - 1))
        .join('');

    const headPuff = count >= 15 ? puffSvg(PUFF_PLACES[14], newest) : '';

    return `
    <svg viewBox="0 0 220 176" role="img" aria-label="붉은 털 ${count}개를 되찾은 양">
        <!-- 바닥 그림자 -->
        <ellipse cx="128" cy="167" rx="82" ry="7" fill="#3d0a10" opacity=".28"/>

        <!-- 다리 -->
        <rect x="98" y="110" width="13" height="55" rx="6" fill="#542a27"/>
        <rect x="118" y="110" width="13" height="55" rx="6" fill="#6b3a34"/>
        <rect x="156" y="110" width="13" height="55" rx="6" fill="#542a27"/>
        <rect x="174" y="110" width="13" height="55" rx="6" fill="#6b3a34"/>

        <!-- 털 깎인 몸 -->
        <ellipse cx="137" cy="90" rx="60" ry="39" fill="#e9b9a2"/>
        <ellipse cx="134" cy="83" rx="52" ry="29" fill="#f7d3bf"/>

        ${bodyPuffs}

        <!-- 귀, 얼굴 -->
        <ellipse cx="95" cy="62" rx="17" ry="8" transform="rotate(20 95 62)" fill="#542a27"/>
        <path d="M62 42c26-4 38 12 36 34c-2 24-20 40-39 39c-17-1-25-14-23-30c2-22 8-40 26-43z" fill="#6b3a34"/>
        <path d="M40 82c-3 18 5 32 20 32c13 0 24-9 31-22c-12 9-37 9-51-10z" fill="#7f4a42"/>

        <!-- 눈 -->
        <circle cx="57" cy="74" r="7" fill="#fff"/>
        <circle cx="55" cy="75" r="4" fill="#26090b"/>
        <circle cx="78" cy="75" r="7" fill="#fff"/>
        <circle cx="76" cy="76" r="4" fill="#26090b"/>

        <!-- 코, 입 -->
        <path d="M44 95q4 4 8 0M48 97v5m-7 1q7 6 15-1"
            fill="none" stroke="#2f1110" stroke-width="2.5" stroke-linecap="round"/>

        ${headPuff}

        <!-- 뿔 -->
        <path d="M82 46c22-14 40 4 32 21c-6 13-24 9-22-3c1-7 10-8 12-2"
            fill="none" stroke="#c98f22" stroke-width="10" stroke-linecap="round"/>
        <path d="M82 44c22-14 38 4 30 20"
            fill="none" stroke="#ffcf5c" stroke-width="5" stroke-linecap="round"/>
    </svg>`;
}


// ---------- 4. 털 만들기 ----------

// 동그라미를 빙 둘러 그려서 몽실몽실한 모양을 만듦
function drawFluff(ctx, shape) {
    const { radius, bump, x, y, color, bumps, variant } = shape;

    ctx.fillStyle = color;
    ctx.beginPath();

    for (let i = 0; i < bumps; i++) {
        const angle = i / bumps * FULL_CIRCLE + variant;
        const stretch = 1 + 0.13 * Math.sin(i * 2.7 + variant);
        const bumpX = Math.cos(angle) * radius * stretch + x;
        const bumpY = Math.sin(angle) * radius * stretch + y;

        ctx.moveTo(bumpX + bump, bumpY);
        ctx.arc(bumpX, bumpY, bump, 0, FULL_CIRCLE);
    }

    ctx.moveTo(x + radius, y);
    ctx.arc(x, y, radius, 0, FULL_CIRCLE);
    ctx.fill();
}

// 소용돌이 모양의 곱슬결
function drawCurl(ctx, x, y, size, turn) {
    ctx.beginPath();

    for (let step = 0; step <= 9; step += 0.35) {
        const angle = step + turn;
        const distance = size * step / 9;
        const curlX = x + Math.cos(angle) * distance;
        const curlY = y + Math.sin(angle) * distance;

        if (step === 0) {
            ctx.moveTo(curlX, curlY);
        } else {
            ctx.lineTo(curlX, curlY);
        }
    }

    ctx.stroke();
}

// 털 그림 한 장
function makeWoolImage(color, variant) {
    const image = document.createElement('canvas');
    const ctx = image.getContext('2d');
    const size = woolSize * 2.9;
    const r = woolSize;
    const common = { bumps: 7 + variant, variant };

    image.width = Math.ceil(size * pixelRatio);
    image.height = image.width;
    ctx.scale(pixelRatio, pixelRatio);
    ctx.translate(size / 2, size / 2);

    // 바닥 그림자, 어두운 면, 바탕, 밝은 면 순서로 겹쳐 그림
    drawFluff(ctx, { ...common, radius: r * 0.72, bump: r * 0.4, x: r * 0.05, y: r * 0.17, color: '#1a0a0a33' });
    drawFluff(ctx, { ...common, radius: r * 0.72, bump: r * 0.4, x: 0, y: r * 0.06, color: color.shadow });
    drawFluff(ctx, { ...common, radius: r * 0.69, bump: r * 0.38, x: -r * 0.03, y: -r * 0.03, color: color.base });
    drawFluff(ctx, { ...common, radius: r * 0.42, bump: r * 0.27, x: -r * 0.14, y: -r * 0.18, color: color.light });

    ctx.strokeStyle = color.curl;
    ctx.lineWidth = Math.max(1.6, r * 0.07);
    ctx.lineCap = 'round';

    drawCurl(ctx, 0, 0, r * 0.34, variant);
    drawCurl(ctx, -r * 0.62, -r * 0.3, r * 0.21, variant + 1.7);
    drawCurl(ctx, r * 0.55, -r * 0.42, r * 0.22, variant + 3.4);
    drawCurl(ctx, r * 0.5, r * 0.46, r * 0.23, variant + 5.1);
    drawCurl(ctx, -r * 0.42, r * 0.55, r * 0.21, variant + 6.8);

    return image;
}

// 색마다 모양이 조금씩 다른 그림을 3장씩 준비
function makeWoolImages() {
    woolImages = {};

    for (const name in COLORS) {
        woolImages[name] = [0, 1, 2].map(variant => makeWoolImage(COLORS[name], variant));
    }
}

// 털 하나. looseness가 클수록 문지를 때 많이 밀림
function makeWool(x, y, color, looseness) {
    return {
        x,
        y,
        color,
        looseness,
        variant: Math.floor(Math.random() * 3),
        angle: Math.random() * FULL_CIRCLE,
        speedX: 0,
        speedY: 0
    };
}

// 털이 게임판 밖으로 나가지 않게 함
function keepInside(wool) {
    const edge = woolSize * 0.3;
    wool.x = Math.max(edge, Math.min(boardWidth - edge, wool.x));
    wool.y = Math.max(edge, Math.min(boardHeight - edge, wool.y));
}

function shuffle(list) {
    for (let i = list.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [list[i], list[j]] = [list[j], list[i]];
    }
}

// 털 한 층
function makeLayer(stage, layer) {
    const gap = woolSize * 1.32;
    const columns = Math.ceil(boardWidth / gap);
    const rows = Math.ceil(boardHeight / gap);
    const looseness = 0.35 + 0.65 * (layer + 1) / stage.layers;
    const list = [];

    for (let column = 0; column <= columns; column++) {
        for (let row = 0; row <= rows; row++) {
            const x = column * boardWidth / columns + (Math.random() - 0.5) * woolSize * 0.9;
            const y = row * boardHeight / rows + (Math.random() - 0.5) * woolSize * 0.9;
            const color = stage.colors[Math.floor(Math.random() * stage.colors.length)];
            list.push(makeWool(x, y, color, looseness));
        }
    }

    shuffle(list);
    return list;
}

// 붉은 털을 서로 떨어진 자리에 놓음
function makeRedWools(count) {
    const minDistance = Math.min(boardWidth, boardHeight) * 0.35;
    const list = [];
    let tries = 0;

    while (list.length < count) {
        const x = woolSize * 2 + Math.random() * (boardWidth - woolSize * 4);
        const y = woolSize * 2 + Math.random() * (boardHeight - woolSize * 4);
        const tooClose = list.some(other => Math.hypot(other.x - x, other.y - y) < minDistance);

        tries++;
        if (tooClose && tries < 300) {
            continue;
        }

        list.push(makeWool(x, y, 'red', 0.22));
    }

    return list;
}

// 털 더미 쌓기. 붉은 털은 맨 아래층 바로 위에 숨김
function makePile() {
    const stage = STAGES[stageIndex];

    wools = [];
    flyingWools = [];

    for (let layer = 0; layer < stage.layers; layer++) {
        wools.push(...makeLayer(stage, layer));

        if (layer === 0) {
            wools.push(...makeRedWools(leftCount));
        }
    }

    wools.forEach(keepInside);
    needDraw = true;
}

// 게임판 크기에 맞춤 (창 크기가 바뀔 때도 실행)
function resizeBoard() {
    const box = find('board').getBoundingClientRect();

    if (!box.width || !box.height) {
        return;
    }

    const oldWidth = boardWidth;
    const oldHeight = boardHeight;

    boardWidth = box.width;
    boardHeight = box.height;
    pixelRatio = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = boardWidth * pixelRatio;
    canvas.height = boardHeight * pixelRatio;
    woolSize = Math.max(25, Math.min(44, Math.sqrt(boardWidth * boardHeight) / 15));
    makeWoolImages();

    if (!oldWidth) {
        makePile();
    } else {
        for (const wool of wools) {
            wool.x *= boardWidth / oldWidth;
            wool.y *= boardHeight / oldHeight;
        }
    }

    needDraw = true;
}


// ---------- 5. 헤치기, 집기 ----------

// (x, y) 둘레의 털을 바깥으로 밀어냄
function brushAt(x, y) {
    const reach = woolSize * 2.1;

    for (const wool of wools) {
        const dx = wool.x - x;
        const dy = wool.y - y;
        const distance = Math.hypot(dx, dy) || 1;

        if (distance < reach) {
            const force = (reach - distance) * 0.24 * wool.looseness;
            wool.speedX += dx / distance * force;
            wool.speedY += dy / distance * force;
            wool.angle += (Math.random() - 0.5) * 0.14;
        }
    }

    needDraw = true;
}

// 포인터를 옮김. 누른 채 움직이면 지나간 길을 따라 털을 헤침
function movePointer(x, y) {
    const isBrushing = pointer.down && pointer.moved > TAP_DISTANCE && mode === 'play';

    if (isBrushing) {
        const distance = Math.hypot(x - pointer.x, y - pointer.y);
        const steps = Math.max(1, Math.ceil(distance / (woolSize * 0.6)));

        for (let i = 1; i <= steps; i++) {
            brushAt(
                pointer.x + (x - pointer.x) * i / steps,
                pointer.y + (y - pointer.y) * i / steps
            );
        }
    }

    pointer.x = x;
    pointer.y = y;
    pointer.visible = true;
    needDraw = true;
}

// 누른 자리의 맨 위 털을 집음
function pickAt(x, y) {
    if (mode !== 'play') {
        return;
    }

    for (let i = wools.length - 1; i >= 0; i--) {
        const wool = wools[i];

        if (Math.hypot(wool.x - x, wool.y - y) < woolSize * 0.95) {
            if (wool.color === 'red') {
                wools.splice(i, 1);
                foundRed(wool);
            } else {
                pickedWrong(wool);
            }
            needDraw = true;
            return;
        }
    }
}

function foundRed(wool) {
    wool.flyTime = 0;
    wool.startX = wool.x;
    wool.startY = wool.y;
    flyingWools.push(wool);

    foundCount++;
    leftCount--;
    hintTime = 0;

    playFound();
    find('mini').innerHTML = sheepSvg(foundCount, true);
    showStatus();

    if (leftCount === 0) {
        mode = 'wait';
        setTimeout(clearStage, 800);
    } else {
        showToast(`찾았다! ${leftCount}개 남았어요`);
    }
}

function pickedWrong(wool) {
    timeLeft -= PENALTY;
    timeUsed += PENALTY;
    wool.speedX += (Math.random() - 0.5) * woolSize * 0.9;
    wool.speedY -= woolSize * 0.4;

    playBaa();
    showToast(`이 털이 아니에요. ${PENALTY}초 감소`);
}


// ---------- 6. 화면 글자 ----------

let toastTimer;

// 게임판 위에 잠깐 뜨는 알림
function showToast(message) {
    const toast = find('toast');
    toast.textContent = message;
    toast.classList.add('on');

    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('on'), 1300);
}

// 83 -> '1분 23초'
function formatTime(seconds) {
    const total = Math.round(seconds);
    const minutes = Math.floor(total / 60);
    const rest = total % 60;
    return minutes > 0 ? `${minutes}분 ${rest}초` : `${rest}초`;
}

function showStatus() {
    const title = STAGES[stageIndex].title;
    find('stat').textContent = `${stageIndex + 1}/${STAGES.length} ${title} · 남은 털 ${leftCount}개`;
}

// 남은 시간과 힌트
function showTime() {
    const seconds = Math.max(0, timeLeft);
    find('sec').textContent = Math.ceil(seconds) + '초';
    find('fill').style.transform = `scaleX(${seconds / STAGES[stageIndex].seconds})`;
    find('hint').textContent = '힌트 ' + hintsLeft;
    find('hint').disabled = hintsLeft === 0 || mode !== 'play';
}

function showSoundButton() {
    find('snd').textContent = soundOn ? '소리 켬' : '소리 끔';
    find('snd').setAttribute('aria-pressed', soundOn);
}

// 가운데 안내 카드
function showCard(title, text, buttonText) {
    pointer.down = false;
    find('ttl').textContent = title;
    find('txt').textContent = text;
    find('go').textContent = buttonText;
    find('pic').innerHTML = sheepSvg(foundCount);
    find('card').hidden = false;
    find('go').focus({ preventScroll: true });
    showTime();
}


// ---------- 7. 단계 진행 ----------

// 이전 단계까지 찾은 털 개수
function countBeforeStage() {
    let sum = 0;
    for (let i = 0; i < stageIndex; i++) {
        sum += STAGES[i].count;
    }
    return sum;
}

// 지금 단계를 처음 상태로
function resetStage() {
    foundCount = countBeforeStage();
    leftCount = STAGES[stageIndex].count;
    timeLeft = STAGES[stageIndex].seconds;
    hintTime = 0;
    windTimer = 5;
    pointer.x = boardWidth / 2;
    pointer.y = boardHeight / 2;
}

// 카드의 버튼을 눌렀을 때
function playStage() {
    const isNewGame = mode === 'intro' || mode === 'end';

    if (isNewGame) {
        stageIndex = 0;
        timeUsed = 0;
        hintsLeft = HINT_COUNT;
    }

    mode = 'play';
    resetStage();
    makePile();

    find('mini').innerHTML = sheepSvg(foundCount);
    find('card').hidden = true;
    canvas.focus({ preventScroll: true });
    showStatus();
    showTime();

    if (isNewGame) {
        showToast(STAGES[0].text);
    }
}

function clearStage() {
    if (stageIndex === STAGES.length - 1) {
        finishGame();
        return;
    }

    stageIndex++;
    mode = 'next';

    const next = STAGES[stageIndex];
    showCard(
        `${stageIndex}단계 통과`,
        `다음은 ${stageIndex + 1}단계, ${next.title}.\n${next.text}`,
        '다음 단계'
    );
}

function failStage() {
    mode = 'fail';
    foundCount = countBeforeStage();
    find('mini').innerHTML = sheepSvg(foundCount);

    playBaa();
    showCard(
        '시간이 다 됐어요',
        `${stageIndex + 1}단계 ${STAGES[stageIndex].title}에 다시 도전해 보세요.\n털을 넓게 문질러 헤치면 빨라요.`,
        '다시 도전'
    );
}

function finishGame() {
    const isBest = bestTime === 0 || timeUsed < bestTime;
    mode = 'end';

    if (isBest) {
        bestTime = timeUsed;
        save('redwool-best', bestTime);
    }

    const bestText = isBest ? ', 최고 기록이에요!' : ' · 최고 기록 ' + formatTime(bestTime);

    playFanfare();
    find('stat').textContent = '붉은 양을 완성했어요';
    showCard(
        '새해 복 많이 받으세요',
        `붉은 양이 털 ${TOTAL_WOOL}개를 모두 되찾았어요.\n이번 기록 ${formatTime(timeUsed)}${bestText}`,
        '처음부터 다시'
    );
}


// ---------- 8. 소리 ----------

let audio;

// 브라우저는 버튼을 누른 뒤에만 소리를 허락함
function readyAudio() {
    try {
        audio = audio || new AudioContext();
        audio.resume().catch(() => {});
    } catch {
        // 소리를 못 쓰는 브라우저에서는 조용히 진행
    }
}

// 음 하나. pitch 높이, delay 몇 초 뒤, length 길이, shake 떨림
function playTone({ pitch, delay = 0, length, type = 'sine', volume = 0.16, shake = 0 }) {
    if (!soundOn || !audio) {
        return;
    }

    const start = audio.currentTime + delay;
    const end = start + length;
    const tone = audio.createOscillator();
    const loudness = audio.createGain();

    tone.type = type;
    tone.frequency.value = pitch;
    loudness.gain.setValueAtTime(0, start);
    loudness.gain.linearRampToValueAtTime(volume, start + 0.02);
    loudness.gain.exponentialRampToValueAtTime(0.001, end);
    tone.connect(loudness).connect(audio.destination);

    if (shake > 0) {
        const shaker = audio.createOscillator();
        const amount = audio.createGain();
        shaker.frequency.value = 9;
        amount.gain.value = shake;
        shaker.connect(amount).connect(tone.frequency);
        shaker.start(start);
        shaker.stop(end);
    }

    tone.start(start);
    tone.stop(end);
}

// 찾았을 때: 딩동댕
function playFound() {
    [659, 880, 1319].forEach((pitch, i) => {
        playTone({ pitch, delay: i * 0.08, length: 0.4 });
    });
}

// 틀렸을 때: 매애
function playBaa() {
    playTone({ pitch: 330, length: 0.5, type: 'sawtooth', volume: 0.06, shake: 38 });
}

// 모두 깼을 때
function playFanfare() {
    [523, 587, 659, 784, 880, 1047].forEach((pitch, i) => {
        playTone({ pitch, delay: i * 0.14, length: 0.6, type: 'triangle' });
    });
}


// ---------- 9. 입력 ----------

find('go').addEventListener('click', () => {
    readyAudio();
    playStage();
});

find('hint').addEventListener('click', () => {
    if (mode === 'play' && hintsLeft > 0) {
        hintsLeft--;
        hintTime = 2.2;
        needDraw = true;
        showTime();
    }
});

find('snd').addEventListener('click', () => {
    soundOn = !soundOn;
    save('redwool-snd', soundOn ? '1' : '0');
    showSoundButton();

    if (soundOn) {
        readyAudio();
        playFound();
    }
});

// 화면 좌표를 게임판 좌표로 바꿈
function boardPosition(event) {
    const box = canvas.getBoundingClientRect();
    return {
        x: event.clientX - box.left,
        y: event.clientY - box.top
    };
}

canvas.addEventListener('pointerdown', event => {
    if (pointer.down) {
        return;     // 두 번째 손가락은 무시
    }

    const { x, y } = boardPosition(event);
    movePointer(x, y);
    pointer.id = event.pointerId;
    pointer.down = true;
    pointer.moved = 0;
    pointer.startX = x;
    pointer.startY = y;

    try {
        canvas.setPointerCapture(event.pointerId);
    } catch {
        // 지원하지 않아도 게임은 가능
    }
});

canvas.addEventListener('pointermove', event => {
    if (pointer.down && event.pointerId !== pointer.id) {
        return;
    }

    const { x, y } = boardPosition(event);

    if (pointer.down) {
        const distance = Math.hypot(x - pointer.startX, y - pointer.startY);
        pointer.moved = Math.max(pointer.moved, distance);
    }

    movePointer(x, y);
});

canvas.addEventListener('pointerup', event => {
    if (!pointer.down || event.pointerId !== pointer.id) {
        return;
    }

    pointer.down = false;

    if (pointer.moved <= TAP_DISTANCE) {
        pickAt(pointer.startX, pointer.startY);
    }
});

canvas.addEventListener('pointercancel', () => {
    pointer.down = false;
});

canvas.addEventListener('pointerleave', () => {
    if (!pointer.down && !STAGES[stageIndex].dark) {
        pointer.visible = false;
        needDraw = true;
    }
});

const ARROWS = {
    ArrowLeft: { x: -1, y: 0 },
    ArrowRight: { x: 1, y: 0 },
    ArrowUp: { x: 0, y: -1 },
    ArrowDown: { x: 0, y: 1 }
};

canvas.addEventListener('keydown', event => {
    const arrow = ARROWS[event.key];

    if (arrow) {
        const step = woolSize * 0.6;
        const x = Math.max(0, Math.min(boardWidth, pointer.x + arrow.x * step));
        const y = Math.max(0, Math.min(boardHeight, pointer.y + arrow.y * step));

        event.preventDefault();
        pointer.down = true;
        pointer.moved = TAP_DISTANCE + 1;
        movePointer(x, y);
        pointer.down = false;
    } else if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();

        if (!event.repeat) {
            pickAt(pointer.x, pointer.y);
        }
    }
});


// ---------- 10. 그리기 ----------

function drawGrass() {
    pen.fillStyle = '#24503d';
    pen.fillRect(0, 0, boardWidth, boardHeight);

    pen.strokeStyle = '#3b7355';
    pen.lineWidth = 2.5;
    pen.lineCap = 'round';
    pen.beginPath();

    const count = boardWidth * boardHeight / 900;
    for (let i = 0; i < count; i++) {
        const x = i * 97.3 % boardWidth;
        const y = i * 61.7 % boardHeight;
        pen.moveTo(x - 4, y - 7);
        pen.lineTo(x, y);
        pen.lineTo(x + 4, y - 8);
    }

    pen.stroke();
}

function drawWool(wool, scale = 1, opacity = 1) {
    const image = woolImages[wool.color][wool.variant];
    const size = woolSize * 2.9 * scale;

    pen.save();
    pen.globalAlpha = opacity;
    pen.translate(wool.x, wool.y);
    pen.rotate(wool.angle);
    pen.drawImage(image, -size / 2, -size / 2, size, size);
    pen.restore();
}

// 밤: 포인터 둘레만 등불처럼 밝음
function drawNight() {
    const radius = woolSize * 4.4;
    const light = pen.createRadialGradient(
        pointer.x, pointer.y, radius * 0.35,
        pointer.x, pointer.y, radius
    );

    light.addColorStop(0, '#ffbe4d14');
    light.addColorStop(0.6, '#1a102f88');
    light.addColorStop(1, '#130b24f7');
    pen.fillStyle = light;
    pen.fillRect(0, 0, boardWidth, boardHeight);
}

// 힌트: 붉은 털 둘레에 금색 원
function drawHint() {
    const red = wools.find(wool => wool.color === 'red');

    if (!red) {
        return;
    }

    const progress = reduceMotion ? 0.5 : hintTime * 1.5 % 1;
    pen.strokeStyle = '#ffcf5c';
    pen.lineWidth = 5;
    pen.beginPath();
    pen.arc(red.x, red.y, woolSize * (3.2 - progress * 1.8), 0, FULL_CIRCLE);
    pen.stroke();
}

// 찾은 털이 위쪽 양에게 날아감
function drawFlyingWools() {
    const board = canvas.getBoundingClientRect();
    const sheep = find('mini').getBoundingClientRect();
    const goalX = sheep.x + sheep.width / 2 - board.x;
    const goalY = sheep.y + sheep.height / 2 - board.y;

    for (const wool of flyingWools) {
        const progress = wool.flyTime / FLY_TIME;
        const eased = progress * progress;
        const hop = Math.sin(progress * Math.PI);

        wool.x = wool.startX + (goalX - wool.startX) * eased;
        wool.y = wool.startY + (goalY - wool.startY) * eased - hop * woolSize;
        drawWool(wool, 1 + hop * 0.8, 1 - eased * 0.4);
    }
}

function drawPointer() {
    const radius = pointer.down ? woolSize * 1.1 : woolSize * 0.7;

    // 어두운 테두리 위에 밝은 선을 겹쳐 어떤 털 위에서도 보이게 함
    for (const line of [{ width: 6, color: '#3d0a10aa' }, { width: 3, color: '#fff3e2' }]) {
        pen.strokeStyle = line.color;
        pen.lineWidth = line.width;
        pen.beginPath();
        pen.arc(pointer.x, pointer.y, radius, 0, FULL_CIRCLE);
        pen.moveTo(pointer.x + 3, pointer.y);
        pen.arc(pointer.x, pointer.y, 3, 0, FULL_CIRCLE);
        pen.stroke();
    }
}

function drawBoard() {
    pen.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    drawGrass();
    wools.forEach(wool => drawWool(wool));

    if (STAGES[stageIndex].dark && (mode === 'play' || mode === 'wait')) {
        drawNight();
    }

    if (hintTime > 0) {
        drawHint();
    }

    drawFlyingWools();

    if (pointer.visible && mode === 'play') {
        drawPointer();
    }
}


// ---------- 11. 반복 실행 ----------

// 한쪽으로 바람을 붊
function blowWind() {
    const direction = Math.random() * FULL_CIRCLE;

    for (const wool of wools) {
        const force = woolSize * (0.12 + Math.random() * 0.3) * wool.looseness;
        wool.speedX += Math.cos(direction) * force;
        wool.speedY += Math.sin(direction) * force;
    }

    showToast('바람이 불어요');
}

function updateTime(seconds) {
    timeLeft -= seconds;
    timeUsed += seconds;

    if (STAGES[stageIndex].wind && !reduceMotion) {
        windTimer -= seconds;

        if (windTimer < 0) {
            windTimer = 6;
            blowWind();
        }
    }

    showTime();

    if (timeLeft <= 0) {
        failStage();
    }
}

function moveWools() {
    for (const wool of wools) {
        if (wool.speedX === 0 && wool.speedY === 0) {
            continue;
        }

        wool.x += wool.speedX;
        wool.y += wool.speedY;
        wool.speedX *= FRICTION;
        wool.speedY *= FRICTION;

        // 거의 멈췄으면 완전히 멈춤
        if (Math.abs(wool.speedX) + Math.abs(wool.speedY) < 0.05) {
            wool.speedX = 0;
            wool.speedY = 0;
        }

        keepInside(wool);
        needDraw = true;
    }
}

// 화면이 갱신될 때마다 한 번씩 실행 (보통 1초에 60번)
function gameLoop(now) {
    const seconds = Math.min(0.1, (now - lastTime) / 1000);
    lastTime = now;

    if (mode === 'play') {
        updateTime(seconds);
    }

    moveWools();

    if (hintTime > 0) {
        hintTime -= seconds;
        needDraw = true;
    }

    if (flyingWools.length > 0) {
        flyingWools.forEach(wool => {
            wool.flyTime += seconds;
        });
        flyingWools = flyingWools.filter(wool => wool.flyTime < FLY_TIME);
        needDraw = true;
    }

    if (needDraw) {
        needDraw = false;
        drawBoard();
    }

    requestAnimationFrame(gameLoop);
}


// ---------- 12. 시작 ----------

loadSaved();
resetStage();
resizeBoard();
showSoundButton();
showTime();

find('mini').innerHTML = sheepSvg(0);
find('pic').innerHTML = sheepSvg(TOTAL_WOOL);

if (bestTime > 0) {
    find('stat').textContent += ' · 최고 기록 ' + formatTime(bestTime);
}

new ResizeObserver(resizeBoard).observe(find('board'));
requestAnimationFrame(gameLoop);
