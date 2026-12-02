
/* ========================================
   1. GOOGLE CALENDAR API
   ======================================== */

const CALENDAR_API =
  'https://www.googleapis.com/calendar/v3/calendars/primary/events';


/* ========================================
   2. ОТРИМАННЯ ПОДІЙ
   ======================================== */

async function loadCalendarEvents(accessToken) {
  const now = new Date();

  // Початок і кінець поточного дня за Києвом
  const date = new Intl.DateTimeFormat('en-CA', {
    timeZone: CONFIG.timezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).format(now);

  const timeMin = new Date(`${date}T00:00:00+02:00`);
  const timeMax = new Date(`${date}T00:00:00+02:00`);

  // Наступний день
  timeMax.setDate(timeMax.getDate() + 1);

  const params = new URLSearchParams({
    timeMin: timeMin.toISOString(),
    timeMax: timeMax.toISOString(),
    singleEvents: 'true',
    orderBy: 'startTime',
    maxResults: '100'
  });

  const response = await fetch(
    `${CALENDAR_API}?${params}`,
    {
      headers: {
        Authorization: `Bearer ${accessToken}`
      }
    }
  );

  if (!response.ok) {
    throw new Error(`Google Calendar error: ${response.status}`);
  }

  const data = await response.json();

  // Відкидаємо події на весь день
  const events = (data.items || [])
    .filter(item => item.start?.dateTime && item.end?.dateTime)
    .map(item => ({
      id: item.id,
      title: item.summary || 'Без назви',
      start: new Date(item.start.dateTime),
      end: new Date(item.end.dateTime),
      color: item.colorId
        ? getGoogleEventColor(item.colorId)
        : '#8DCEF3'
    }));

  setCalendarEvents(events);

  return events;
}


/* ========================================
   3. КОЛЬОРИ GOOGLE CALENDAR
   ======================================== */

// Таблиця кольорів буде отримана з Google API.
// Поки використовуємо стандартний колір для подій,
// якщо колір не вдалося визначити.

const GOOGLE_COLORS = {};

function getGoogleEventColor(colorId) {
  return GOOGLE_COLORS[colorId] || '#8DCEF3';
}


/* ========================================
   4. ОНОВЛЕННЯ КАЛЕНДАРЯ
   ======================================== */

function startCalendarRefresh(accessToken) {
  loadCalendarEvents(accessToken).catch(error => {
    console.error('Не вдалося завантажити календар:', error);
  });

  setInterval(() => {
    loadCalendarEvents(accessToken).catch(error => {
      console.error('Не вдалося оновити календар:', error);
    });
  }, CONFIG.refreshInterval);
}

