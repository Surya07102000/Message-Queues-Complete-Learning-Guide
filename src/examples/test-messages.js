require('dotenv').config();
const axios = require('axios');

const PRODUCER_URL = `http://localhost:${process.env.PRODUCER_PORT || 3000}`;

/**
 * Test script to send various types of messages to the producer
 */

async function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

async function sendMessage(endpoint, data) {
    try {
        const response = await axios.post(`${PRODUCER_URL}${endpoint}`, data);
        console.log(`✅ ${endpoint}:`, response.data.message);
        return response.data;
    } catch (error) {
        console.error(`❌ Error sending to ${endpoint}:`, error.message);
        if (error.response) {
            console.error('   Response:', error.response.data);
        }
    }
}

async function runTests() {
    console.log('🧪 Starting Message Queue Tests\n');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

    // Test 1: Send a single message
    console.log('📝 Test 1: Sending a single message');
    await sendMessage('/send', {
        message: 'Hello, Message Queue! This is a test message.'
    });
    await sleep(1000);

    // Test 2: Send a high priority message
    console.log('\n📝 Test 2: Sending a priority message');
    await sendMessage('/send', {
        message: 'High priority task - Process this first!',
        priority: 10
    });
    await sleep(1000);

    // Test 3: Send a persistent message
    console.log('\n📝 Test 3: Sending a persistent message');
    await sendMessage('/send-persistent', {
        message: 'This is a persistent message that survives RabbitMQ restarts'
    });
    await sleep(1000);

    // Test 4: Send a batch of messages
    console.log('\n📝 Test 4: Sending a batch of 5 messages');
    await sendMessage('/send-batch', {
        count: 5
    });
    await sleep(1000);

    // Test 5: Send custom batch messages
    console.log('\n📝 Test 5: Sending custom batch messages');
    await sendMessage('/send-batch', {
        messages: [
            'Process user registration',
            'Send welcome email',
            'Update analytics',
            'Generate report',
            'Clean up temporary files'
        ]
    });
    await sleep(1000);

    // Test 6: Send messages with different scenarios
    console.log('\n📝 Test 6: Sending scenario-based messages');
    await sendMessage('/send', {
        message: 'Scenario 1: Normal processing task'
    });
    await sendMessage('/send', {
        message: 'Scenario 2: Task that might fail'
    });
    await sendMessage('/send', {
        message: 'Scenario 3: Long-running task'
    });

    console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('✅ All test messages sent successfully!');
    console.log('📊 Check your consumer logs to see the processing\n');
}

// Run tests
console.log('⏳ Waiting for producer to be ready...');
setTimeout(() => {
    runTests().catch(console.error);
}, 2000);

