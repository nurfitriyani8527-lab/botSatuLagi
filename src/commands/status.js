
const { botState } = require("../state/botState");

function getStatus(userId) {
    const status = botState.userStatus[userId];

    // Menggunakan targetGroups, bukan groups
    const targetGroups = Array.isArray(botState.targetGroups)
        ? botState.targetGroups
        : [];

    const targetList = targetGroups.length
        ? targetGroups.map(group => `• ${group.title}`).join("\n")
        : "Belum ada target grup";

    return `${botState.runningUsers[userId] ? "Bot on" : "Bot off"}
⏱ Delay: ${botState.delayLoop / 60000} menit
🔗 Source: ${status?.source || "-"}
👥 Target:
${targetList}
👤 Running: ${Object.keys(botState.runningUsers).length} user`;
}

async function statusCommand(event, userId) {
    await event.message.reply({
        message: getStatus(userId)
    });
}

module.exports = { statusCommand, getStatus };
