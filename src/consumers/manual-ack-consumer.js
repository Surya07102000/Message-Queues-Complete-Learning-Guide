require('dotenv').config();
const { connect, close } = require('../config/rabbitmq');

const QUEUE_NAME = process.env.QUEUE_NAME || 'task_queue';

/**
 * MANUAL-ACKNOWLEDGEMENT CONSUMER
 * 
 * In manual-ack mode, the consumer explicitly tells RabbitMQ when to remove
 * the message from the queue (after successful processing).
 * 
 * ✅ SAFE: If the consumer crashes before ACK, the message remains in queue
 *          and will be redelivered to another consumer or the same one when it restarts.
 * 
 * Use case: When message reliability is critical (default for production)
 */

async function startManualAckConsumer() {
    try {
        console.log('🔄 Starting MANUAL-ACK Consumer...\n');
        
        const { channel } = await connect();

        // Declare the queue (idempotent operation)
        await channel.assertQueue(QUEUE_NAME, { durable: false });

        // Limit concurrent messages being processed
        // This ensures fair distribution and prevents overwhelming a single consumer
        channel.prefetch(1);

        console.log(`📬 Waiting for messages in queue: ${QUEUE_NAME}`);
        console.log('✅ Mode: MANUAL-ACKNOWLEDGEMENT');
        console.log('🛡️  Messages are acknowledged ONLY after successful processing');
        console.log('   If this process crashes, messages will be redelivered!\n');

        // Consume messages with MANUAL-ACK (noAck: false or omitted)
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

                    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
                    console.log('📨 Received message (MANUAL-ACK)');
                    console.log('   Content:', data.content);
                    console.log('   Message ID:', data.id);
                    console.log('   Timestamp:', data.timestamp);
                    console.log('   Redelivered:', msg.fields.redelivered);
                    console.log('   ⏳ Message NOT yet acknowledged - processing...');
                    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

                    try {
                        // Process the message
                        await processMessage(data);

                        // ✅ ACKNOWLEDGE: Tell RabbitMQ we successfully processed the message
                        channel.ack(msg);
                        
                        console.log('✅ Message acknowledged:', data.id);
                        console.log('   RabbitMQ will now remove this message from the queue\n');

                    } catch (error) {
                        console.error('❌ Error processing message:', error.message);
                        console.log('⚠️  Message NOT acknowledged - it will be redelivered\n');
                        
                        // Don't acknowledge - message will be redelivered
                        // Optionally, you can reject with channel.nack() or channel.reject()
                    }
                }
            },
            {
                noAck: false // MANUAL-ACKNOWLEDGEMENT: We must explicitly ack messages
            }
        );

        console.log('✅ Consumer is running. Press Ctrl+C to exit.\n');

    } catch (error) {
        console.error('❌ Error starting consumer:', error.message);
        process.exit(1);
    }
}

/**
 * Simulate message processing
 * In real applications, this could be:
 * - Database operations
 * - API calls
 * - File processing
 * - Sending emails
 * - Complex calculations
 */
async function processMessage(data) {
    return new Promise((resolve, reject) => {
        // Simulate processing delay
        const processingTime = Math.random() * 3000 + 1000; // 1-4 seconds
        
        console.log(`⚙️  Processing message ${data.id}...`);
        console.log(`   Estimated time: ${Math.round(processingTime)}ms`);
        
        setTimeout(() => {
            // Simulate occasional failures (10% chance)
            if (Math.random() < 0.1) {
                reject(new Error('Simulated processing failure'));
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
startManualAckConsumer().catch(console.error);

