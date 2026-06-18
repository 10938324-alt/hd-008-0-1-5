<template>
  <section class="panel calendar-panel">
    <div class="panel-heading">
      <div>
        <p class="eyebrow">
          社区日历
          <span v-if="canManage" class="role-badge admin">管理员</span>
          <span v-else class="role-badge member">成员</span>
        </p>
        <h2>活动看板</h2>
      </div>
      <div class="header-actions">
        <div class="segmented">
          <button
            type="button"
            :class="{ active: !showArchived }"
            @click="showArchived = false"
          >
            进行中
          </button>
          <button
            type="button"
            :class="{ active: showArchived }"
            @click="showArchived = true"
          >
            已归档
          </button>
        </div>
        <button
          v-if="unreadNotifications.length"
          type="button"
          class="notification-btn"
          @click="showNotifications = !showNotifications"
        >
          🔔
          <span class="notification-badge">{{ unreadNotifications.length }}</span>
        </button>
      </div>
    </div>

    <div v-if="showNotifications && unreadNotifications.length" class="notifications-panel">
      <div class="notifications-header">
        <h3>活动提醒</h3>
        <button type="button" class="ghost-button small" @click="handleMarkAllNotificationsRead">
          全部已读
        </button>
      </div>
      <div class="notification-list">
        <div
          v-for="notification in unreadNotifications"
          :key="notification.id"
          class="notification-item"
          @click="handleNotificationClick(notification)"
        >
          <div class="notification-icon">⏰</div>
          <div class="notification-content">
            <p class="notification-title">{{ notification.title }}</p>
            <p class="notification-message">{{ notification.message }}</p>
            <p class="notification-time">{{ formatNotificationTime(notification.createdAt) }}</p>
          </div>
          <button
            type="button"
            class="icon-button small"
            @click.stop="handleMarkNotificationRead(notification.id)"
          >
            ✓
          </button>
        </div>
      </div>
    </div>

    <div class="calendar-layout">
      <div class="calendar-main">
        <div class="calendar-controls">
          <div class="month-nav">
            <button type="button" class="icon-button" @click="prevMonth">‹</button>
            <h3 class="current-month">{{ currentYear }}年{{ currentMonth + 1 }}月</h3>
            <button type="button" class="icon-button" @click="nextMonth">›</button>
          </div>
          <div class="calendar-actions">
            <button type="button" class="ghost-button" @click="goToToday">今天</button>
            <button
              v-if="canManage"
              type="button"
              class="primary-button"
              @click="openCreateEvent(selectedDate)"
            >
              + 创建活动
            </button>
          </div>
        </div>

        <div class="calendar-weekdays">
          <div v-for="day in weekdays" :key="day" class="weekday">{{ day }}</div>
        </div>

        <div class="calendar-grid">
          <div
            v-for="day in calendarDays"
            :key="day.dateKey"
            class="calendar-day"
            :class="{
              'other-month': !day.isCurrentMonth,
              'today': isToday(day.date),
              'selected': day.dateKey === selectedDate,
              'has-events': eventsByDate[day.dateKey]?.length,
            }"
            @click="selectDate(day.dateKey)"
          >
            <span class="day-number">{{ day.date.getDate() }}</span>
            <div class="day-events">
              <div
                v-for="event in getDisplayEventsForDate(day.dateKey)"
                :key="event.id"
                class="day-event"
                :style="{
                  backgroundColor: event.color.bg,
                  borderLeftColor: event.color.border,
                  color: event.color.text,
                }"
                :class="{ 'archived': event.archived }"
                @click.stop="selectEvent(event.id)"
              >
                <span class="event-time">{{ formatTime(event.startTime) }}</span>
                <span class="event-title">{{ event.title }}</span>
              </div>
            </div>
            <button
              v-if="canManage"
              type="button"
              class="add-event-btn"
              @click.stop="openCreateEvent(day.dateKey)"
              title="在这天创建活动"
            >
              +
            </button>
          </div>
        </div>
      </div>

      <div class="calendar-sidebar">
        <div class="sidebar-section">
          <div class="sidebar-heading">
            <h3>{{ formatSelectedDate }}</h3>
            <span class="count-badge">{{ selectedDateEvents.length }} 个活动</span>
          </div>

          <div v-if="selectedDateEvents.length" class="selected-date-events">
            <div
              v-for="event in selectedDateEvents"
              :key="event.id"
              class="selected-event-item"
              :class="{ active: event.id === selectedEventId }"
              @click="selectEvent(event.id)"
            >
              <div class="event-indicator" :style="{ backgroundColor: event.color.border }"></div>
              <div class="event-info">
                <h4>{{ event.title }}</h4>
                <p class="event-meta">
                  <span>⏰ {{ formatTime(event.startTime) }}</span>
                  <span v-if="event.location">📍 {{ event.location }}</span>
                </p>
                <div class="event-badges">
                  <span v-if="event.registered.includes(currentUserId)" class="badge registered">
                    ✓ 已报名
                  </span>
                  <span v-else-if="event.interested.includes(currentUserId)" class="badge interested">
                    ☆ 感兴趣
                  </span>
                  <span v-if="event.archived" class="badge archived">已归档</span>
                </div>
              </div>
            </div>
          </div>
          <div v-else class="empty-state">
            <p class="empty-icon">📅</p>
            <p>{{ showArchived ? '这一天没有已归档的活动' : '这一天还没有活动安排' }}</p>
            <button
              v-if="!showArchived && canManage"
              type="button"
              class="primary-button"
              @click="openCreateEvent(selectedDate)"
            >
              + 创建活动
            </button>
          </div>
        </div>

        <div v-if="!showArchived && upcomingEvents.length" class="sidebar-section">
          <div class="sidebar-heading">
            <h3>即将开始</h3>
            <span class="count-badge">{{ upcomingEvents.length }}</span>
          </div>
          <div class="upcoming-events">
            <div
              v-for="event in upcomingEvents"
              :key="event.id"
              class="upcoming-event-item"
              @click="goToEvent(event)"
            >
              <div class="upcoming-date">
                <span class="date-day">{{ new Date(event.startTime).getDate() }}</span>
                <span class="date-month">{{ formatMonth(event.startTime) }}</span>
              </div>
              <div class="upcoming-info">
                <h4>{{ event.title }}</h4>
                <p>{{ formatTime(event.startTime) }}</p>
              </div>
            </div>
          </div>
        </div>

        <div class="sidebar-section stats-section">
          <div class="sidebar-heading">
            <h3>活动统计</h3>
          </div>
          <div class="event-stats">
            <div class="stat-item">
              <strong>{{ totals.upcoming }}</strong>
              <span>即将开始</span>
            </div>
            <div class="stat-item">
              <strong>{{ totals.ongoing }}</strong>
              <span>进行中</span>
            </div>
            <div class="stat-item">
              <strong>{{ totals.archived }}</strong>
              <span>已归档</span>
            </div>
          </div>
        </div>
      </div>
    </div>

    <EventEditor
      v-if="showEventEditor"
      :editing-event="editingEvent"
      :selected-date="selectedDate"
      @close="closeEventEditor"
      @create="handleCreateEvent"
      @update="handleUpdateEvent"
    />

    <EventDetail
      v-if="selectedEventId && !showEventEditor"
      :event="selectedEvent"
      :participation="getParticipation(selectedEvent)"
      :current-user-id="currentUserId"
      :profiles="profiles"
      :can-manage="canManage"
      @close="selectedEventId = null"
      @toggle-interested="handleToggleInterested"
      @toggle-registered="handleToggleRegistered"
      @edit="handleEditEvent"
      @delete="handleDeleteEvent"
    />
  </section>
