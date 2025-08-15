const { Kafka } = require('kafkajs');

const kafka = new Kafka({
  clientId: process.env.KAFKA_CLIENT_ID || 'media-platform',
  brokers: (process.env.KAFKA_BROKERS || 'localhost:9092').split(','),
});

const producer = kafka.producer();

async function connectProducer() {
  await producer.connect();
}

module.exports = {
  kafka,
  producer,
  connectProducer,
};
