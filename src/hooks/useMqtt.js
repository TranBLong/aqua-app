import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';

import { MQTT_PREFIX } from '../config';
import { useAuth } from '../AuthContext';

import {
  connectMqtt,
  disconnectMqtt,
  subscribeMqtt,
  unsubscribeMqtt,
  publishMqtt,
  addMqttListener,
} from '../mqtt/mqttClient';

export function useMqtt(pondId) {
  const { user } = useAuth();

  const [connected, setConnected] = useState(false);
  const [latest, setLatest] = useState(null);

  const [status, setStatus] = useState({
    connection: 'disconnected',
    device: null,
  });

  useFocusEffect(
    useCallback(() => {
      if (!pondId || !user?.uid) return;

      const sensorsTopic = `${MQTT_PREFIX}/${pondId}/sensors`;
      const statusTopic = `${MQTT_PREFIX}/${pondId}/status`;

      setLatest(null);

      const removeListener = addMqttListener((event) => {
        if (event.type === 'connection') {
          setConnected(event.status === 'connected');

          setStatus((old) => ({
            ...old,
            connection: event.status,
          }));
        }

        if (event.type === 'sensors') {
          setLatest(event.data);
        }

        if (event.type === 'deviceStatus') {
          setStatus((old) => ({
            ...old,
            device: event.status,
          }));
        }
      });

      connectMqtt(user.uid);

      subscribeMqtt(sensorsTopic);
      subscribeMqtt(statusTopic);

      return () => {
        unsubscribeMqtt(sensorsTopic);
        unsubscribeMqtt(statusTopic);

        removeListener();

        disconnectMqtt();
      };
    }, [pondId, user?.uid])
  );

  const publish = useCallback(
    (command) => {
      const topic = `${MQTT_PREFIX}/${pondId}/control`;
      return publishMqtt(topic, command);
    },
    [pondId]
  );

  return {
    connected,
    latest,
    status,
    publish,
  };
}