</template>

<script setup>
import { computed, ref, watch } from 'vue';
import { useCommunityCalendar } from '../composables/useCommunityCalendar';
import EventEditor from './EventEditor.vue';
import EventDetail from './EventDetail.vue';
import { formatDateKey } from '../domain/eventRules';

const props = defineProps({
  state: { type: Object, required: true },
  profiles: { type: Array, default: () => [] },
});

const {
  currentYear,
  currentMonth,
  selectedDate,
  selectedEventId,
  showEventEditor,
  editingEvent,
  showArchived,
  canManage,
  calendarDays,
  eventsByDate,
  selectedDateEvents,
  upcomingEvents,
  unreadNotifications,
  totals,
  getCurrentUserId,
  getEventById,
  getParticipation,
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
} = useCommunityCalendar(props.state);

const showNotifications = ref(false);

watch(
  () => unreadNotifications.value.length,
  (newVal) => {
    if (newVal > 0) {
      showNotifications.value = true;
    } else {
      showNotifications.value = false;
    }
  },
);

const weekdays = ['日', '一', '二', '三', '四', '五', '六'];

const currentUserId = computed(() => getCurrentUserId());

const selectedEvent = computed(() => {
  if (!selectedEventId.value) return null;
  const event = getEventById(selectedEventId.value);
  if (!event) return null;
  const index = props.state.events.findIndex((e) => e.id === event.id);
  const color = getEventColor(index);
  return { ...event, color };
});

