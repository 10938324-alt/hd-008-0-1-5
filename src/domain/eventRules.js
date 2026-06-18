export const EVENT_STATUS = {
  UPCOMING: 'upcoming',
  ONGOING: 'ongoing',
  ARCHIVED: 'archived',
};

export const PARTICIPATION_STATUS = {
  INTERESTED: 'interested',
  REGISTERED: 'registered',
  NONE: 'none',
};

export const REMINDER_HOUR = 20;
export const REMINDER_MINUTE = 0;

export function getEventStatus(event, now = new Date()) {
  const endTime = new Date(event.endTime);
  const startTime = new Date(event.startTime);

  if (now > endTime) {
    return EVENT_STATUS.ARCHIVED;
  }
  if (now >= startTime && now <= endTime) {
    return EVENT_STATUS.ONGOING;
  }
  return EVENT_STATUS.UPCOMING;
}

export function shouldSendReminder(event, now = new Date()) {
  const startTime = new Date(event.startTime);
  const reminderDate = new Date(startTime);
  reminderDate.setDate(reminderDate.getDate() - 1);
  reminderDate.setHours(REMINDER_HOUR, REMINDER_MINUTE, 0, 0);

  return now >= reminderDate && now < startTime;
}

export function getReminderTime(event) {
  const startTime = new Date(event.startTime);
  const reminderTime = new Date(startTime);
  reminderTime.setDate(reminderTime.getDate() - 1);
  reminderTime.setHours(REMINDER_HOUR, REMINDER_MINUTE, 0, 0);
  return reminderTime;
}

export function formatEventTime(startTime, endTime) {
  const start = new Date(startTime);
  const end = new Date(endTime);
  const options = { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' };
  return `${start.toLocaleString('zh-CN', options)} - ${end.toLocaleString('zh-CN', { hour: '2-digit', minute: '2-digit' })}`;
}

export function formatDateKey(date) {
  const d = new Date(date);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getDaysInMonth(year, month) {
  return new Date(year, month + 1, 0).getDate();
}

export function getFirstDayOfMonth(year, month) {
  return new Date(year, month, 1).getDay();
}

export function isSameDay(date1, date2) {
  const d1 = new Date(date1);
  const d2 = new Date(date2);
  return d1.getFullYear() === d2.getFullYear() &&
    d1.getMonth() === d2.getMonth() &&
    d1.getDate() === d2.getDate();
}

export function isToday(date) {
  return isSameDay(date, new Date());
}

export function normalizeEvent(event) {
  return {
    id: event.id || crypto.randomUUID(),
    title: String(event.title || '').trim() || '未命名活动',
    description: String(event.description || '').trim(),
    location: String(event.location || '').trim(),
    startTime: new Date(event.startTime).toISOString(),
    endTime: new Date(event.endTime).toISOString(),
    createdBy: String(event.createdBy || ''),
    createdAt: event.createdAt ? new Date(event.createdAt).toISOString() : new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    interested: Array.isArray(event.interested) ? event.interested : [],
    registered: Array.isArray(event.registered) ? event.registered : [],
    remindedTo: Array.isArray(event.remindedTo) ? event.remindedTo : [],
    archived: Boolean(event.archived),
  };
}

export function getParticipationStatus(event, userId) {
  if (event.registered.includes(userId)) {
    return PARTICIPATION_STATUS.REGISTERED;
  }
  if (event.interested.includes(userId)) {
    return PARTICIPATION_STATUS.INTERESTED;
  }
  return PARTICIPATION_STATUS.NONE;
}

export function getEventColor(index = 0) {
  const colors = [
    { bg: '#e8f4fd', border: '#4a90d9', text: '#1a5a96' },
    { bg: '#e8f8ee', border: '#4ab37a', text: '#1a7a4a' },
    { bg: '#fef3e8', border: '#f2994a', text: '#a35a1a' },
    { bg: '#fde8e8', border: '#eb5757', text: '#961a1a' },
    { bg: '#f3e8fd', border: '#9b51e0', text: '#5a1a96' },
    { bg: '#fdf8e8', border: '#f2c94c', text: '#a37a1a' },
  ];
  return colors[index % colors.length];
}
