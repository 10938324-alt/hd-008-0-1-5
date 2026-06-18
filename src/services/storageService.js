import { dailyTasks } from '../data/catalog';
import { getDateKey, getWeekKey } from '../domain/dateRules';
import { normalizeProfile, USER_ROLES, isAdmin } from '../domain/growthRules';
import { normalizeEvent, getEventStatus, EVENT_STATUS } from '../domain/eventRules';

const STORAGE_KEY = 'community-growth-system-v1';

export function createInitialState() {
  const now = new Date();
  const tomorrow = new Date(now);
  tomorrow.setDate(tomorrow.getDate() + 1);
  const nextWeek = new Date(now);
  nextWeek.setDate(nextWeek.getDate() + 7);
  const yesterday = new Date(now);
  yesterday.setDate(yesterday.getDate() - 1);
  const twoDaysAgo = new Date(now);
  twoDaysAgo.setDate(twoDaysAgo.getDate() - 2);

  const demoEvent1Start = new Date(tomorrow);
  demoEvent1Start.setHours(19, 0, 0, 0);
  const demoEvent1End = new Date(tomorrow);
  demoEvent1End.setHours(21, 0, 0, 0);

  const demoEvent2Start = new Date(nextWeek);
  demoEvent2Start.setHours(14, 0, 0, 0);
  const demoEvent2End = new Date(nextWeek);
  demoEvent2End.setHours(17, 0, 0, 0);

  const demoEvent3Start = new Date(yesterday);
  demoEvent3Start.setHours(20, 0, 0, 0);
  const demoEvent3End = new Date(yesterday);
  demoEvent3End.setHours(22, 0, 0, 0);

  return {
    currentUserId: 'user-1',
    activeProfileId: 'user-1',
    dateKey: getDateKey(now),
    weekKey: getWeekKey(now),
    dailyTasks: createDailyTaskState(),
    profiles: [
      createProfile({
        id: 'user-1',
        nickname: '当前用户',
        role: USER_ROLES.ADMIN,
        exp: 0,
        avatar: '',
        stats: {
          completedTasks: 0,
          signInStreak: 0,
          bestSignInStreak: 0,
          totalSignIns: 0,
        },
      }),
      createProfile({
        id: 'user-2',
        nickname: '林小满',
        role: USER_ROLES.MEMBER,
        exp: 740,
        avatar: '',
        weeklyExp: 180,
        lastActiveAt: new Date(now.getTime() - 3600000).toISOString(),
        stats: {
          completedTasks: 16,
          signInStreak: 5,
          bestSignInStreak: 8,
          totalSignIns: 18,
        },
      }),
      createProfile({
        id: 'user-3',
        nickname: '社区阿哲',
        role: USER_ROLES.MEMBER,
        exp: 1380,
        avatar: '',
        weeklyExp: 260,
        lastActiveAt: new Date(now.getTime() - 7200000).toISOString(),
        stats: {
          completedTasks: 28,
          signInStreak: 3,
          bestSignInStreak: 12,
          totalSignIns: 32,
        },
      }),
      createProfile({
        id: 'user-4',
        nickname: '晚风记录员',
        role: USER_ROLES.MEMBER,
        exp: 2320,
        avatar: '',
        weeklyExp: 90,
        lastActiveAt: new Date(now.getTime() - 10800000).toISOString(),
        stats: {
          completedTasks: 45,
          signInStreak: 1,
          bestSignInStreak: 15,
          totalSignIns: 53,
        },
      }),
    ],
    events: [
      createEvent({
        title: '社区读书分享会',
        description: '一起分享最近读过的好书，交流阅读心得，拓展视野。',
        location: '社区活动室 A',
        startTime: demoEvent1Start.toISOString(),
        endTime: demoEvent1End.toISOString(),
        createdBy: 'user-1',
        interested: ['user-2', 'user-4'],
        registered: ['user-2'],
      }),
      createEvent({
        title: '周末户外徒步活动',
        description: '相约一起去郊外徒步，呼吸新鲜空气，锻炼身体。',
        location: '西山森林公园',
        startTime: demoEvent2Start.toISOString(),
        endTime: demoEvent2End.toISOString(),
        createdBy: 'user-1',
        interested: ['user-1', 'user-2', 'user-3'],
        registered: ['user-1', 'user-3'],
      }),
      createEvent({
        title: '技术交流茶话会',
        description: '聊聊最近的技术趋势，分享工作中的经验和挑战。',
        location: '线上腾讯会议',
        startTime: demoEvent3Start.toISOString(),
        endTime: demoEvent3End.toISOString(),
        createdBy: 'user-1',
        interested: ['user-1', 'user-3', 'user-4'],
        registered: ['user-1', 'user-3', 'user-4'],
      }),
    ],
    notifications: [],
  };
}

export function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialState();
    return normalizeState(JSON.parse(raw));
  } catch (error) {
    console.warn('读取社区成长系统数据失败，已使用初始数据。', error);
    return createInitialState();
  }
}

export function saveState(state) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

export function clearState() {
  localStorage.removeItem(STORAGE_KEY);
}

export function createDailyTaskState() {
  return dailyTasks.map((task) => ({
    id: task.id,
    progress: 0,
    claimed: false,
  }));
}