const formatSelectedDate = computed(() => {
  const date = new Date(selectedDate.value);
  return date.toLocaleDateString('zh-CN', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    weekday: 'long',
  });
});

function getDisplayEventsForDate(dateKey) {
  const events = eventsByDate.value[dateKey] || [];
  return events.filter((e) => (showArchived.value ? e.archived : !e.archived));
}

function formatTime(timeStr) {
  const date = new Date(timeStr);
  return date.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' });
}

function formatMonth(timeStr) {
  const date = new Date(timeStr);
  return date.toLocaleDateString('zh-CN', { month: 'short' });
}

function formatNotificationTime(timeStr) {
  const date = new Date(timeStr);
  const now = new Date();
  const diff = now - date;

  if (diff < 60000) return '刚刚';
  if (diff < 3600000) return `${Math.floor(diff / 60000)}分钟前`;
  if (diff < 86400000) return `${Math.floor(diff / 3600000)}小时前`;

  return date.toLocaleDateString('zh-CN', { month: 'numeric', day: 'numeric' });
}

function goToEvent(event) {
  const eventDate = formatDateKey(event.startTime);
  selectDate(eventDate);
  selectEvent(event.id);

  const startDate = new Date(event.startTime);
  if (startDate.getFullYear() !== currentYear.value || startDate.getMonth() !== currentMonth.value) {
    currentYear.value = startDate.getFullYear();
    currentMonth.value = startDate.getMonth();
  }
}

function handleEditEvent(eventId) {
  selectedEventId.value = null;
  openEditEvent(eventId);
}

function handleNotificationClick(notification) {
  handleMarkNotificationRead(notification.id);
  if (notification.eventId) {
    goToEvent({ id: notification.eventId, startTime: new Date().toISOString() });
  }
}

function getEventColor(index) {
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
</script>

<style scoped>
.calendar-panel {
  overflow: hidden;
}

.role-badge {
  display: inline-block;
  margin-left: 8px;
  padding: 2px 8px;
  font-size: 11px;
  font-weight: 700;
  border-radius: 10px;
  vertical-align: middle;
}

.role-badge.admin {
  background: #e8f4fd;
  color: #1a5a96;
  border: 1px solid #4a90d9;
}

.role-badge.member {
  background: #f0f7f4;
  color: #2d6d63;
  border: 1px solid #7faa9e;
}

.header-actions {
  display: flex;
  gap: 10px;
  align-items: center;
}

.notification-btn {
  position: relative;
  width: 42px;
  height: 42px;
  border: 1px solid #cbd8d2;
  background: #fff;
  border-radius: 8px;
  font-size: 18px;
  cursor: pointer;
}

.notification-badge {
  position: absolute;
  top: -4px;
  right: -4px;
  min-width: 18px;
  height: 18px;
  padding: 0 5px;
  background: #eb5757;
  color: #fff;
  border-radius: 9px;
  font-size: 11px;
  font-weight: 700;
  display: grid;
  place-items: center;
}

.notifications-panel {
  margin-bottom: 16px;
  padding: 16px;
  background: #fff8e6;
  border: 1px solid #f2c94c;
  border-radius: 8px;
}

.notifications-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
}

