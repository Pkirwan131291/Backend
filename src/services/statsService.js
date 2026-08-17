const UsageRecord = require("../models/usageRecord");
const DeviceMonthlyUsage = require("../models/deviceMonthlyUsage");
const { Op, fn, col } = require("sequelize");
const moment = require("moment-timezone");
// create a Device from object

const FREQ_PERIOD_FMT = {
  DAILY: "YYYY-MM-DD",
  WEEKLY: "YYYY-WW",
  MONTHLY: "YYYY-MM",
};

const createStats = async (query) => {
  return await UsageRecord.create(query);
};

const usageTime = async (deviceIds, toDt, fromDt, freq, tz) => {
  const fromDatetime = new Date(fromDt * 1000);
  const toDatetime = new Date(toDt * 1000);

  // Calculate the difference in days
  const today = new Date();
  const diffInMs = today - fromDatetime;
  const diffInDays = diffInMs / (1000 * 60 * 60 * 24);

  if (diffInDays < 28 || freq !== "MONTHLY") {
    // Use the old logic for less than 8 days
    return await usageTimeOld(deviceIds, toDt, fromDt, freq, tz);
  } else {
    // Use DeviceMonthlyUsage for 8 days or more
    const periodFmt = FREQ_PERIOD_FMT[freq];
    // If fromDt is before the first day of the current month, adjust fromDt to the first day of the current month for usageTimeOld
    const now = moment().tz(tz);
    let adjustedFromDt = fromDt; // only adjusted for usageTimeOld
    let adjustedToDt = toDt; // only adjusted for DeviceMonthlyUsage

    // The following code determines the first day of the current month in the specified timezone,
    // then checks if the provided fromDt timestamp is before this date.
    // If so, it adjusts fromDt to be the first day of the current month (in seconds since epoch).
    // This ensures that data aggregation only considers records from the current month onward.
    const firstDayOfCurrentMonth = moment(now).startOf("month");
    const isFirstDayOfMonth = today.getDate() === 1 && today.getUTCHours() < 13;

    // If today is first day of month and toDt is today or later
    // then we will use usageTimeOld to get the data for the previous month
    // otherwise we will use the new monthly logic
    const isToDtSameOrAfterToday = moment
      .unix(toDt)
      .isSameOrAfter(moment(now), "day");

    if (isFirstDayOfMonth && isToDtSameOrAfterToday) {
      const firstDayPrevMonth = moment(now)
        .subtract(1, "month")
        .startOf("month");
      const lastMomentMonthBefore = firstDayPrevMonth.subtract(1, "second");

      adjustedFromDt = lastMomentMonthBefore.unix();
      adjustedToDt = firstDayPrevMonth.unix() - 1;
    } else if (moment.unix(fromDt).isBefore(firstDayOfCurrentMonth)) {
      // If fromDt is before the first day of the current month, adjust fromDt to the first day of the current month
      adjustedFromDt = firstDayOfCurrentMonth.unix();
    }

    // Validate timezone
    const isValidTimezone = moment.tz.names().includes(tz);
    if (!isValidTimezone) {
      throw new Error(`Unknown timezone: ${tz}`);
    }

    const [oldUsage, usageRecords] = await Promise.all([
      usageTimeOld(deviceIds, toDt, adjustedFromDt, freq, tz),
      DeviceMonthlyUsage.findAll({
        where: {
          device_id: { [Op.in]: deviceIds },
          usage_date: {
            [Op.gte]: moment
              .unix(new Date(fromDatetime).getTime() / 1000)
              .tz(tz)
              .format("YYYY-MM-DD"),
            [Op.lte]: moment.unix(adjustedToDt).tz(tz).format("YYYY-MM-DD"),
          },
        },
        raw: true,
      }),
    ]);

    // Merge oldUsage and usageRecords into a single dictionary grouped by deviceId and month

    // Helper to get month string from usage_date or timestamp
    function getMonthStr(dateStrOrTs, tz) {
      // Accepts either a string (YYYY-MM-DD) or a timestamp
      return moment(dateStrOrTs).tz(tz).format("YYYY-MM");
    }

    // Initialize return dictionary
    const retDict = {};

    // Merge oldUsage
    if (oldUsage && typeof oldUsage === "object") {
      for (const deviceId of Object.keys(oldUsage)) {
        if (!retDict[deviceId]) retDict[deviceId] = {};
        for (const monthStr of Object.keys(oldUsage[deviceId])) {
          const usageVal = oldUsage[deviceId][monthStr];
          if (!retDict[deviceId][monthStr]) {
            retDict[deviceId][monthStr] = 0;
          }
          retDict[deviceId][monthStr] += usageVal;
        }
      }
    }

    // Merge usageRecords
    if (Array.isArray(usageRecords)) {
      for (const record of usageRecords) {
        const deviceId = record.device_id;
        // usage_date is expected to be YYYY-MM-DD
        const monthStr = getMonthStr(record.usage_date, tz);
        // total_usage_seconds may be string or number
        const usageVal = Number(record.total_usage_seconds) || 0;
        if (!retDict[deviceId]) retDict[deviceId] = {};
        if (!retDict[deviceId][monthStr]) {
          retDict[deviceId][monthStr] = 0;
        }
        retDict[deviceId][monthStr] += usageVal;
      }
    }

    return retDict;
  }
};

