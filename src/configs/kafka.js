// configs/kafka.js
const { Kafka } = require('kafkajs');

const kafka = new Kafka({
  clientId: process.env.KAFKA_CLIENT_ID || 'media-platform',
  brokers: (process.env.KAFKA_BROKERS || 'localhost:9092').split(','),
});

const producer = kafka.producer();
const admin = kafka.admin();

async function connectProducer() {
  await producer.connect();
}

async function createTopics() {
  await admin.connect();
  await admin.createTopics({
    topics: [
      { topic: 'video-upload-jobs', numPartitions: 5, replicationFactor: 1 },
      { topic: 'video.processed', numPartitions: 5, replicationFactor: 1 },
      { topic: 'video.failed', numPartitions: 5, replicationFactor: 1 },
    ],
  });
  await admin.disconnect();
}

module.exports = {
  kafka,
  producer,
  connectProducer,
  createTopics,
};
