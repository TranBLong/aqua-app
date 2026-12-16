import {
  MQTT_URL,
  MQTT_FALLBACK_URL,
  MQTT_PREFIX,
} from '../config';

// Paho MQTT JavaScript
const PahoModule = require('paho-mqtt');
const Paho = PahoModule.default || PahoModule;
const Client = Paho.MQTT?.Client || Paho.Client;
const Message = Paho.MQTT?.Message || Paho.Message;

const ENDPOINTS = [MQTT_URL, MQTT_FALLBACK_URL];

let client = null;
let currentUserId = null;
let endpointIndex = 0;
let reconnectTimer = null;
let reconnectDelay = 2000;
let connecting = false;
let stopped = true;

const subscriptions = new Set();
const listeners = new Set();

let connectionStatus = 'disconnected';

function emit(event) {
  listeners.forEach((listener) => listener(event));
}

export function addMqttListener(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function setConnectionStatus(status) {
  connectionStatus = status;
  emit({ type: 'connection', status });
}

function getEndpoint(url) {
  const match = url.match(
    /^(wss?):\/\/([^/:]+):(\d+)(\/.*)?$/
  );

  if (!match) throw new Error('MQTT URL không hợp lệ');

  return {
    host: match[2],
    port: Number(match[3]),
    path: match[4] || '/mqtt',
    useSSL: match[1] === 'wss',
  };
}

function parseSensorMessage(payload) {
  try {
    const data = JSON.parse(payload);

    if (!data || typeof data !== 'object' || Array.isArray(data)) {
      return null;
    }

    const result = {};
    const numericFields = [
      'temp', 'hum', 'ph', 'do', 'turbidity', 'uptime',
    ];

    numericFields.forEach((key) => {
      if (typeof data[key] === 'number' && Number.isFinite(data[key])) {
        result[key] = data[key];
      }
    });

    ['pump', 'aerator', 'feeder', 'alert'].forEach((key) => {
      if (typeof data[key] === 'boolean') {
        result[key] = data[key];
      } else if (data[key] === 0 || data[key] === 1) {
        result[key] = Boolean(data[key]);
      }
    });

    if (data.mode === 'auto' || data.mode === 'manual') {
      result.mode = data.mode;
    }

    return Object.keys(result).length ? result : null;
  } catch (_) {
    return null;
  }
}

function subscribeAll() {
  if (!client?.isConnected()) return;

  subscriptions.forEach((topic) => {
    try {
      client.subscribe(topic, { qos: 0 });
    } catch (e) {
      console.warn('[MQTT] Subscribe lỗi:', topic, e.message);
    }
  });
}

function scheduleReconnect(delay) {
  if (stopped || reconnectTimer) return;

  reconnectTimer = setTimeout(() => {
    reconnectTimer = null;
    connectAttempt();
  }, delay);
}

function nextReconnectDelay() {
  const delay = reconnectDelay;
  reconnectDelay = Math.min(reconnectDelay * 2, 30000);
  return delay;
}

function connectAttempt() {
  if (stopped || connecting) return;

  connecting = true;
  setConnectionStatus('reconnecting');

  const endpoint = ENDPOINTS[endpointIndex];

  try {
    const { host, port, path, useSSL } = getEndpoint(endpoint);

    // Client ID riêng theo user và phiên app.
    const uid = String(currentUserId || 'guest')
      .replace(/[^a-zA-Z0-9]/g, '')
      .slice(0, 8);

    const randomId = Math.random().toString(16).slice(2, 10);
    const clientId = `aq${uid}${randomId}`;

    client = new Client(host, port, path, clientId);

    client.onConnectionLost = (response) => {
      connecting = false;

      if (stopped) return;

      console.warn('[MQTT] Mất kết nối:', response?.errorMessage);

      setConnectionStatus('reconnecting');
      scheduleReconnect(nextReconnectDelay());
    };

    client.onMessageArrived = (message) => {
      const topic = message.destinationName;
      const payload = message.payloadString;

      if (topic.endsWith('/sensors')) {
        const data = parseSensorMessage(payload);

        if (data) {
          emit({ type: 'sensors', data });
        }

        return;
      }

      if (topic.endsWith('/status')) {
        if (payload === 'online' || payload === 'offline') {
          emit({ type: 'deviceStatus', status: payload });
        }
      }
    };

    client.connect({
      useSSL,
      timeout: 8,
      keepAliveInterval: 30,
      mqttVersion: 4,

      onSuccess: () => {
        connecting = false;
        reconnectDelay = 2000;

        setConnectionStatus('connected');
        subscribeAll();
      },

      onFailure: (error) => {
        connecting = false;

        console.warn('[MQTT] Kết nối thất bại:', error?.errorMessage);

        // Thử endpoint dự phòng trước khi bắt đầu backoff.
        if (endpointIndex === 0) {
          endpointIndex = 1;
          scheduleReconnect(0);
        } else {
          endpointIndex = 0;
          setConnectionStatus('reconnecting');
          scheduleReconnect(nextReconnectDelay());
        }
      },
    });
  } catch (e) {
    connecting = false;
    console.warn('[MQTT] Khởi tạo lỗi:', e.message);

    endpointIndex = endpointIndex === 0 ? 1 : 0;
    scheduleReconnect(nextReconnectDelay());
  }
}

export function connectMqtt(userId) {
  if (!userId) return;

  if (client && currentUserId === userId && !stopped) return;

  disconnectMqtt();

  currentUserId = userId;
  stopped = false;
  endpointIndex = 0;
  reconnectDelay = 2000;

  connectAttempt();
}

export function subscribeMqtt(topic) {
  subscriptions.add(topic);

  if (client?.isConnected()) {
    client.subscribe(topic, { qos: 0 });
  }
}

export function unsubscribeMqtt(topic) {
  subscriptions.delete(topic);

  if (client?.isConnected()) {
    try {
      client.unsubscribe(topic);
    } catch (e) {
      console.warn('[MQTT] Unsubscribe lỗi:', e.message);
    }
  }
}

export function publishMqtt(topic, payload) {
  if (!client?.isConnected()) {
    throw new Error('MQTT chưa kết nối');
  }

  const message = new Message(payload);
  message.destinationName = topic;
  message.qos = 1;
  message.retained = false;

  client.send(message);

  return true;
}

export function getMqttPrefix() {
  return MQTT_PREFIX;
}

export function disconnectMqtt() {
  stopped = true;
  connecting = false;

  if (reconnectTimer) {
    clearTimeout(reconnectTimer);
    reconnectTimer = null;
  }

  if (client) {
    try {
      if (client.isConnected()) client.disconnect();
    } catch (_) {}
  }

  client = null;
  subscriptions.clear();
  currentUserId = null;

  setConnectionStatus('disconnected');
}

export function getMqttConnectionStatus() {
  return connectionStatus;
}
