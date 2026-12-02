/* ========================================
   1. ГОДИННИК: НАЛАШТУВАННЯ
   ======================================== */

const CLOCK = {
  size: 540,
  center: 270,
  radius: 245,

  // Відступ для чисел циферблата
  numberRadius: 220,

  // Радіус годинної стрілки
  handLength: 155,

  // Товщина стрілки
  handWidth: 7
};

// Події календаря
let calendarEvents = [];


/* ========================================
   2. ДОПОМІЖНІ ФУНКЦІЇ
   ======================================== */

// Переведення часу в кут циферблата
function timeToAngle(date) {
  const hours = date.getHours() % 12;
  const minutes = date.getMinutes();

  return ((hours + minutes / 60) / 12) * 360 - 90;
}

// Координати точки на циферблаті
function clockPoint(angle, radius) {
  const rad = angle * Math.PI / 180;

  return {
    x: CLOCK.center + radius * Math.cos(rad),
    y: CLOCK.center + radius * Math.sin(rad)
  };
}

// SVG-сектор між двома кутами
function createSector(startAngle, endAngle, innerRadius, outerRadius, color) {
  const start = clockPoint(startAngle, outerRadius);
  const end = clockPoint(endAngle, outerRadius);
  const innerEnd = clockPoint(endAngle, innerRadius);
  const innerStart = clockPoint(startAngle, innerRadius);

  const largeArc = endAngle - startAngle > 180 ? 1 : 0;

  return `
    <path
      d="
        M ${start.x} ${start.y}
        A ${outerRadius} ${outerRadius} 0 ${largeArc} 1 ${end.x} ${end.y}
        L ${innerEnd.x} ${innerEnd.y}
        A ${innerRadius} ${innerRadius} 0 ${largeArc} 0 ${innerStart.x} ${innerStart.y}
        Z
      "
      fill="${color}"
      opacity="0.85"
    />
  `;
}


/* ========================================
   3. ГРУПУВАННЯ ПОДІЙ
   ======================================== */

function getEventGroups(events) {
  const groups = {};

  events.forEach(event => {
    const key = `${event.start.getTime()}-${event.end.getTime()}`;

    if (!groups[key]) {
      groups[key] = [];
    }

    groups[key].push(event);
  });

  return Object.values(groups);
}


/* ========================================
   ТРАЄКТОРІЇ ТЕКСТУ ПОДІЙ
   ======================================== */

function createEventTextPath(id, startAngle, endAngle, radius) {
  const start = clockPoint(startAngle, radius);
  const end = clockPoint(endAngle, radius);

  let angleLength = (endAngle - startAngle + 360) % 360;

  if (angleLength === 0) return '';

  const largeArc = angleLength > 180 ? 1 : 0;

  return `
    <path
      id="${id}"
      d="
        M ${start.x} ${start.y}
        A ${radius} ${radius}
        0 ${largeArc} 1
        ${end.x} ${end.y}
      "
      fill="none"
    />
  `;
}

/* ========================================
   4. ВІДОБРАЖЕННЯ ПОДІЙ
   ======================================== */


function renderEventSectors() {
  const groups = getEventGroups(calendarEvents);
  let definitions = '';
  let sectors = '';
  let labels = '';

  groups.forEach((group, groupIndex) => {
    const event = group[0];
    const startAngle = timeToAngle(event.start);
    const endAngle = timeToAngle(event.end);
    const angleLength =
      (endAngle - startAngle + 360) % 360;

    if (angleLength === 0) return;

    group.forEach((item, index) => {
      const outerRadius = CLOCK.radius - index * 48;
      const innerRadius = outerRadius - 42;

      const titleRadius = innerRadius + 29;
      const timeRadius = innerRadius + 13;

      const titlePathId = `event-title-${groupIndex}-${index}`;
      const timePathId = `event-time-${groupIndex}-${index}`;

      sectors += createSector(
        startAngle,
        startAngle + angleLength,
        innerRadius,
        outerRadius,
        item.color || '#8DCEF3'
      );

      definitions += createEventTextPath(
        titlePathId,
        startAngle,
        startAngle + angleLength,
        titleRadius
      );

      definitions += createEventTextPath(
        timePathId,
        startAngle,
        startAngle + angleLength,
        timeRadius
      );

      const startTime = item.start.toLocaleTimeString('uk-UA', {
        hour: '2-digit',
        minute: '2-digit',
        timeZone: CONFIG.timezone
      });

      const endTime = item.end.toLocaleTimeString('uk-UA', {
        hour: '2-digit',
        minute: '2-digit',
        timeZone: CONFIG.timezone
      });

      labels += `
        <text fill="#1C1C1C" font-size="10" text-anchor="middle">
          <textPath href="#${titlePathId}" startOffset="50%">
            ${escapeClockText(item.title)}
          </textPath>
        </text>

        <text fill="#1C1C1C" font-size="9" text-anchor="middle">
          <textPath href="#${timePathId}" startOffset="50%">
            ${startTime}–${endTime}
          </textPath>
        </text>
      `;
    });
  });

  return `
    <defs>
      ${definitions}
    </defs>
    ${sectors}
    ${labels}
  `;
}




