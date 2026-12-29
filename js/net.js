import { SUPABASE_URL, SUPABASE_KEY } from './config.js';

export const ONLINE = Boolean(SUPABASE_URL && SUPABASE_KEY);

// Vrací { send(data) }; příchozí zprávy od druhého hráče jdou do onMessage.
export async function connect(room, onMessage) {
  if (!ONLINE) {
    const bc = new BroadcastChannel('hodiny:' + room);
    bc.onmessage = (e) => onMessage(e.data);
    return { send: (data) => bc.postMessage(data) };
  }
  const { createClient } = await import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.121.0/+esm');
  const channel = createClient(SUPABASE_URL, SUPABASE_KEY).channel('hodiny:' + room);
  channel.on('broadcast', { event: 'state' }, ({ payload }) => onMessage(payload));
  let ready = false;
  await new Promise((resolve, reject) => {
    channel.subscribe((status) => {
      ready = status === 'SUBSCRIBED';
      if (ready) resolve();
      else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') reject(new Error(status));
    });
  });
  return {
    send: (payload) => { if (ready) channel.send({ type: 'broadcast', event: 'state', payload }); },
  };
}
