const { Telegraf, Markup } = require("telegraf");
const { eventAdapter } = require("./eventAdapter");
const { autoShare } = require("../service/autoShare");
const { botState } = require("../state/botState");
const { statusCommand } = require("../commands/status");
const { delayCommand } = require("../commands/delay");
const { stopCommand } = require("../commands/stop");
const { groupsCommand, getJoinedGroups, addTargetGroup, removeTargetGroup } = require("../commands/group");
const { profitCommand } = require("../commands/profit");
// const { wtbCommand } = require("../commands/wtb");
// const {
//     setWtbNotifier
// } = require("../service/wtbService");

const bot = new Telegraf(process.env.BOT_TOKEN);

// setWtbNotifier(async message => {
//     await bot.telegram.sendMessage(
//         process.env.OWNER_ID,
//         message
//     );
// });

let waitingInput = null;

// Keamanan: hanya owner
bot.use((ctx, next) => {
    if (
        String(ctx.from?.id) !== process.env.OWNER_ID ||
        ctx.chat?.type !== "private"
    ) {
        return;
    }

    return next();
});

// Keyboard utama
const mainKeyboard = Markup.keyboard([
    ["▶️ Start Share", "🛑 Stop"],
    ["📊 Status", "⏱️ Delay"],
    ["👥 Groups", "💰 Profit"],
    // ["🛒 WTB"],
    ["❌ Cancel"]
]).resize();

const profitKeyboard = Markup.keyboard([
    ["➕ New Batch", "💵 Add Sale"],
    ["📋 List Batch", "📊 Detail Profit"],
    ["🔒 Close Batch", "🗑 Delete Batch"],
    ["🔙 Back", "❌ Cancel"]
]).resize();

const groupKeyboard = Markup.keyboard([
    ["📋 List Groups"],
    ["➕ Add Group", "➖ Remove Group"],
    ["🔙 Back", "❌ Cancel"]
]).resize();

// const wtbKeyboard = Markup.keyboard([
//     ["➕ New WTB", "📋 List WTB"],
//     ["🔎 Detail WTB", "🛑 Stop WTB"],
//     ["🔙 Back", "❌ Cancel"]
// ]).resize();

// Menampilkan menu
bot.start((ctx) => {
    waitingInput = null;

    return ctx.reply(
        "Selamat datang, hariini mau ngapain boss?",
        mainKeyboard
    );
});

// Start sebar
bot.hears("▶️ Start Share", async (ctx) => {
    const userId = String(ctx.from.id);

    if (botState.runningUsers[userId]) {
        return ctx.reply("⚠️ Auto share sedang berjalan.");
    }

    waitingInput = "share";

    await ctx.reply("Kirim link jualanan di telegram kamu ya:");
});

// Status
bot.hears("📊 Status", async (ctx) => {
    waitingInput = null;

    await statusCommand(
        eventAdapter(ctx),
        String(ctx.from.id)
    );
});

// Stop
bot.hears("🛑 Stop", async (ctx) => {
    waitingInput = null;

    await stopCommand(
        eventAdapter(ctx),
        String(ctx.from.id)
    );
});

// Delay
bot.hears("⏱️ Delay", async (ctx) => {
    waitingInput = "delay";

    await ctx.reply("Masukkan delay dalam menit:");
});

// Groups

// Groups
function openGroupMenu(ctx) {
    waitingInput = null;

    return ctx.reply(
        "👥 Group Management\nSilakan pilih menu:",
        groupKeyboard
    );
}

bot.command("group", openGroupMenu);
bot.hears("👥 Groups", openGroupMenu);

// List Groups
bot.hears("📋 List Groups", async (ctx) => {
    waitingInput = null;

    await groupsCommand(eventAdapter(ctx));
});

// Add Group
bot.hears("➕ Add Group", async (ctx) => {
    waitingInput = null;

    try {
        const joinedGroups = await getJoinedGroups();

        const availableGroups = joinedGroups.filter(group =>
            !botState.targetGroups.some(target =>
                target.id === group.id
            )
        );

        if (availableGroups.length === 0) {
            return ctx.reply(
                "Tidak ada grup baru untuk ditambahkan."
            );
        }

        const buttons = availableGroups.map(group => [
            Markup.button.callback(
                `➕ ${group.title}`,
                `group_add:${group.id}`
            )
        ]);

        await ctx.reply(
            "Pilih grup yang ingin dijadikan target auto-share:",
            Markup.inlineKeyboard(buttons)
        );

    } catch (err) {
        console.error("Gagal mengambil grup:", err);

        await ctx.reply(
            "❌ Gagal mengambil daftar grup akun userbot."
        );
    }
});