export function getProfileById(state, userId) {
  return state.profiles.find((p) => p.id === userId);
}

export function createProfile(payload = {}) {
  return normalizeProfile({
    id: payload.id || crypto.randomUUID(),
    nickname: payload.nickname || '新成员',
    avatar: payload.avatar || '',
    role: payload.role || USER_ROLES.MEMBER,
    exp: Number(payload.exp || 0),
    weeklyExp: Number(payload.weeklyExp || 0),
    lastSignInDate: payload.lastSignInDate || '',
    lastActiveAt: payload.lastActiveAt || new Date().toISOString(),
    stats: {
      completedTasks: Number(payload.stats?.completedTasks || 0),
      signInStreak: Number(payload.stats?.signInStreak || 0),
      bestSignInStreak: Number(payload.stats?.bestSignInStreak || 0),
      totalSignIns: Number(payload.stats?.totalSignIns || 0),
    },
  });
}

export function createEvent(payload = {}) {
  return normalizeEvent({
    ...payload,
    id: payload.id || crypto.randomUUID(),
    createdBy: payload.createdBy || '',
    createdAt: payload.createdAt || new Date().toISOString(),
  });
}

export function canManageEvents(state, userId) {
  const profile = getProfileById(state, userId);
  return isAdmin(profile);
}

export function addEvent(state, eventData, userId) {
  if (!canManageEvents(state, userId)) {
    console.warn('权限不足：只有管理员可以创建活动');
    return null;
  }
  const event = createEvent(eventData);
  state.events.unshift(event);
  return event;
}

export function updateEvent(state, eventId, updates, userId) {
  if (!canManageEvents(state, userId)) {
    console.warn('权限不足：只有管理员可以编辑活动');
    return null;
  }
  const index = state.events.findIndex((e) => e.id === eventId);
  if (index !== -1) {
    state.events[index] = normalizeEvent({
      ...state.events[index],
      ...updates,
      updatedAt: new Date().toISOString(),
    });
    return state.events[index];
  }
  return null;
}

export function deleteEvent(state, eventId, userId) {
  if (!canManageEvents(state, userId)) {
    console.warn('权限不足：只有管理员可以删除活动');
    return false;
  }
  const index = state.events.findIndex((e) => e.id === eventId);
  if (index !== -1) {
    state.events.splice(index, 1);
    return true;
  }
  return false;
}

export function toggleInterested(state, eventId, userId) {
  const event = state.events.find((e) => e.id === eventId);
  if (!event) return null;

  const interestedIndex = event.interested.indexOf(userId);
  if (interestedIndex !== -1) {
    event.interested.splice(interestedIndex, 1);
  } else {
    event.interested.push(userId);
  }
  event.updatedAt = new Date().toISOString();
  return event;
}

export function toggleRegistered(state, eventId, userId) {
  const event = state.events.find((e) => e.id === eventId);
  if (!event) return null;

  const registeredIndex = event.registered.indexOf(userId);
  if (registeredIndex !== -1) {
    event.registered.splice(registeredIndex, 1);
  } else {
    event.registered.push(userId);
    const interestedIndex = event.interested.indexOf(userId);
    if (interestedIndex !== -1) {
      event.interested.splice(interestedIndex, 1);
    }
  }
  event.updatedAt = new Date().toISOString();
  return event;
}

export function archiveExpiredEvents(state) {
  const now = new Date();
  let archivedCount = 0;

  state.events.forEach((event) => {
    const status = getEventStatus(event, now);
    if (status === EVENT_STATUS.ARCHIVED && !event.archived) {
      event.archived = true;
      event.updatedAt = now.toISOString();
      archivedCount++;
    }
  });

  return archivedCount;
}

export function addNotification(state, notification) {
  state.notifications.unshift({
    id: notification.id || crypto.randomUUID(),
    type: notification.type || 'info',
    title: notification.title || '',
    message: notification.message || '',
    eventId: notification.eventId || '',
    userId: notification.userId || '',
    read: false,
    createdAt: notification.createdAt || new Date().toISOString(),
  });
}

export function markNotificationRead(state, notificationId) {
  const notification = state.notifications.find((n) => n.id === notificationId);
  if (notification) {
    notification.read = true;
  }
}

export function markAllNotificationsRead(state, userId) {
  state.notifications.forEach((n) => {
    if (n.userId === userId) {
      n.read = true;
    }
  });
}

function normalizeState(state) {
  const initialState = createInitialState();
  return {
    ...initialState,
    ...state,
    dailyTasks: normalizeDailyTasks(state.dailyTasks),
    profiles: Array.isArray(state.profiles) && state.profiles.length
      ? state.profiles.map((profile) => createProfile(profile))
      : initialState.profiles,
    events: Array.isArray(state.events) && state.events.length
      ? state.events.map((event) => createEvent(event))
      : initialState.events,
    notifications: Array.isArray(state.notifications) ? state.notifications : initialState.notifications,
  };
}

function normalizeDailyTasks(tasks = []) {
  return dailyTasks.map((task) => {
    const saved = tasks.find((entry) => entry.id === task.id);
    return {
      id: task.id,
      progress: Math.min(task.goal, Math.max(0, Number(saved?.progress || 0))),
      claimed: Boolean(saved?.claimed),
    };
  });
}
