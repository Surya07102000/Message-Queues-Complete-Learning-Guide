require('dotenv').config();
const { connect } = require('../config/rabbitmq');

/**
 * PUBLISH-SUBSCRIBE PATTERN (Fanout Exchange)
 * 
 * Unlike queues where each message goes to ONE consumer,
 * pub-sub delivers the SAME message to ALL subscribers.
 * 
 * How it works:
 * 1. Publisher sends message to an EXCHANGE (not directly to queue)
 * 2. Exchange "fans out" the message to ALL bound queues
 * 3. Each subscriber gets its own copy of the message
 * 
 * Use cases:
 * - Logging systems (all log processors get all logs)
 * - Real-time notifications (all connected clients get updates)
 * - Event broadcasting (notify multiple services)
 * - Cache invalidation (inform all servers)
 */

const EXCHANGE_NAME = 'logs_exchange';

/**
 * Publisher - sends messages to the exchange
 */
async function publisher() {
    try {
        const { channel } = await connect();

        // Declare a FANOUT exchange
        // Fanout = broadcast to all bound queues
        await channel.assertExchange(EXCHANGE_NAME, 'fanout', {
            durable: false
        });

        console.log('📤 Publisher ready to broadcast messages\n');

        // Simulate sending log messages
        const logMessages = [
            { level: 'INFO', message: 'Application started successfully' },
            { level: 'WARNING', message: 'High memory usage detected' },
            { level: 'ERROR', message: 'Failed to connect to database' },
            { level: 'INFO', message: 'User logged in' },
            { level: 'DEBUG', message: 'Processing request...' }
        ];

        let index = 0;
        setInterval(() => {
            if (index < logMessages.length) {
                const log = logMessages[index];
                const timestamp = new Date().toISOString();
                
                const message = JSON.stringify({
                    ...log,
                    timestamp
                });

                // Publish to exchange (not to a specific queue)
                channel.publish(EXCHANGE_NAME, '', Buffer.from(message));
                
                console.log(`📡 Broadcasted [${log.level}]:`, log.message);
                index++;
            }
        }, 2000);

    } catch (error) {
        console.error('❌ Publisher error:', error.message);
    }
}

/**
 * Subscriber - receives ALL messages from the exchange
 */
async function subscriber(subscriberId, logLevel) {
    try {
        const { channel } = await connect();

        await channel.assertExchange(EXCHANGE_NAME, 'fanout', {
            durable: false
        });

        // Create an exclusive queue (deleted when connection closes)
        const q = await channel.assertQueue('', { exclusive: true });

        // Bind queue to exchange
        await channel.bindQueue(q.queue, EXCHANGE_NAME, '');

        console.log(`\n🟢 Subscriber ${subscriberId} (${logLevel}) started`);
        console.log(`   Queue: ${q.queue}`);
        console.log(`   Bound to exchange: ${EXCHANGE_NAME}\n`);

        channel.consume(
            q.queue,
            (msg) => {
                if (msg) {
                    const log = JSON.parse(msg.content.toString());
                    
                    // Filter by log level (each subscriber can process differently)
                    if (!logLevel || log.level === logLevel) {
                        console.log(`[Subscriber ${subscriberId}] 📨 Received [${log.level}]:`, log.message);
                        console.log(`   Timestamp: ${log.timestamp}\n`);
                    }
                }
            },
            { noAck: true }
        );

    } catch (error) {
        console.error(`❌ Subscriber ${subscriberId} error:`, error.message);
    }
}

// Demo
console.log('🚀 Publish-Subscribe Pattern Demo');
console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
console.log('💡 One message → ALL subscribers receive it');
console.log('💡 Using FANOUT exchange for broadcasting\n');

// Wait a bit for connections
setTimeout(async () => {
    // Start publisher
    await publisher();

    // Start multiple subscribers
    await subscriber('A', null);        // Receives ALL logs
    await subscriber('B', 'ERROR');     // Only interested in errors
    await subscriber('C', null);        // Receives ALL logs

    console.log('\n✅ Publisher and Subscribers are running!');
    console.log('📊 Watch how the same message reaches all subscribers\n');
}, 1000);

// Graceful shutdown
process.on('SIGINT', () => {
    console.log('\n🛑 Shutting down pub-sub demo...');
    process.exit(0);
});

