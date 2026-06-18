import { computed, reactive, ref, watch, onMounted, onUnmounted } from 'vue';
import {
  EVENT_STATUS,
  PARTICIPATION_STATUS,
  REMINDER_HOUR,
  REMINDER_MINUTE,
  getEventStatus,
  shouldSendReminder,
  getReminderTime,
  formatDateKey,
  formatEventTime,
  getDaysInMonth,
  getFirstDayOfMonth,
  isSameDay,
  isToday,
  getParticipationStatus,
  getEventColor,
} from '../domain/eventRules';
import { USER_ROLES, isAdmin } from '../domain/growthRules';
import {
  addEvent,
  updateEvent,
  deleteEvent,
  toggleInterested,
  toggleRegistered,
  archiveExpiredEvents,
  addNotification,
  markNotificationRead,
  markAllNotificationsRead,
  canManageEvents,
} from '../services/storageService';

let state = null;
let reminderCheckInterval = null;

function ensureState(sharedState) {
  if (sharedState && !state) {
    state = sharedState;
  }
  return state;
}

export function useCommunityCalendar(sharedState = null) {
  const currentState = ensureState(sharedState);

  const currentYear = ref(new Date().getFullYear());
  const currentMonth = ref(new Date().getMonth());
  const selectedDate = ref(formatDateKey(new Date()));
  const selectedEventId = ref(null);
  const showEventEditor = ref(false);
  const editingEvent = ref(null);
  const showArchived = ref(false);

  if (currentState) {
    archiveExpiredEvents(currentState);
  }

  const canManage = computed(() => {
    if (!currentState) return false;
    const userId = currentState.currentUserId;
    return canManageEvents(currentState, userId);
  });

  const currentUserProfile = computed(() => {
    if (!currentState) return null;
    return currentState.profiles.find((p) => p.id === currentState.currentUserId);
  });

  const events = computed(() => {
    if (!currentState) return [];
    return currentState.events;
  });

  const activeEvents = computed(() => {
    return events.value.filter((event) => !event.archived);
  });

  const archivedEvents = computed(() => {
    return events.value.filter((event) => event.archived);
  });

  const displayEvents = computed(() => {
    return showArchived.value ? archivedEvents.value : activeEvents.value;
  });

  const calendarDays = computed(() => {
    const year = currentYear.value;
    const month = currentMonth.value;
    const daysInMonth = getDaysInMonth(year, month);
    const firstDay = getFirstDayOfMonth(year, month);
    const days = [];

    const prevMonth = month === 0 ? 11 : month - 1;
    const prevYear = month === 0 ? year - 1 : year;
    const daysInPrevMonth = getDaysInMonth(prevMonth, prevYear);

    for (let i = firstDay - 1; i >= 0; i--) {
      days.push({
        date: new Date(prevYear, prevMonth, daysInPrevMonth - i),
        dateKey: formatDateKey(new Date(prevYear, prevMonth, daysInPrevMonth - i)),
        isCurrentMonth: false,
      });
    }

    for (let day = 1; day <= daysInMonth; day++) {
      days.push({
        date: new Date(year, month, day),
        dateKey: formatDateKey(new Date(year, month, day)),
        isCurrentMonth: true,
      });
    }

    const remainingDays = 42 - days.length;
    const nextMonth = month === 11 ? 0 : month + 1;
    const nextYear = month === 11 ? year + 1 : year;
    for (let day = 1; day <= remainingDays; day++) {
      days.push({
        date: new Date(nextYear, nextMonth, day),
        dateKey: formatDateKey(new Date(nextYear, nextMonth, day)),
        isCurrentMonth: false,
      });
    }

    return days;
  });

  const eventsByDate = computed(() => {
    const byDate = {};
    events.value.forEach((event, index) => {
      const startKey = formatDateKey(event.startTime);
      const endKey = formatDateKey(event.endTime);
      const color = getEventColor(index);

      if (!byDate[startKey]) byDate[startKey] = [];
      byDate[startKey].push({ ...event, color });

      if (startKey !== endKey) {
        const startDate = new Date(event.startTime);
        const endDate = new Date(event.endTime);
        const current = new Date(startDate);
        current.setDate(current.getDate() + 1);

        while (formatDateKey(current) <= endKey) {
          const key = formatDateKey(current);
          if (!byDate[key]) byDate[key] = [];
          byDate[key].push({ ...event, color, isContinuation: true });
          current.setDate(current.getDate() + 1);
        }
      }
    });
    return byDate;
  });

  const selectedDateEvents = computed(() => {
    return (eventsByDate.value[selectedDate.value] || []).filter(
      (event) => showArchived.value ? event.archived : !event.archived,
    );
  });

  const upcomingEvents = computed(() => {
    const now = new Date();
    return activeEvents.value
      .filter((event) => new Date(event.startTime) > now)
      .sort((a, b) => new Date(a.startTime) - new Date(b.startTime))
      .slice(0, 5);
  });

  const notifications = computed(() => {
    if (!currentState) return [];
    const userId = currentState.currentUserId;
    return currentState.notifications.filter((n) => n.userId === userId);
  });

  const unreadNotifications = computed(() => {
    return notifications.value.filter((n) => !n.read);
  });

  const totals = computed(() => ({
    upcoming: activeEvents.value.filter((e) => getEventStatus(e) === EVENT_STATUS.UPCOMING).length,
    ongoing: activeEvents.value.filter((e) => getEventStatus(e) === EVENT_STATUS.ONGOING).length,
    archived: archivedEvents.value.length,
    total: events.value.length,
  }));

  function getCurrentUserId() {
    return currentState?.currentUserId || '';
  }

  function getProfileById(userId) {
    if (!currentState) return null;
    return currentState.profiles.find((p) => p.id === userId);
  }

  function getEventById(eventId) {
    return events.value.find((e) => e.id === eventId);
  }

  function getParticipation(event) {
    const userId = getCurrentUserId();
    return getParticipationStatus(event, userId);
  }

  function prevMonth() {
    if (currentMonth.value === 0) {
      currentMonth.value = 11;
      currentYear.value--;
    } else {
      currentMonth.value--;
    }
  }

  function nextMonth() {
    if (currentMonth.value === 11) {
      currentMonth.value = 0;
      currentYear.value++;
    } else {
      currentMonth.value++;
    }
  }

  function goToToday() {
    const now = new Date();
    currentYear.value = now.getFullYear();
    currentMonth.value = now.getMonth();
    selectedDate.value = formatDateKey(now);
  }

  function selectDate(dateKey) {
    selectedDate.value = dateKey;
    selectedEventId.value = null;
  }

  function selectEvent(eventId) {
    selectedEventId.value = eventId;
  }

  function openCreateEvent(dateKey) {
    if (!canManage.value) {
      console.warn('权限不足：只有管理员可以创建活动');
      return;
    }
    editingEvent.value = null;
    showEventEditor.value = true;
    if (dateKey) {
      selectedDate.value = dateKey;
    }
  }

  function openEditEvent(eventId) {
    if (!canManage.value) {
      console.warn('权限不足：只有管理员可以编辑活动');
      return;
    }
    const event = getEventById(eventId);
    if (event) {
      editingEvent.value = { ...event };
      showEventEditor.value = true;
    }
  }

  function closeEventEditor() {
    showEventEditor.value = false;
    editingEvent.value = null;
  }

  function handleCreateEvent(eventData) {
    if (!currentState || !canManage.value) return null;
    const userId = getCurrentUserId();
    return addEvent(currentState, eventData, userId);
  }

  function handleUpdateEvent(eventId, updates) {
    if (!currentState || !canManage.value) return null;
    const userId = getCurrentUserId();
    return updateEvent(currentState, eventId, updates, userId);
  }

  function handleDeleteEvent(eventId) {
    if (!currentState || !canManage.value) return false;
    const userId = getCurrentUserId();
    return deleteEvent(currentState, eventId, userId);
  }

  function handleToggleInterested(eventId) {
    if (!currentState) return null;
    const userId = getCurrentUserId();
    return toggleInterested(currentState, eventId, userId);
  }

  function handleToggleRegistered(eventId) {
    if (!currentState) return null;
    const userId = getCurrentUserId();
    return toggleRegistered(currentState, eventId, userId);
  }

  function checkAndSendReminders() {
    if (!currentState) return;

    const now = new Date();
    const userId = getCurrentUserId();

    events.value.forEach((event) => {
      if (event.archived) return;
      if (!event.registered.includes(userId)) return;
      if (event.remindedTo.includes(userId)) return;

      if (shouldSendReminder(event, now)) {
        addNotification(currentState, {
          type: 'reminder',
          title: '活动提醒',
          message: `「${event.title}」将于明天开始，记得参加哦！`,
          eventId: event.id,
          userId,
        });
        event.remindedTo.push(userId);
      }
    });

    if (currentState) {
      archiveExpiredEvents(currentState);
    }
  }

  function handleMarkNotificationRead(notificationId) {
    if (!currentState) return;
    markNotificationRead(currentState, notificationId);
  }

  function handleMarkAllNotificationsRead() {
    if (!currentState) return;
    const userId = getCurrentUserId();
    markAllNotificationsRead(currentState, userId);
  }

  function startReminderCheck() {
    checkAndSendReminders();
    reminderCheckInterval = setInterval(checkAndSendReminders, 60000);
  }

  function stopReminderCheck() {
    if (reminderCheckInterval) {
      clearInterval(reminderCheckInterval);
      reminderCheckInterval = null;
    }
  }

  onMounted(() => {
    startReminderCheck();
  });

  onUnmounted(() => {
    stopReminderCheck();
  });

  return {
    currentYear,
    currentMonth,
    selectedDate,
    selectedEventId,
    showEventEditor,
    editingEvent,
    showArchived,
    canManage,
    currentUserProfile,
    events,
    activeEvents,
    archivedEvents,
    displayEvents,
    calendarDays,
    eventsByDate,
    selectedDateEvents,
    upcomingEvents,
    notifications,
    unreadNotifications,
    totals,
    getCurrentUserId,
    getProfileById,
    getEventById,
    getParticipation,
    getEventStatus,
    formatEventTime,
    isSameDay,
    isToday,
    prevMonth,
    nextMonth,
    goToToday,
    selectDate,
    selectEvent,
    openCreateEvent,
    openEditEvent,
    closeEventEditor,
    handleCreateEvent,
    handleUpdateEvent,
    handleDeleteEvent,
    handleToggleInterested,
    handleToggleRegistered,
    handleMarkNotificationRead,
    handleMarkAllNotificationsRead,
    EVENT_STATUS,
    PARTICIPATION_STATUS,
    REMINDER_HOUR,
    REMINDER_MINUTE,
    USER_ROLES,
  };
}

export { ensureState };
