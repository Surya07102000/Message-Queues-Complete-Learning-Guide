const amqp = require('amqplib');

const RABBITMQ_URL = process.env.RABBITMQ_URL || 'amqp://admin:admin123@localhost:5672';

let connection = null;
let channel = null;

/**
 * Connect to RabbitMQ and create a channel
 */
async function connect() {
    try {
        if (connection) {
            return { connection, channel };
        }

        console.log('Connecting to RabbitMQ...');
        connection = await amqp.connect(RABBITMQ_URL);
        channel = await connection.createChannel();
        
        console.log('✅ Successfully connected to RabbitMQ');

        // Handle connection errors
        connection.on('error', (err) => {
            console.error('❌ RabbitMQ connection error:', err);
            connection = null;
            channel = null;
        });

        connection.on('close', () => {
            console.log('⚠️  RabbitMQ connection closed');
            connection = null;
            channel = null;
        });

        return { connection, channel };
    } catch (error) {
        console.error('❌ Failed to connect to RabbitMQ:', error.message);
        throw error;
    }
}

/**
 * Close the RabbitMQ connection
 */
async function close() {
    try {
        if (channel) {
            await channel.close();
        }
        if (connection) {
            await connection.close();
        }
        connection = null;
        channel = null;
        console.log('RabbitMQ connection closed successfully');
    } catch (error) {
        console.error('Error closing RabbitMQ connection:', error.message);
    }
}

/**
 * Get current channel or create new one
 */
async function getChannel() {
    if (!channel) {
        await connect();
    }
    return channel;
}

module.exports = {
    connect,
    close,
    getChannel
};

