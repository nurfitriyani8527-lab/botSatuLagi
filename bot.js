require("dotenv").config()
const { koneksi } = require("./src/config/database");
const { NewMessage } = require("telegram/events");
const fs = require("fs");
const input = require("input");

// Config
const { startServer } = require("./src/config/server");
const { client, sessionData } = require("./src/config/telegram");

// Commands
const { stopCommand } = require("./src/commands/stop");
const { statusCommand } = require("./src/commands/status");
const { delayCommand } = require("./src/commands/delay");
const { groupsCommand, groupCommand } = require("./src/commands/group");

// Services
const { autoShare } = require("./src/service/autoShare");
const { bot } = require("./src/controllers/botController");

// error handling
process.on('uncaughtException', (err) => {
    console.error('Uncaught Exception:', err);
});

process.on('unhandledRejection', (reason, promise) => {
    console.error('Unhandled Rejection at:', promise, 'reason:', reason);
});

startServer();

async function main() {
    await koneksi();
    // await client.start({
    //     phoneNumber: async () => await input.text("Nomor: "),
    //     password: async () => await input.text("Password: "),
    //     phoneCode: async () => await input.text("OTP: "),
    //     onError: (err) => console.log(err),
    // });
    // console.log(client.session.save());
    console.log("Session exists:", fs.existsSync("session.txt"));
    console.log("Session length:", sessionData.length);
    console.log("ready")
    await client.connect(); // kalau mau login ulang ini di comment
    console.log("Client connected 🚀");
    // console.log("Me:", await client.getMe());
    bot.launch().catch(console.error);

    console.log("Login berhasil!");

    client.addEventHandler(async (event) => {
        const sender = event.message.senderId;
        const msg = event.message.message;

        if (!sender || !msg) return;

        const userId = sender.toString();
        const USER_IDS = (process.env.USER_IDS || "").split(",");

        if (!USER_IDS.includes(userId)) return;
        
        console.log("Sender ID:", userId);
        console.log("Masuk:", msg);

        if (msg === "/status") {
            statusCommand(event, userId)
            return;
        }

        if (msg.startsWith("/delay")) {
            delayCommand(event, msg, userId)
            return;
        }

        if (msg === "/stop") {
            await stopCommand(event, userId)
            return;
        }

        if (msg === "/groups") {
            await groupsCommand(event);
            return;
        }

        if (msg.startsWith("/group ")) {
            await groupCommand(event, msg);
            return;
        }

        await autoShare(event, msg, userId);

    }, new NewMessage({ incoming: true, outgoing: true }));

    console.log("Bot siap 🔥 kirim link ke akun ini sendiri");
}
main().catch(console.error);
