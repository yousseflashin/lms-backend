// service/kafkaHelper.js
const { kafka, producer } = require('../configs/kafka');

async function sendMessage(topic, payload) {
  await producer.send({
    topic,
    messages: [{ value: JSON.stringify(payload) }],
  });
  console.log(`Sent message to topic ${topic}`, payload);
}

async function consumeMessages(topic, groupId, handler) {
  const consumer = kafka.consumer({ groupId });
  await consumer.connect();
  await consumer.subscribe({ topic, fromBeginning: true });

  await consumer.run({
    eachMessage: async ({ message }) => {
      const payload = JSON.parse(message.value.toString());
      try {
        await handler(payload);
      } catch (err) {
        console.error('Error handling message:', err);
      }
    },
  });
}

module.exports = {
  sendMessage,
  consumeMessages,
};