.notifications-header h3 {
  margin: 0;
  font-size: 16px;
}

.ghost-button.small {
  min-height: 32px;
  padding: 6px 10px;
  font-size: 13px;
}

.icon-button.small {
  width: 28px;
  height: 28px;
  min-height: 28px;
  font-size: 14px;
}

.notification-list {
  display: grid;
  gap: 8px;
}

.notification-item {
  display: flex;
  gap: 10px;
  align-items: center;
  padding: 10px;
  background: #fff;
  border-radius: 6px;
  cursor: pointer;
  transition: background 0.15s;
}

.notification-item:hover {
  background: #fffdf5;
}

.notification-icon {
  font-size: 20px;
}

.notification-content {
  flex: 1;
  min-width: 0;
}

.notification-title {
  margin: 0;
  font-size: 14px;
  font-weight: 600;
}

.notification-message {
  margin: 2px 0;
  font-size: 13px;
  color: #66747a;
}

.notification-time {
  margin: 0;
  font-size: 12px;
  color: #99a3a0;
}

.calendar-layout {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 320px;
  gap: 18px;
}

.calendar-main {
  min-width: 0;
}

.calendar-controls {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  margin-bottom: 16px;
}

.month-nav {
  display: flex;
  align-items: center;
  gap: 12px;
}

.current-month {
  margin: 0;
  font-size: 18px;
  font-weight: 700;
  min-width: 140px;
  text-align: center;
}

.calendar-actions {
  display: flex;
  gap: 8px;
}

.calendar-weekdays {
  display: grid;
  grid-template-columns: repeat(7, 1fr);
  gap: 2px;
  margin-bottom: 4px;
}

.weekday {
  padding: 8px;
  text-align: center;
  font-size: 13px;
  font-weight: 700;
  color: #6a7774;
}

.calendar-grid {
  display: grid;
  grid-template-columns: repeat(7, 1fr);
  gap: 2px;
  background: #e0e7e2;
  border-radius: 8px;
  overflow: hidden;
}

.calendar-day {
  position: relative;
  min-height: 90px;
  padding: 6px;
  background: #fff;
  cursor: pointer;
  transition: background 0.15s;
}

.calendar-day:hover {
  background: #f8faf9;
}

.calendar-day.other-month {
  background: #fafbfa;
}

.calendar-day.other-month .day-number {
  color: #c0c9c5;
}

.calendar-day.today {
  background: #f0f7f4;
}

.calendar-day.today .day-number {
  background: #2d6d63;
  color: #fff;
}

.calendar-day.selected {
  box-shadow: inset 0 0 0 2px #2d6d63;
}

.day-number {
  display: inline-grid;
  width: 24px;
  height: 24px;
  place-items: center;
  font-size: 12px;
  font-weight: 600;
  border-radius: 50%;
}

.day-events {
  display: grid;
  gap: 2px;
  margin-top: 4px;
}

.day-event {
  display: flex;
  gap: 4px;
  align-items: center;
  padding: 3px 5px;
  font-size: 11px;
  line-height: 1.3;
  border-left: 2px solid;
  border-radius: 3px;
  overflow: hidden;
  cursor: pointer;
  transition: transform 0.1s;
}

.day-event:hover {
  transform: translateX(2px);
}

.day-event.archived {
  opacity: 0.6;
}

.event-time {
  font-weight: 600;
  white-space: nowrap;
}

