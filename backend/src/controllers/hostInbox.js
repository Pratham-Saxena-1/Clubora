// The student form stores a rating line between the event title and free text.
// Never include the original feedback ticket or its author in the host response.
function hostInbox(tickets) {
  const issues = [];
  const summaries = new Map();

  for (const ticket of tickets) {
    if (ticket.type !== 'Feedback') {
      issues.push(ticket);
      continue;
    }

    const match = ticket.description?.match(/^Event: [^\r\n]*\r?\nRating: ([1-5]) Stars?\r?\nFeedback:/i);
    if (!match) continue;

    const event = ticket.eventId;
    const key = event?._id?.toString() ?? null;
    if (!summaries.has(key)) {
      summaries.set(key, {
        type: 'Feedback',
        eventId: key ? { _id: key, title: event.title } : null,
        ratings: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
      });
    }
    summaries.get(key).ratings[match[1]]++;
  }

  return [...issues, ...summaries.values()];
}

module.exports = hostInbox;