const usageTimeOld = async (deviceIds, toDt, fromDt, freq, tz) => {
  const fromDatetime = new Date(fromDt * 1000);
  const toDatetime = new Date(toDt * 1000);

  const periodFmt = FREQ_PERIOD_FMT[freq];

  let sessions;
  try {
    sessions = await getSessionTotalsForTimeRange(
      fromDatetime,
      toDatetime,
      deviceIds
    );
  } catch (error) {
    throw new Error(`Error fetching sessions: ${error.message}`);
  }

  try {
    const isValidTimezone = moment.tz.names().includes(tz);
    if (!isValidTimezone) {
      throw new Error(`Unknown timezone: ${tz}`);
    }
    if (!isValidTimezone) throw new Error(`Unknown timezone: ${tz}`);
  } catch (error) {
    throw new Error(`Unknown timezone: ${tz}`);
  }

  const retDict = {};

  for (const deviceId in sessions) {
    if (!retDict[deviceId]) retDict[deviceId] = {};

    for (const sessionStartDt in sessions[deviceId]) {
      const sessionPeriodStr = getPeriodStrFromDate(
        periodFmt,
        tz,
        sessionStartDt
      );

      if (!retDict[deviceId][sessionPeriodStr]) {
        retDict[deviceId][sessionPeriodStr] =
          sessions[deviceId][sessionStartDt];
      } else {
        retDict[deviceId][sessionPeriodStr] +=
          sessions[deviceId][sessionStartDt];
      }
    }
  }

  return retDict;
};

// Main function to trigger pulls
triggerPulls = async (deviceIds, toDt, fromDt, freq, minHold, tz) => {
  const fromDatetime = new Date(fromDt * 1000);
  const toDatetime = new Date(toDt * 1000);

  // Fetch trigger pulls within the given range
  const triggerPulls = await getTriggerPullsForTimeRange(
    fromDatetime,
    toDatetime,
    minHold,
    deviceIds
  );

  if (Object.keys(triggerPulls).length === 0) {
    console.warn("No data to return after processing.");
    return {};
  }

  const periodFmt = FREQ_PERIOD_FMT[freq];

  // Validate the timezone
  if (!moment.tz.names().includes(tz)) {
    throw new Error(`Unknown timezone: ${tz}`);
  }

  const retDict = {};

  for (const deviceId in triggerPulls) {
    if (!retDict[deviceId]) retDict[deviceId] = {};

    for (const pullTime in triggerPulls[deviceId]) {
      const pullTimePeriodStr = getPeriodStrFromDate(periodFmt, tz, pullTime);

      if (!retDict[deviceId][pullTimePeriodStr]) {
        retDict[deviceId][pullTimePeriodStr] = 0;
      }

      retDict[deviceId][pullTimePeriodStr] += 1;
    }
  }
  return retDict;
};

// Function to fetch trigger pulls for a specific time range
const getTriggerPullsForTimeRange = async (
  fromRange,
  toRange,
  minHold = 0,
  deviceIds = null
) => {
  const queryOptions = {
    attributes: ["device_id", "start_sess", "recorded_at", "tot_relay"],
    where: {
      recorded_at: {
        [Op.gte]: fromRange,
        [Op.lt]: toRange,
      },
    },
    order: [
      ["device_id", "ASC"],
      ["start_sess", "ASC"],
      ["tot_relay", "ASC"],
    ],
  };

  if (deviceIds) {
    queryOptions.where.device_id = { [Op.in]: deviceIds };
  }

  const queryResults = await UsageRecord.findAll(queryOptions);
  const retDict = {};

  // Group by 'device_id'
  let currentDeviceId = null;
  let currentSessionList = [];

  for (const rec of queryResults) {
    if (rec.device_id !== currentDeviceId) {
      if (currentDeviceId) {
        processDeviceSessions(
          currentDeviceId,
          currentSessionList,
          minHold,
          retDict
        );
      }
      currentDeviceId = rec.device_id;
      currentSessionList = [];
    }
    currentSessionList.push(rec);
  }

  if (currentDeviceId) {
    processDeviceSessions(
      currentDeviceId,
      currentSessionList,
      minHold,
      retDict
    );
  }

  return retDict;
};

