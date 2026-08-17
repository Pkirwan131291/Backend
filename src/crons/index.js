const {RemoveOldInvites} = require("./delete-old-invites");

const cronRunner = () => {
    RemoveOldInvites.start();
};

exports.cronRunner = cronRunner;