// Load test for position whispers: N clients join presence-space.{id} and each whispers `pos` at a fixed rate.
// Signs channel auth with REVERB_APP_SECRET, so it measures Reverb alone (local or managed).
//
//   node scripts/reverb-load.mjs [clients=30] [rate=10] [seconds=20] [spaceId=1]
//
// Reads REVERB_APP_KEY, REVERB_APP_SECRET, REVERB_HOST, REVERB_PORT and REVERB_SCHEME from the environment or .env.
import { createHmac } from 'node:crypto';
import { readFileSync } from 'node:fs';
import Pusher from 'pusher-js';

const [clients = 30, rate = 10, seconds = 20, spaceId = 1] = process.argv.slice(2).map(Number);
const env = { ...readEnv('.env'), ...process.env };
const channelName = `presence-space.${spaceId}`;
const secure = env.REVERB_SCHEME === 'https';

const latencies = [];
let sent = 0;
let received = 0;

const members = await Promise.all(Array.from({ length: clients }, (_, i) => join(100_000 + i)));
console.log(`${clients} clients joined ${channelName}; each sends ${rate}/s for ${seconds}s`);

const started = Date.now();
const timers = members.map(({ channel }, i) =>
    setInterval(() => {
        channel.trigger('client-pos', { x: i, y: sent % 20, facing: 'down', moving: true, t: Date.now() });
        sent++;
    }, 1000 / rate),
);

await new Promise((resolve) => setTimeout(resolve, seconds * 1000));
timers.forEach(clearInterval);
await new Promise((resolve) => setTimeout(resolve, 1000));

latencies.sort((a, b) => a - b);
const pct = (p) => latencies[Math.min(latencies.length - 1, Math.floor((latencies.length * p) / 100))] ?? NaN;
const expected = sent * (clients - 1);

console.log(`sent ${sent} whispers (${(sent / ((Date.now() - started) / 1000)).toFixed(0)}/s)`);
console.log(`delivered ${received} of ${expected} expected (${((received / expected) * 100).toFixed(1)}%)`);
console.log(`latency ms: p50 ${pct(50)}  p95 ${pct(95)}  p99 ${pct(99)}  max ${latencies.at(-1)}`);

members.forEach(({ pusher }) => pusher.disconnect());
process.exit(0);

function join(userId) {
    const pusher = new Pusher(env.REVERB_APP_KEY, {
        wsHost: env.REVERB_HOST,
        wsPort: Number(env.REVERB_PORT),
        wssPort: Number(env.REVERB_PORT),
        forceTLS: secure,
        enabledTransports: secure ? ['wss'] : ['ws'],
        cluster: '',
        channelAuthorization: {
            customHandler: ({ socketId, channelName }, callback) => {
                const channel_data = JSON.stringify({ user_id: String(userId), user_info: { id: userId } });
                const signature = createHmac('sha256', env.REVERB_APP_SECRET)
                    .update(`${socketId}:${channelName}:${channel_data}`)
                    .digest('hex');
                callback(null, { auth: `${env.REVERB_APP_KEY}:${signature}`, channel_data });
            },
        },
    });

    const channel = pusher.subscribe(channelName);
    channel.bind('client-pos', (data) => {
        received++;
        latencies.push(Date.now() - data.t);
    });

    return new Promise((resolve, reject) => {
        channel.bind('pusher:subscription_succeeded', () => resolve({ pusher, channel }));
        channel.bind('pusher:subscription_error', reject);
    });
}

function readEnv(path) {
    try {
        return Object.fromEntries(
            readFileSync(path, 'utf8')
                .split('\n')
                .map((line) => line.match(/^([A-Z0-9_]+)=(.*)$/))
                .filter(Boolean)
                .map(([, key, value]) => [key, value.replace(/^"|"$/g, '')]),
        );
    } catch {
        return {};
    }
}