// Helper function to process sessions for a device
const processDeviceSessions = (deviceId, sessionList, minHold, retDict) => {
  let isPulled = null;
  let prevTotRelay = 0;
  let pulledAtTime = null;
  let pulledAtTotalRelay = null;

  for (let i = 0; i < sessionList.length; i++) {
    const rec = sessionList[i];

    if (isPulled === null) {
      pulledAtTotalRelay = rec.tot_relay;
      pulledAtTime = rec.recorded_at;
      isPulled = false;
    } else if (rec.tot_relay > prevTotRelay) {
      // is pulled
      if (!isPulled) {
        pulledAtTotalRelay = prevTotRelay;
        pulledAtTime = rec.recorded_at;
        isPulled = true;
      } else if (i === sessionList.length - 1) {
        // at end and still pulled
        recordPull(
          minHold,
          retDict,
          deviceId,
          pulledAtTime,
          pulledAtTotalRelay,
          rec
        );
        isPulled = false;
      }
    }
    prevTotRelay = rec.tot_relay;
  }
};

// Function to record a pull event
const recordPull = (
  minHold,
  retDict,
  deviceId,
  pulledAtTime,
  pulledAtTotalRelay,
  rec
) => {
  const pullTime = (rec.tot_relay - pulledAtTotalRelay) / 1000;
  if (pullTime >= minHold) {
    if (!retDict[deviceId]) {
      retDict[deviceId] = {};
    }
    retDict[deviceId][pulledAtTime] = pullTime;
  } else {
    // console.log(`Pull for ${pullTime} - ignoring (< min of ${minHold})`);
  }
};

const getSessionTotalsForTimeRange = async (
  fromRange,
  toRange,
  deviceIds = null
) => {
  const queryOptions = {
    attributes: [
      "device_id",
      "start_sess",
      [fn("MAX", col("tot_relay")), "tot_relay"],
    ],
    where: {
      recorded_at: {
        [Op.gte]: fromRange,
        [Op.lt]: toRange,
      },
    },
    group: ["device_id", "start_sess"],
  };

  if (deviceIds) {
    queryOptions.where.device_id = { [Op.in]: deviceIds };
  }

  const queryResults = await UsageRecord.findAll(queryOptions);
  const retDict = {};

  queryResults.forEach((rec) => {
    if (!retDict[rec.device_id]) retDict[rec.device_id] = {};
    retDict[rec.device_id][rec.start_sess] = rec.get("tot_relay");
  });

  return retDict;
};

const getPeriodStrFromDate = (periodFmt, tz, sessionStartDt) => {
  // Ensure sessionStartDt is converted to a valid ISO string before using moment
  const isoDate = new Date(sessionStartDt).toISOString();
  return moment(isoDate).tz(tz).format(periodFmt);
};

addRawData = async (records) => {
  try {
    if (!Array.isArray(records)) {
      throw new Error("Input must be an array of records");
    }

    // Validate each record
    for (const record of records) {
      if (
        !record.device_id ||
        !record.start_sess ||
        !record.recorded_at ||
        !record.tot_relay
      ) {
        throw new Error(
          "Each record must contain device_id, start_sess, recorded_at, and tot_relay"
        );
      }
    }

    // Process records to include relay_on field
    const processedRecords = records.map((record) => ({
      ...record,
      relay_on: record.tot_relay > 0 ? 1 : 0, // Set relay_on based on tot_relay
    }));

    // Create all records in a single transaction
    const result = await UsageRecord.bulkCreate(processedRecords, {
      updateOnDuplicate: ["tot_relay", "relay_on"],
      returning: true,
    });

    return {
      success: true,
      data: result,
    };
  } catch (error) {
    throw new Error(`Error adding raw data: ${error.message}`);
  }
};

deleteRawData = async (deviceIds, fromDt, toDt) => {
  try {
    const fromDatetime = new Date(fromDt * 1000);
    const toDatetime = new Date(toDt * 1000);

    const deletedCount = await UsageRecord.destroy({
      where: {
        device_id: {
          [Op.in]: deviceIds,
        },
        recorded_at: {
          [Op.gte]: fromDatetime,
          [Op.lt]: toDatetime,
        },
      },
    });

    return {
      success: true,
      deleted_count: deletedCount,
    };
  } catch (error) {
    throw new Error(`Error deleting raw data: ${error.message}`);
  }
};

module.exports = {
  createStats,
  usageTime,
  usageTimeOld,
  triggerPulls,
  getTriggerPullsForTimeRange,
  processDeviceSessions,
  recordPull,
};
