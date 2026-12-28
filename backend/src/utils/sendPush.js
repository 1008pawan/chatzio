const EXPO_PUSH_URL = "https://exp.host/--/api/v2/push/send";

const sendPush = async (receiver, sender) => {
  if (!receiver?.pushToken) return;

  try {
    const response = await fetch(EXPO_PUSH_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        to: receiver.pushToken,
        title: sender?.fullName || sender?.name || "Chatzio",
        body: "New message",
        channelId: "messages",
        priority: "high",
        sound: "default",
      }),
      signal: AbortSignal.timeout(5000),
    });
    const result = await response.json();
    const tickets = Array.isArray(result.data) ? result.data : [result.data];
    const failedTicket = tickets.find((ticket) => ticket?.status === "error");

    if (!response.ok || failedTicket) {
      throw new Error(
        failedTicket?.message ||
          result.errors?.[0]?.message ||
          `Expo push request failed with status ${response.status}`,
      );
    }
  } catch (error) {
    console.error("Push notification failed:", error.message);
  }
};

module.exports = sendPush;
