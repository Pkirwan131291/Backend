"use strict";
const cron = require("cron");
const dayjs = require("dayjs");
const utc = require("dayjs/plugin/utc");
const InvitesSchema = require("../models/invites");
const InvitesUsersLocationsSchema = require("../models/InviteUsersLocations");
const { Op } = require("sequelize");

dayjs.extend(utc);

const InvitesRemover = async () => {
  const previousMonth = dayjs().utc().subtract(11, "months");

  const recordsToDelete = await InvitesSchema.findAll({
    where: {
      createdAt: {
        [Op.lte]: previousMonth.format(),
      },
    },
  });
  const deletedIds = recordsToDelete.map((record) => record.id);
  await InvitesUsersLocationsSchema.destroy({
    where: {
      invite_id: {
        [Op.in]: deletedIds,
      },
    },
  });
  await InvitesSchema.destroy({
    where: {
      id: {
        [Op.in]: deletedIds,
      },
    },
  });
};

//every 10 seconds
// exports.RemoveOldInvites = new cron.CronJob("*/10 * * * * *", InvitesRemover);

//every 60 seconds
//exports.RemoveOldInvites = new cron.CronJob("* * * * *", InvitesRemover);

//every day at 1 a.m.
// exports.RemoveOldInvites = new cron.CronJob("0 1 * * *", InvitesRemover);

// every Sunday at 1am
exports.RemoveOldInvites = new cron.CronJob("0 1 * * 0", InvitesRemover);
