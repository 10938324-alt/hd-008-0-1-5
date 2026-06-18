<template>
  <div class="modal-overlay" @click.self="$emit('close')">
    <div class="modal-panel">
      <div class="modal-header" :style="{ borderLeftColor: event?.color?.border }">
        <div>
          <p class="eyebrow">
            {{ statusText }}
            <template v-if="event?.archived"> · 已归档</template>
          </p>
          <h2>{{ event?.title }}</h2>
        </div>
        <button class="icon-button" type="button" @click="$emit('close')">×</button>
      </div>

      <div class="event-info">
        <div class="info-row">
          <span class="info-icon">⏰</span>
          <div>
            <p class="info-label">活动时间</p>
            <p class="info-value">{{ formatEventTime(event?.startTime, event?.endTime) }}</p>
          </div>
        </div>

        <div v-if="event?.location" class="info-row">
          <span class="info-icon">📍</span>
          <div>
            <p class="info-label">活动地点</p>
            <p class="info-value">{{ event.location }}</p>
          </div>
        </div>

        <div class="info-row">
          <span class="info-icon">👤</span>
          <div>
            <p class="info-label">组织者</p>
            <p class="info-value">{{ creatorName }}</p>
          </div>
        </div>

        <div v-if="event?.description" class="info-description">
          <p class="info-label">活动说明</p>
          <p class="info-value">{{ event.description }}</p>
        </div>
      </div>

      <div class="event-stats">
        <div class="stat-item">
          <strong>{{ event?.interested?.length || 0 }}</strong>
          <span>人感兴趣</span>
        </div>
        <div class="stat-item">
          <strong>{{ event?.registered?.length || 0 }}</strong>
          <span>人已报名</span>
        </div>
      </div>

      <div v-if="showParticipants && hasParticipants" class="participants-section">
        <h3>参与成员</h3>
        <div v-if="registeredList.length" class="participant-group">
          <span class="group-label">已报名</span>
          <div class="participant-list">
            <div v-for="user in registeredList" :key="user.id" class="participant-item">
              <div class="mini-avatar" :title="user.nickname">
                {{ user.nickname?.charAt(0) || '?' }}
              </div>
              <span>{{ user.nickname }}</span>
            </div>
          </div>
        </div>
        <div v-if="interestedList.length" class="participant-group">
          <span class="group-label">感兴趣</span>
          <div class="participant-list">
            <div v-for="user in interestedList" :key="user.id" class="participant-item">
              <div class="mini-avatar" :title="user.nickname">
                {{ user.nickname?.charAt(0) || '?' }}
              </div>
              <span>{{ user.nickname }}</span>
            </div>
          </div>
        </div>
      </div>

      <div v-if="!event?.archived" class="event-actions">
        <button
          type="button"
          class="ghost-button"
          :class="{ active: participation === PARTICIPATION_STATUS.INTERESTED }"
          @click="$emit('toggle-interested', event.id)"
        >
          {{ participation === PARTICIPATION_STATUS.INTERESTED ? '✓ 已感兴趣' : '☆ 感兴趣' }}
        </button>
        <button
          type="button"
          class="primary-button"
          :class="{ active: participation === PARTICIPATION_STATUS.REGISTERED }"
          @click="$emit('toggle-registered', event.id)"
        >
          {{ participation === PARTICIPATION_STATUS.REGISTERED ? '✓ 已报名' : '立即报名' }}
        </button>
      </div>

      <div v-if="canManage && !event?.archived" class="admin-actions">
        <button type="button" class="ghost-button" @click="$emit('edit', event.id)">
          ✎ 编辑活动
        </button>
        <button type="button" class="ghost-button danger" @click="confirmDelete">
          🗑 删除活动
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue';
import { PARTICIPATION_STATUS, getEventStatus, formatEventTime } from '../domain/eventRules';

const props = defineProps({
  event: { type: Object, required: true },
  participation: { type: String, default: PARTICIPATION_STATUS.NONE },
  currentUserId: { type: String, default: '' },
  profiles: { type: Array, default: () => [] },
  canManage: { type: Boolean, default: false },
});

const emit = defineEmits(['close', 'toggle-interested', 'toggle-registered', 'edit', 'delete']);

const statusText = computed(() => {
  const status = getEventStatus(props.event);
  const map = {
    upcoming: '即将开始',
    ongoing: '进行中',
    archived: '已结束',
  };
  return map[status] || '';
});

