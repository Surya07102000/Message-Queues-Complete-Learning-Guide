require('dotenv').config();
const { connect, close } = require('../config/rabbitmq');

const QUEUE_NAME = process.env.QUEUE_NAME || 'task_queue';

/**
 * AUTO-ACKNOWLEDGEMENT CONSUMER
 * 
 * In auto-ack mode, RabbitMQ immediately removes the message from the queue
 * as soon as it's delivered to the consumer, BEFORE processing.
 * 
 * ⚠️  RISK: If the consumer crashes during processing, the message is LOST!
 * 
 * Use case: When message loss is acceptable and you prioritize throughput
 */

async function startAutoAckConsumer() {
    try {
        console.log('🔄 Starting AUTO-ACK Consumer...\n');
        
        const { channel } = await connect();

        // Declare the queue (idempotent operation)
        await channel.assertQueue(QUEUE_NAME, { durable: false });

        // Limit concurrent messages being processed
        channel.prefetch(1);

        console.log(`📬 Waiting for messages in queue: ${QUEUE_NAME}`);
        console.log('⚡ Mode: AUTO-ACKNOWLEDGEMENT');
        console.log('⚠️  Warning: Messages are auto-acknowledged before processing');
        console.log('   If this process crashes, unprocessed messages will be LOST!\n');

        // Consume messages with AUTO-ACK enabled (noAck: true)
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
                    console.log('📨 Received message (AUTO-ACK)');
                    console.log('   Content:', data.content);
                    console.log('   Message ID:', data.id);
                    console.log('   Timestamp:', data.timestamp);
                    console.log('   ✅ Message ALREADY acknowledged automatically');
                    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

                    // Simulate processing time
                    await processMessage(data);

                    console.log('✨ Processing completed for message:', data.id);
                    console.log('   Note: If crash occurred during processing, message would be LOST\n');
                }
            },
            {
                noAck: true // AUTO-ACKNOWLEDGEMENT: Message is acked immediately upon delivery
            }
        );

        console.log('✅ Consumer is running. Press Ctrl+C to exit.\n');

    } catch (error) {
        console.error('❌ Error starting consumer:', error.message);
        process.exit(1);
    }
}

/**
 * Simulate message processing (could fail or take time)
 */
async function processMessage(data) {
    return new Promise((resolve) => {
        // Simulate processing delay
        const processingTime = Math.random() * 2000 + 500; // 0.5-2.5 seconds
        
        console.log(`⚙️  Processing message ${data.id}... (${Math.round(processingTime)}ms)`);
        
        setTimeout(() => {
            resolve();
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
startAutoAckConsumer().catch(console.error);