/* ========================================
   5. НАЗВИ ПОДІЙ
   ======================================== */

function renderEventLabels() {
  return calendarEvents.map(event => {
    const angle = timeToAngle(event.start);
    const point = clockPoint(angle, CLOCK.radius - 65);

    const start = event.start.toLocaleTimeString('uk-UA', {
      hour: '2-digit',
      minute: '2-digit',
      timeZone: CONFIG.timezone
    });

    const end = event.end.toLocaleTimeString('uk-UA', {
      hour: '2-digit',
      minute: '2-digit',
      timeZone: CONFIG.timezone
    });

    return `
      <text
        x="${point.x}"
        y="${point.y}"
        text-anchor="middle"
        font-size="10"
        fill="#1C1C1C"
      >
        <tspan x="${point.x}" dy="0">${escapeClockText(event.title)}</tspan>
        <tspan x="${point.x}" dy="13">${start}–${end}</tspan>
      </text>
    `;
  }).join('');
}

// Захист тексту від некоректної SVG-розмітки
function escapeClockText(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&apos;'
  })[char]);
}


/* ========================================
   6. СТРІЛКА І ЧАС ДО НАСТУПНОЇ ПОДІЇ
   ======================================== */

function renderClockHand() {
  const now = new Date();
  const angle = timeToAngle(now);
  const end = clockPoint(angle, CLOCK.handLength);

  return `
    <line
      x1="${CLOCK.center}"
      y1="${CLOCK.center}"
      x2="${end.x}"
      y2="${end.y}"
      stroke="${CONFIG.clock.handColor}"
      stroke-width="${CLOCK.handWidth}"
      stroke-linecap="round"
    />
  `;
}

function renderRemainingArc() {
  const now = new Date();

  const nextEvent = calendarEvents
    .filter(event => event.start > now)
    .sort((a, b) => a.start - b.start)[0];

  if (!nextEvent) return '';

  const startAngle = timeToAngle(now);
  const endAngle = timeToAngle(nextEvent.start);

  let difference = endAngle - startAngle;
  if (difference < 0) difference += 360;

  const start = clockPoint(startAngle, CLOCK.radius + 8);
  const end = clockPoint(startAngle + difference, CLOCK.radius + 8);

  return `
    <path
      d="M ${start.x} ${start.y}
         A ${CLOCK.radius + 8} ${CLOCK.radius + 8}
         0 ${difference > 180 ? 1 : 0} 1
         ${end.x} ${end.y}"
      fill="none"
      stroke="${CONFIG.clock.remainingColor}"
      stroke-width="2"
    />
  `;
}


/* ========================================
   7. ПОБУДОВА ЦИФЕРБЛАТА
   ======================================== */

function renderClock() {
  const numbers = Array.from({ length: 12 }, (_, i) => {
    const number = i === 0 ? 12 : i;
    const angle = number * 30 - 90;
    const point = clockPoint(angle, CLOCK.numberRadius);

    return `
      <text
        x="${point.x}"
        y="${point.y}"
        text-anchor="middle"
        dominant-baseline="middle"
        font-size="17"
        fill="${CONFIG.clock.numberColor}"
      >${number}</text>
    `;
  }).join('');

  const svg = `
    <svg
      viewBox="0 0 ${CLOCK.size} ${CLOCK.size}"
      width="100%"
      height="100%"
      xmlns="http://www.w3.org/2000/svg"
    >
      <circle
        cx="${CLOCK.center}"
        cy="${CLOCK.center}"
        r="${CLOCK.radius}"
        fill="none"
        stroke="#E5E5E5"
        stroke-width="1"
      />

      ${renderEventSectors()}
      ${renderRemainingArc()}
      ${numbers}
      ${renderClockHand()}

      <circle
        cx="${CLOCK.center}"
        cy="${CLOCK.center}"
        r="6"
        fill="${CONFIG.clock.handColor}"
      />
    </svg>
  `;

  document.getElementById('clock-container').innerHTML = svg;
}


/* ========================================
   8. ОНОВЛЕННЯ ГОДИННИКА
   ======================================== */

function setCalendarEvents(events) {
  calendarEvents = events;
  renderClock();
}

function startClock() {
  updateDateTime();
  renderClock();

  setInterval(() => {
    updateDateTime();
    renderClock();
  }, CONFIG.clockInterval);
}

// Дата і час у верхній частині сторінки
function updateDateTime() {
  const now = new Date();

  document.getElementById('current-time').textContent =
    now.toLocaleTimeString('uk-UA', {
      hour: '2-digit',
      minute: '2-digit',
      timeZone: CONFIG.timezone
    });

  document.getElementById('current-date').textContent =
    now.toLocaleDateString('uk-UA', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      timeZone: CONFIG.timezone
    });
}

