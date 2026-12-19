
const { client } = require("../config/telegram");
const { botState } = require("../state/botState");

// Membuat ID unik berdasarkan jenis dan ID grup
function getGroupId(entity) {
    return `${entity.className}:${entity.id.toString()}`;
}

// Mengambil grup yang sedang diikuti akun userbot
async function getJoinedGroups() {
    const dialogs = await client.getDialogs({ limit: 500 });

    return dialogs
        .filter(dialog => {
            const entity = dialog.entity;

            if (!entity) return false;

            // Grup biasa
            if (entity.className === "Chat") {
                return true;
            }

            // Supergroup Telegram
            if (entity.className === "Channel") {
                return entity.megagroup || entity.gigagroup;
            }

            return false;
        })
        .map(dialog => ({
            id: getGroupId(dialog.entity),
            title: dialog.title || "Grup tanpa nama",
            entity: dialog.entity
        }));
}

// Menampilkan daftar target
async function groupsCommand(event) {
    const groups = botState.targetGroups;

    const groupList = groups.length > 0
        ? groups.map((group, index) =>
            `${index + 1}. ${group.title}`
        ).join("\n")
        : "Belum ada grup target.";

    await event.message.reply({
        message: `📋 Daftar Grup Target:\n\n${groupList}`
    });
}

// Menambahkan grup target
async function addTargetGroup(groupId) {
    const joinedGroups = await getJoinedGroups();

    const selectedGroup = joinedGroups.find(
        group => group.id === groupId
    );

    if (!selectedGroup) {
        return {
            success: false,
            message: "Grup tidak ditemukan. Pastikan akun userbot masih bergabung."
        };
    }

    const alreadyExists = botState.targetGroups.some(
        group => group.id === groupId
    );

    if (alreadyExists) {
        return {
            success: false,
            message: "Grup tersebut sudah menjadi target."
        };
    }

    botState.targetGroups.push(selectedGroup);

    return {
        success: true,
        message: `Grup "${selectedGroup.title}" berhasil ditambahkan.`
    };
}

// Menghapus grup target
function removeTargetGroup(groupId) {
    const index = botState.targetGroups.findIndex(
        group => group.id === groupId
    );

    if (index === -1) {
        return {
            success: false,
            message: "Grup tidak ditemukan dalam daftar target."
        };
    }

    const removedGroup = botState.targetGroups.splice(index, 1)[0];

    return {
        success: true,
        message: `Grup "${removedGroup.title}" berhasil dihapus dari target.`
    };
}

module.exports = {
    groupsCommand,
    getJoinedGroups,
    addTargetGroup,
    removeTargetGroup
};
