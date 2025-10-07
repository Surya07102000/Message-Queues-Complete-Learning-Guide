require('dotenv').config();
const { connect, close } = require('../config/rabbitmq');

const PERSISTENT_QUEUE = process.env.PERSISTENT_QUEUE || 'persistent_task_queue';

/**
 * PERSISTENT MESSAGE CONSUMER
 * 
 * This consumer handles messages from a DURABLE queue with PERSISTENT messages.
 * 
 * Key concepts:
 * - Durable Queue: Queue survives RabbitMQ restarts
 * - Persistent Messages: Messages are written to disk
 * - Manual ACK: Ensures message reliability
 * 
 * Even if RabbitMQ crashes and restarts, these messages won't be lost!
 * 
 * Trade-off: Slightly slower due to disk I/O, but much more reliable
 */

async function startPersistentConsumer() {
    try {
        console.log('🔄 Starting PERSISTENT Message Consumer...\n');
        
        const { channel } = await connect();

        // Declare a DURABLE queue (survives RabbitMQ restarts)
        await channel.assertQueue(PERSISTENT_QUEUE, {
            durable: true // Queue persists across RabbitMQ restarts
        });

        console.log(`📬 Waiting for messages in queue: ${PERSISTENT_QUEUE}`);
        console.log('💾 Mode: PERSISTENT with DURABLE QUEUE');
        console.log('🛡️  Full reliability:');
        console.log('   ✅ Queue survives RabbitMQ restarts (durable)');
        console.log('   ✅ Messages written to disk (persistent)');
        console.log('   ✅ Manual acknowledgement (reliable processing)\n');

        // Limit concurrent processing
        channel.prefetch(1);

        channel.consume(
            PERSISTENT_QUEUE,
            async (msg) => {
                if (msg) {
                    const messageContent = msg.content.toString();
                    let data;

                    try {
                        data = JSON.parse(messageContent);
                    } catch {
                        data = { content: messageContent };
                    }

                    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
                    console.log('📨 Received PERSISTENT message');
                    console.log('   Content:', data.content);
                    console.log('   Message ID:', data.id);
                    console.log('   Timestamp:', data.timestamp);
                    console.log('   Persistent:', data.persistent);
                    console.log('   Redelivered:', msg.fields.redelivered);
                    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

                    try {
                        // Process the message
                        await processMessage(data);

                        // Acknowledge after successful processing
                        channel.ack(msg);
                        
                        console.log('✅ Message acknowledged and removed from disk');
                        console.log('💡 This message survived because:');
                        console.log('   - It was marked as persistent (written to disk)');
                        console.log('   - The queue is durable (survives restarts)');
                        console.log('   - Manual ACK ensures processing completion\n');

                    } catch (error) {
                        console.error('❌ Error processing message:', error.message);
                        console.log('⚠️  Message NOT acknowledged - will be redelivered');
                        console.log('   Message remains safely on disk\n');
                    }
                }
            },
            {
                noAck: false // Manual acknowledgement
            }
        );

        console.log('✅ Consumer is running. Press Ctrl+C to exit.');
        console.log('💡 Try restarting RabbitMQ while messages are queued - they will survive!\n');

    } catch (error) {
        console.error('❌ Error starting consumer:', error.message);
        process.exit(1);
    }
}

/**
 * Simulate message processing
 */
async function processMessage(data) {
    return new Promise((resolve, reject) => {
        const processingTime = Math.random() * 3000 + 1000;
        
        console.log(`⚙️  Processing persistent message ${data.id}...`);
        console.log(`   Processing time: ${Math.round(processingTime)}ms`);
        
        setTimeout(() => {
            // 5% failure rate
            if (Math.random() < 0.05) {
                reject(new Error('Simulated processing failure'));
            } else {
                console.log(`✨ Successfully processed persistent message ${data.id}`);
                resolve();
            }
        }, processingTime);
    });
}

// Graceful shutdown
process.on('SIGINT', async () => {
    console.log('\n🛑 Shutting down consumer...');
    await close();
    process.exit(0);
});

process.on('SIGTERM', async () => {
    console.log('\n🛑 Shutting down consumer...');
    await close();
    process.exit(0);
});

// Start the consumer
startPersistentConsumer().catch(console.error);

