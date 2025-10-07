require('dotenv').config();
const { connect } = require('../config/rabbitmq');

const QUEUE_NAME = process.env.QUEUE_NAME || 'task_queue';

/**
 * COMPETING CONSUMERS PATTERN
 * 
 * This demonstrates how multiple consumers can work together to process
 * messages from the same queue (work distribution / load balancing).
 * 
 * Key points:
 * - Multiple consumers subscribe to the same queue
 * - RabbitMQ distributes messages in a round-robin fashion
 * - Each message is delivered to only ONE consumer
 * - With prefetch(1), messages are distributed fairly based on consumer availability
 * 
 * Benefits:
 * - Horizontal scaling
 * - Increased throughput
 * - Fault tolerance (if one consumer fails, others continue)
 */

async function startCompetingConsumer(consumerId) {
    try {
        const { channel } = await connect();

        await channel.assertQueue(QUEUE_NAME, { durable: false });

        // Fair dispatch: Don't give more than one message to a consumer at a time
        channel.prefetch(1);

        console.log(`\n🟢 Consumer ${consumerId} started`);
        console.log(`📬 Listening on queue: ${QUEUE_NAME}`);
        console.log('⚡ Ready to compete for messages!\n');

        channel.consume(
            QUEUE_NAME,
            async (msg) => {
                if (msg) {
                    const data = JSON.parse(msg.content.toString());
                    
                    console.log(`[Consumer ${consumerId}] 📨 Received message:`, data.content);
                    
                    // Simulate variable processing time
                    const processingTime = Math.random() * 3000 + 1000;
                    console.log(`[Consumer ${consumerId}] ⚙️  Processing... (${Math.round(processingTime)}ms)`);
                    
                    await new Promise(resolve => setTimeout(resolve, processingTime));
                    
                    channel.ack(msg);
                    console.log(`[Consumer ${consumerId}] ✅ Completed!\n`);
                }
            },
            { noAck: false }
        );

    } catch (error) {
        console.error(`❌ Consumer ${consumerId} error:`, error.message);
    }
}

// Start multiple competing consumers
const NUM_CONSUMERS = 3;

console.log('🚀 Starting Competing Consumers Demo');
console.log(`📊 Number of consumers: ${NUM_CONSUMERS}`);
console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
console.log('💡 Messages will be distributed across all consumers');
console.log('💡 Each message goes to only ONE consumer (round-robin)');
console.log('💡 This demonstrates horizontal scaling!\n');

// Start all consumers
for (let i = 1; i <= NUM_CONSUMERS; i++) {
    startCompetingConsumer(i);
}

console.log(`\n✅ ${NUM_CONSUMERS} consumers are now competing for messages!`);
console.log('📤 Send some messages using the producer to see load balancing in action\n');

// Graceful shutdown
process.on('SIGINT', () => {
    console.log('\n🛑 Shutting down all consumers...');
    process.exit(0);
});