// Remove Group
bot.hears("➖ Remove Group", async (ctx) => {
    waitingInput = null;

    const targetGroups = botState.targetGroups;

    if (targetGroups.length === 0) {
        return ctx.reply("Belum ada grup target untuk dihapus.");
    }

    const buttons = targetGroups.map(group => [
        Markup.button.callback(
            `➖ ${group.title}`,
            `group_remove:${group.id}`
        )
    ]);

    await ctx.reply(
        "Pilih grup yang ingin dihapus dari target auto-share:",
        Markup.inlineKeyboard(buttons)
    );
});

// Callback Add Group
bot.action(/^group_add:(.+)$/, async (ctx) => {
    const groupId = ctx.match[1];

    try {
        const result = await addTargetGroup(groupId);

        await ctx.answerCbQuery(
            result.success ? "Berhasil ditambahkan!" : result.message
        );

        await ctx.editMessageText(
            result.success
                ? `✅ ${result.message}`
                : `⚠️ ${result.message}`
        );

    } catch (err) {
        console.error("Gagal menambahkan grup:", err);

        await ctx.answerCbQuery("Terjadi kesalahan.");
    }
});

// Callback Remove Group
bot.action(/^group_remove:(.+)$/, async (ctx) => {
    const groupId = ctx.match[1];

    const result = removeTargetGroup(groupId);

    await ctx.answerCbQuery(
        result.success ? "Berhasil dihapus!" : result.message
    );

    await ctx.editMessageText(
        result.success
            ? `✅ ${result.message}`
            : `⚠️ ${result.message}`
    );
});


function openProfitMenu(ctx) {
    waitingInput = null;

    return ctx.reply(
        "💰 Profit Management\nSilakan pilih menu:",
        profitKeyboard
    );
}

bot.command("profit", openProfitMenu);

bot.hears("💰 Profit", openProfitMenu);

// New Batch
bot.hears("➕ New Batch", async (ctx) => {
    waitingInput = "profitNew";

    await ctx.reply(
        "Masukkan nama barang dan modal :\n" +
        "Contoh: FR Frost Dragon 1200k"
    );
});

// Add Sale
bot.hears("💵 Add Sale", async (ctx) => {
    waitingInput = "profitAdd";

    await ctx.reply(
        "Masukkan nomor batch, nama barang, dan harga : \n" +
        "Contoh: 1 FR Crow 650k"
    );
});

// delete sale
bot.hears("🗑 Delete Batch", async (ctx) => {
    waitingInput = "profitDelete";

    await ctx.reply(
        "Masukkan nomor batch yang ingin dihapus:"
    );
});

// List Batch
bot.hears("📋 List Batch", async (ctx) => {
    waitingInput = null;

    await profitCommand(
        eventAdapter(ctx),
        "/profit list"
    );
});

// Detail Profit
bot.hears("📊 Detail Profit", async (ctx) => {
    waitingInput = "profitDetail";

    await ctx.reply("Masukkan nomor batch : \n");
});

// Close Batch
bot.hears("🔒 Close Batch", async (ctx) => {
    waitingInput = "profitClose";

    await ctx.reply(
        "Masukkan nomor batch yang sudah selesai : \n" );
});

// Kembali ke menu utama
bot.hears("🔙 Back", async (ctx) => {
    waitingInput = null;

    await ctx.reply("Menu utama", mainKeyboard);
});

// Cancel
bot.hears("❌ Cancel", async (ctx) => {
    waitingInput = null;

    await ctx.reply("Perintah dibatalkan.");
});

// bot.command("wtb", async ctx => {
//     await wtbCommand(
//         eventAdapter(ctx),
//         ctx.message.text,
//         String(ctx.from.id)
//     );
// });

// // Membuka menu WTB
// function openWtbMenu(ctx) {
//     waitingInput = null;

//     return ctx.reply(
//         "🛒 WTB Price Monitor\n\n" +
//         "Pilih fitur yang ingin digunakan:",
//         wtbKeyboard
//     );
// }

