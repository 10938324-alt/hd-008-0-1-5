<template>
  <div class="modal-overlay" @click.self="$emit('close')">
    <div class="modal-panel">
      <div class="modal-header">
        <div>
          <p class="eyebrow">{{ editingEvent ? '编辑活动' : '创建活动' }}</p>
          <h2>{{ editingEvent ? '修改活动信息' : '发布新活动' }}</h2>
        </div>
        <button class="icon-button" type="button" @click="$emit('close')">×</button>
      </div>

      <form class="event-form" @submit.prevent="handleSubmit">
        <label>
          <span>活动标题</span>
          <input
            v-model="form.title"
            type="text"
            placeholder="请输入活动标题"
            required
          />
        </label>

        <label>
          <span>活动地点</span>
          <input
            v-model="form.location"
            type="text"
            placeholder="请输入活动地点"
          />
        </label>

        <div class="date-time-group">
          <label>
            <span>开始日期</span>
            <input
              v-model="form.startDate"
              type="date"
              required
            />
          </label>
          <label>
            <span>开始时间</span>
            <input
              v-model="form.startTime"
              type="time"
              required
            />
          </label>
        </div>

        <div class="date-time-group">
          <label>
            <span>结束日期</span>
            <input
              v-model="form.endDate"
              type="date"
              required
            />
          </label>
          <label>
            <span>结束时间</span>
            <input
              v-model="form.endTime"
              type="time"
              required
            />
          </label>
        </div>

        <label>
          <span>活动说明</span>
          <textarea
            v-model="form.description"
            rows="4"
            placeholder="请输入活动的详细说明..."
          ></textarea>
        </label>

        <div v-if="errorMessage" class="error-message">
          {{ errorMessage }}
        </div>

        <div class="form-actions">
          <button type="button" class="ghost-button" @click="$emit('close')">
            取消
          </button>
          <button type="submit" class="primary-button">
            {{ editingEvent ? '保存修改' : '发布活动' }}
          </button>
        </div>
      </form>
    </div>
  </div>
</template>

<script setup>
import { reactive, ref, watch } from 'vue';

const props = defineProps({
  editingEvent: { type: Object, default: null },
  selectedDate: { type: String, default: '' },
});

const emit = defineEmits(['close', 'create', 'update']);

const errorMessage = ref('');

function getDefaultDateTime(offsetHours = 1) {
  const now = new Date();
  if (props.selectedDate) {
    const [year, month, day] = props.selectedDate.split('-').map(Number);
    now.setFullYear(year, month - 1, day);
    now.setHours(19, 0, 0, 0);
  } else {
    now.setHours(now.getHours() + offsetHours, 0, 0, 0);
  }
  return {
    date: now.toISOString().split('T')[0],
    time: now.toTimeString().slice(0, 5),
  };
}

function initForm() {
  if (props.editingEvent) {
    const start = new Date(props.editingEvent.startTime);
    const end = new Date(props.editingEvent.endTime);
    return {
      title: props.editingEvent.title || '',
      description: props.editingEvent.description || '',
      location: props.editingEvent.location || '',
      startDate: start.toISOString().split('T')[0],
      startTime: start.toTimeString().slice(0, 5),
      endDate: end.toISOString().split('T')[0],
      endTime: end.toTimeString().slice(0, 5),
    };
  }

  const startDefault = getDefaultDateTime(1);
  const endDefault = getDefaultDateTime(3);

  return {
    title: '',
    description: '',
    location: '',
    startDate: startDefault.date,
    startTime: startDefault.time,
    endDate: endDefault.date,
    endTime: endDefault.time,
  };
}

const form = reactive(initForm());

watch(
  () => props.editingEvent,
  () => {
    Object.assign(form, initForm());
    errorMessage.value = '';
  },
  { deep: true },
);

watch(
  () => props.selectedDate,
  () => {
    if (!props.editingEvent && props.selectedDate) {
      const defaults = getDefaultDateTime(1);
      const endDefaults = getDefaultDateTime(3);
      form.startDate = defaults.date;
      form.startTime = defaults.time;
      form.endDate = endDefaults.date;
      form.endTime = endDefaults.time;
    }
  },
);

function validateForm() {
  errorMessage.value = '';

  if (!form.title.trim()) {
    errorMessage.value = '请输入活动标题';
    return false;
  }

  const start = new Date(`${form.startDate}T${form.startTime}`);
  const end = new Date(`${form.endDate}T${form.endTime}`);

  if (start >= end) {
    errorMessage.value = '结束时间必须晚于开始时间';
    return false;
  }

  return true;
}

function handleSubmit() {
  if (!validateForm()) return;

  const startTime = new Date(`${form.startDate}T${form.startTime}`).toISOString();
  const endTime = new Date(`${form.endDate}T${form.endTime}`).toISOString();

  const eventData = {
    title: form.title.trim(),
    description: form.description.trim(),
    location: form.location.trim(),
    startTime,
    endTime,
  };

  if (props.editingEvent) {
    emit('update', props.editingEvent.id, eventData);
  } else {
    emit('create', eventData);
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
  max-width: 560px;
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
}

.modal-header h2 {
  margin: 4px 0 0;
  font-size: 24px;
}

.event-form {
  display: grid;
  gap: 14px;
}

.event-form label {
  display: grid;
  gap: 6px;
  color: #43504d;
  font-size: 13px;
  font-weight: 700;
}

.event-form input,
.event-form textarea {
  width: 100%;
  min-height: 42px;
  border: 1px solid #d5ddd8;
  border-radius: 8px;
  background: #fff;
  color: #172026;
  padding: 10px 12px;
  outline: none;
  font: inherit;
  resize: vertical;
}

.event-form input:focus,
.event-form textarea:focus {
  border-color: #2d6d63;
  box-shadow: 0 0 0 3px rgba(45, 109, 99, 0.14);
}

.date-time-group {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
}

.error-message {
  padding: 10px 12px;
  background: #fef2f2;
  border: 1px solid #fecaca;
  border-radius: 8px;
  color: #991b1b;
  font-size: 13px;
}

@media (max-width: 480px) {
  .date-time-group {
    grid-template-columns: 1fr;
  }
}
</style>
