require('dotenv').config();
const { connect, close } = require('../config/rabbitmq');

const QUEUE_NAME = process.env.QUEUE_NAME || 'task_queue';

/**
 * NACK (Negative Acknowledgement) CONSUMER
 * 
 * Demonstrates rejecting messages and dead letter handling:
 * 
 * - channel.ack(msg): Positive acknowledgement - remove message from queue
 * - channel.nack(msg, false, true): Reject and requeue the message
 * - channel.nack(msg, false, false): Reject and DON'T requeue (send to dead letter if configured)
 * - channel.reject(msg, false): Same as nack but only for single message
 * 
 * Use cases:
 * - Message validation failures
 * - Temporary errors (requeue)
 * - Permanent errors (don't requeue, send to DLQ)
 */

let messageAttempts = {}; // Track retry attempts per message
const MAX_RETRIES = 3;

async function startNackConsumer() {
    try {
        console.log('🔄 Starting NACK/REJECT Consumer...\n');
        
        const { channel } = await connect();

        // Declare the main queue
        await channel.assertQueue(QUEUE_NAME, { durable: false });

        // Declare a Dead Letter Queue (DLQ) for permanently failed messages
        const DLQ_NAME = `${QUEUE_NAME}_dlq`;
        await channel.assertQueue(DLQ_NAME, { durable: false });

        console.log(`📬 Waiting for messages in queue: ${QUEUE_NAME}`);
        console.log(`🪦 Dead Letter Queue: ${DLQ_NAME}`);
        console.log('⚡ Mode: NACK/REJECT with retry logic');
        console.log(`📊 Max retries: ${MAX_RETRIES}\n`);

        channel.prefetch(1);

        channel.consume(
            QUEUE_NAME,
            async (msg) => {
                if (msg) {
                    const messageContent = msg.content.toString();
                    let data;

                    try {
                        data = JSON.parse(messageContent);
                    } catch {
                        data = { content: messageContent };
                    }

                    const messageId = data.id || msg.fields.deliveryTag;
                    const currentAttempts = messageAttempts[messageId] || 0;
                    messageAttempts[messageId] = currentAttempts + 1;

                    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
                    console.log('📨 Received message');
                    console.log('   Content:', data.content);
                    console.log('   Message ID:', messageId);
                    console.log('   Attempt:', messageAttempts[messageId]);
                    console.log('   Redelivered:', msg.fields.redelivered);
                    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

                    try {
                        // Simulate processing with potential failures
                        await processMessage(data);

                        // ✅ Success - acknowledge
                        channel.ack(msg);
                        delete messageAttempts[messageId]; // Clear retry count
                        
                        console.log('✅ Message acknowledged successfully\n');

                    } catch (error) {
                        console.error('❌ Processing failed:', error.message);

                        if (messageAttempts[messageId] < MAX_RETRIES) {
                            // ⚠️  NACK and REQUEUE - give it another try
                            console.log(`🔄 Requeuing message (attempt ${messageAttempts[messageId]}/${MAX_RETRIES})`);
                            channel.nack(msg, false, true); // requeue = true
                            console.log('   Message will be redelivered\n');

                        } else {
                            // ❌ Max retries exceeded - send to Dead Letter Queue
                            console.log(`💀 Max retries exceeded for message ${messageId}`);
                            console.log('   Sending to Dead Letter Queue...');
                            
                            // Send to DLQ
                            const dlqMessage = {
                                ...data,
                                error: error.message,
                                attempts: messageAttempts[messageId],
                                failedAt: new Date().toISOString(),
                                originalQueue: QUEUE_NAME
                            };

                            channel.sendToQueue(
                                DLQ_NAME,
                                Buffer.from(JSON.stringify(dlqMessage)),
                                { persistent: true }
                            );

                            // NACK without requeue - remove from main queue
                            channel.nack(msg, false, false); // requeue = false
                            delete messageAttempts[messageId];

                            console.log('   ✅ Moved to DLQ\n');
                        }
                    }
                }
            },
            {
                noAck: false
            }
        );

        console.log('✅ Consumer is running. Press Ctrl+C to exit.\n');

    } catch (error) {
        console.error('❌ Error starting consumer:', error.message);
        process.exit(1);
    }
}

/**
 * Simulate message processing with failures
 */
async function processMessage(data) {
    return new Promise((resolve, reject) => {
        const processingTime = Math.random() * 2000 + 500;
        
        console.log(`⚙️  Processing message ${data.id}... (${Math.round(processingTime)}ms)`);
        
        setTimeout(() => {
            // Simulate 40% failure rate to demonstrate NACK behavior
            if (Math.random() < 0.4) {
                reject(new Error('Simulated processing error'));
            } else {
                console.log(`✨ Successfully processed message ${data.id}`);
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
startNackConsumer().catch(console.error);