// bot.command("wtb", async (ctx) => {
//     const message = ctx.message.text.trim();

//     // /wtb saja membuka menu
//     if (message === "/wtb" || message === "/wtb@" + ctx.botInfo.username) {
//         return openWtbMenu(ctx);
//     }

//     // Command WTB langsung tetap bisa digunakan
//     return wtbCommand(
//         eventAdapter(ctx),
//         message,
//         String(ctx.from.id)
//     );
// });

// bot.hears("🛒 WTB", openWtbMenu);

// // New WTB
// bot.hears("➕ New WTB", async (ctx) => {
//     waitingInput = "wtbNew";

//     await ctx.reply(
//         "➕ Buat pencarian WTB\n\n" +
//         "Masukkan nama pet dan harga maksimal.\n\n" +
//         "Contoh:\n" +
//         "fr frost dragon 1200k"
//     );
// });

// // List WTB
// bot.hears("📋 List WTB", async (ctx) => {
//     waitingInput = null;

//     await wtbCommand(
//         eventAdapter(ctx),
//         "/wtb list",
//         String(ctx.from.id)
//     );
// });

// // Detail WTB
// bot.hears("🔎 Detail WTB", async (ctx) => {
//     waitingInput = "wtbDetail";

//     await ctx.reply(
//         "Masukkan ID pencarian WTB.\n\n" +
//         "Contoh: 1"
//     );
// });

// // Stop WTB
// bot.hears("🛑 Stop WTB", async (ctx) => {
//     waitingInput = "wtbStop";

//     await ctx.reply(
//         "Masukkan ID WTB yang ingin dihentikan.\n\n" +
//         "Contoh: 1\n\n" +
//         "Ketik ALL untuk menghentikan semua pencarian."
//     );
// });

// Menangkap input setelah tombol ditekan
bot.on("text", async (ctx) => {
    if (!waitingInput) return;

    const input = ctx.message.text.trim();
    const userId = String(ctx.from.id);
    const event = eventAdapter(ctx);

    const action = waitingInput;
    waitingInput = null;

    // profit
    if (action === "profitNew") {
    return profitCommand(
        event,
        `/profit new ${input}`
    );
    }

    if (action === "profitAdd") {
        return profitCommand(
            event,
            `/profit add ${input}`
        );
    }

    if (action === "profitDelete") {
    return profitCommand(
        event,
        `/profit delete ${input}`
    );
}
    
    if (action === "profitDetail") {
        return profitCommand(
            event,
            `/profit ${input}`
        );
    }
    
    if (action === "profitClose") {
        return profitCommand(
            event,
            `/profit close ${input}`
        );
    }

    // if (action === "wtb") {
    //     await wtbCommand(event, input, userId);
    // }

    // // WTB
    // if (action === "wtbNew") {
    //     return wtbCommand(event, `/wtb ${input}`, userId);
    // }

    // if (action === "wtbDetail") {
    //     if (!/^\d+$/.test(input)) {
    //         waitingInput = "wtbDetail";
    //         return ctx.reply("❌ ID tidak valid. Contoh: 1");
    //     }

    //     return wtbCommand(event, `/wtb ${input}`, userId);
    // }

    // if (action === "wtbStop") {
    //     if (input.toLowerCase() === "all") {
    //         return wtbCommand(event, "/wtb stop", userId);
    //     }

    //     if (!/^\d+$/.test(input)) {
    //         waitingInput = "wtbStop";
    //         return ctx.reply(
    //             "❌ ID tidak valid.\nMasukkan ID seperti 1 atau ALL."
    //         );
    //     }

    //     return wtbCommand(event, `/wtb stop ${input}`, userId);
    // }

    // auto share
    if (action === "share") {
        if (!/^https:\/\/t\.me\/[\w]+\/\d+\/?$/.test(input)) {
            waitingInput = "share";
            return ctx.reply("❌ Link Telegram tidak valid!");
        }

        await ctx.reply("Link diterima, bot siap share! (jika belum ngeshare coba cek group terlebih dahulu)");

        autoShare(event, input, userId).catch(console.error);

    // delay
    } else if (action === "delay") {
        await delayCommand(
            event,
            `/delay ${input}`,
            userId
        );
    }
});

module.exports = { bot };