.event-title {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.add-event-btn {
  position: absolute;
  top: 4px;
  right: 4px;
  width: 20px;
  height: 20px;
  border: none;
  background: transparent;
  color: #c0c9c5;
  font-size: 14px;
  font-weight: 700;
  border-radius: 50%;
  cursor: pointer;
  opacity: 0;
  transition: all 0.15s;
}

.calendar-day:hover .add-event-btn {
  opacity: 1;
}

.add-event-btn:hover {
  background: #2d6d63;
  color: #fff;
}

.calendar-sidebar {
  display: grid;
  gap: 16px;
  align-content: start;
}

.sidebar-section {
  padding: 16px;
  background: #fafbfa;
  border-radius: 8px;
  border: 1px solid #e0e7e2;
}

.sidebar-heading {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
}

.sidebar-heading h3 {
  margin: 0;
  font-size: 15px;
}

.selected-date-events {
  display: grid;
  gap: 8px;
}

.selected-event-item {
  display: flex;
  gap: 10px;
  align-items: flex-start;
  padding: 10px;
  background: #fff;
  border: 1px solid #e0e7e2;
  border-radius: 6px;
  cursor: pointer;
  transition: all 0.15s;
}

.selected-event-item:hover,
.selected-event-item.active {
  border-color: #2d6d63;
  background: #f6faf8;
}

.event-indicator {
  width: 4px;
  min-height: 40px;
  border-radius: 2px;
}

.event-info {
  flex: 1;
  min-width: 0;
}

.event-info h4 {
  margin: 0 0 4px;
  font-size: 14px;
}

.event-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin: 0 0 6px;
  font-size: 12px;
  color: #66747a;
}

.event-badges {
  display: flex;
  gap: 4px;
  flex-wrap: wrap;
}

.badge {
  padding: 2px 6px;
  font-size: 11px;
  font-weight: 700;
  border-radius: 4px;
}

.badge.registered {
  background: #e8f8ee;
  color: #1a7a4a;
}

.badge.interested {
  background: #fef3e8;
  color: #a35a1a;
}

.badge.archived {
  background: #f0f0f0;
  color: #888;
}

.empty-state {
  text-align: center;
  padding: 24px 12px;
}

.empty-icon {
  font-size: 36px;
  margin: 0 0 8px;
}

.empty-state p {
  margin: 0 0 12px;
  color: #66747a;
  font-size: 13px;
}

.empty-state .primary-button {
  width: 100%;
}

.upcoming-events {
  display: grid;
  gap: 8px;
}

.upcoming-event-item {
  display: flex;
  gap: 12px;
  align-items: center;
  padding: 8px;
  background: #fff;
  border: 1px solid #e0e7e2;
  border-radius: 6px;
  cursor: pointer;
  transition: all 0.15s;
}

.upcoming-event-item:hover {
  border-color: #2d6d63;
}

.upcoming-date {
  display: grid;
  place-items: center;
  min-width: 48px;
  height: 48px;
  background: #eef5f0;
  border-radius: 6px;
  text-align: center;
}

.date-day {
  display: block;
  font-size: 18px;
  font-weight: 700;
  color: #2d6d63;
  line-height: 1;
}

.date-month {
  display: block;
  font-size: 11px;
  color: #66747a;
}

.upcoming-info {
  flex: 1;
  min-width: 0;
}

.upcoming-info h4 {
  margin: 0 0 2px;
  font-size: 13px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.upcoming-info p {
  margin: 0;
  font-size: 12px;
  color: #66747a;
}

.stats-section {
  background: #fff;
}

.event-stats {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 8px;
}

.event-stats .stat-item {
  text-align: center;
  padding: 8px;
  background: #fafbfa;
  border-radius: 6px;
}

.event-stats .stat-item strong {
  display: block;
  font-size: 20px;
  color: #2d6d63;
}

.event-stats .stat-item span {
  font-size: 11px;
  color: #66747a;
}

@media (max-width: 980px) {
  .calendar-layout {
    grid-template-columns: 1fr;
  }

  .calendar-sidebar {
    order: -1;
  }
}

@media (max-width: 640px) {
  .calendar-day {
    min-height: 70px;
    padding: 4px;
  }

  .day-event .event-time {
    display: none;
  }

  .calendar-controls {
    flex-direction: column;
    align-items: stretch;
  }

  .month-nav {
    justify-content: space-between;
  }

  .calendar-actions {
    justify-content: space-between;
  }
}
</style>