const creatorName = computed(() => {
  const creator = props.profiles.find((p) => p.id === props.event?.createdBy);
  return creator?.nickname || '社区管理员';
});

const isCreator = computed(() => {
  return props.currentUserId === props.event?.createdBy;
});

const registeredList = computed(() => {
  return (props.event?.registered || []).map((id) =>
    props.profiles.find((p) => p.id === id),
  ).filter(Boolean);
});

const interestedList = computed(() => {
  return (props.event?.interested || []).map((id) =>
    props.profiles.find((p) => p.id === id),
  ).filter(Boolean);
});

const showParticipants = computed(() => {
  return registeredList.value.length > 0 || interestedList.value.length > 0;
});

const hasParticipants = computed(() => {
  return props.event?.archived || props.event?.registered?.length > 0 || props.event?.interested?.length > 0;
});

function confirmDelete() {
  if (confirm(`确定要删除活动「${props.event?.title}」吗？此操作不可恢复。`)) {
    emit('delete', props.event.id);
  }
}
</script>

<style scoped>
.modal-overlay {
  position: fixed;
  inset: 0;
  display: grid;
  place-items: center;
  background: rgba(23, 32, 38, 0.48);
  backdrop-filter: blur(4px);
  z-index: 100;
  padding: 16px;
}

.modal-panel {
  width: 100%;
  max-width: 520px;
  max-height: 90vh;
  overflow-y: auto;
  background: #fff;
  border-radius: 12px;
  padding: 24px;
  box-shadow: 0 24px 64px rgba(28, 40, 35, 0.18);
}

.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 16px;
  margin-bottom: 20px;
  padding-left: 12px;
  border-left: 4px solid #2d6d63;
}

.modal-header h2 {
  margin: 4px 0 0;
  font-size: 24px;
}

.event-info {
  display: grid;
  gap: 14px;
  margin-bottom: 20px;
}

.info-row {
  display: flex;
  gap: 12px;
  align-items: flex-start;
}

.info-icon {
  font-size: 20px;
  line-height: 1;
  min-width: 24px;
}

.info-label {
  margin: 0;
  color: #6a7774;
  font-size: 12px;
  font-weight: 600;
}

.info-value {
  margin: 2px 0 0;
  font-size: 14px;
  font-weight: 500;
}

.info-description {
  padding-top: 4px;
  border-top: 1px dashed #e0e7e2;
}

.info-description .info-value {
  line-height: 1.6;
  color: #43504d;
}

.event-stats {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
  margin-bottom: 20px;
  padding: 16px;
  background: #f8faf9;
  border-radius: 8px;
}

.stat-item {
  text-align: center;
}

.stat-item strong {
  display: block;
  font-size: 24px;
  color: #2d6d63;
}

.stat-item span {
  color: #6a7774;
  font-size: 13px;
}

.participants-section {
  margin-bottom: 20px;
  padding-top: 20px;
  border-top: 1px solid #e0e7e2;
}

.participants-section h3 {
  margin: 0 0 12px;
  font-size: 16px;
}

.participant-group {
  margin-bottom: 12px;
}

.group-label {
  display: inline-block;
  margin-bottom: 8px;
  padding: 4px 8px;
  background: #e9f2ee;
  color: #286052;
  font-size: 12px;
  font-weight: 700;
  border-radius: 4px;
}

.participant-list {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.participant-item {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 4px 8px 4px 4px;
  background: #f8faf9;
  border-radius: 20px;
  font-size: 13px;
}

.mini-avatar {
  width: 24px;
  height: 24px;
  border-radius: 50%;
  background: #eef5f0;
  color: #2d6d63;
  display: grid;
  place-items: center;
  font-size: 12px;
  font-weight: 700;
}

.event-actions {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
  margin-bottom: 12px;
}

.ghost-button.active {
  background: #e9f2ee;
  border-color: #2d6d63;
  color: #2d6d63;
}

.primary-button.active {
  background: #1a5a4a;
  border-color: #1a5a4a;
}

.admin-actions {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
}

.admin-actions .danger {
  color: #9b3b31;
  border-color: #e5c7c4;
}

@media (max-width: 480px) {
  .event-actions,
  .admin-actions {
    grid-template-columns: 1fr;
  }
}
</style>
