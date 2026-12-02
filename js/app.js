
/* ========================================
   1. ЗАПУСК СТОРІНКИ
   ======================================== */

document.addEventListener('DOMContentLoaded', () => {
  startClock();

  // Завантажуємо список проєктів
  loadProjects();

  // Перевіряємо авторизацію Google
  initializeGoogle();
});


/* ========================================
   2. GOOGLE: ІНІЦІАЛІЗАЦІЯ
   ======================================== */

async function initializeGoogle() {

  // Поки Client ID не налаштований,
  // використовуємо тестові події
  if (!CONFIG.google.clientId) {
    console.info('Google API ще не підключено');

    loadDemoEvents();
    return;
  }

  // Авторизацію Google додамо окремим модулем
  console.info('Очікується налаштування Google OAuth');
}


/* ========================================
   3. ТЕСТОВІ ПОДІЇ
   ======================================== */

// Тимчасові дані для перевірки годинника.
// Після підключення Google Calendar цей блок не потрібен.

function loadDemoEvents() {
  const today = new Date();

  function setTime(hours, minutes) {
    const date = new Date(today);
    date.setHours(hours, minutes, 0, 0);
    return date;
  }

  const demoEvents = [
    {
      id: 'demo-1',
      title: 'Робоча зустріч',
      start: setTime(9, 0),
      end: setTime(10, 0),
      color: '#8DCEF3'
    },
    {
      id: 'demo-2',
      title: 'Підготовка матеріалів',
      start: setTime(11, 0),
      end: setTime(12, 30),
      color: '#F4C7AB'
    },
    {
      id: 'demo-3',
      title: 'Консультація',
      start: setTime(14, 0),
      end: setTime(15, 0),
      color: '#B8D7B0'
    }
  ];

  setCalendarEvents(demoEvents);
}


/* ========================================
   4. ПРОЄКТИ
   ======================================== */

async function loadProjects() {
  try {
    const response = await fetch('data/projects.json');

    if (!response.ok) {
      throw new Error('Не вдалося завантажити проєкти');
    }

    const projects = await response.json();

    renderProjects(projects);

  } catch (error) {
    console.error(error);
  }
}


function renderProjects(projects) {

  const workContainer = document.getElementById('work-projects');
  const personalContainer = document.getElementById('personal-projects');

  workContainer.innerHTML = (projects.work || [])
    .map(project => `<div class="project-item">${escapeClockText(project)}</div>`)
    .join('');

  personalContainer.innerHTML = (projects.personal || [])
    .map(project => `<div class="project-item">${escapeClockText(project)}</div>`)
    .join('');
}

