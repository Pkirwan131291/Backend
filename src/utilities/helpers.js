const dayjs = require("dayjs");

function addMissingDatesAndDefaults(obj) {
  let startDate = null;
  let endDate = null;

  for (const dateStr in obj) {
    if (!startDate || dateStr < startDate) {
      startDate = dateStr;
    }
    if (!endDate || dateStr > endDate) {
      endDate = dateStr;
    }
  }

  const currentDate = new Date(startDate);
  const endDateObj = new Date(endDate);

  while (currentDate <= endDateObj) {
    const formattedDate = currentDate.toISOString().split("T")[0];
    if (!obj[formattedDate]) {
      obj[formattedDate] = 0;
    }
    currentDate.setDate(currentDate.getDate() + 1);
  }

  return obj;
}

function calculateDeviceSum(data, multiplier) {
  const deviceSums = {};

  // Iterate over each device
  for (const device in data) {
    let sum = 0;

    // Iterate over the dates for the current device
    for (const date in data[device]) {
      sum += (data[device][date] / 1000) * multiplier;
    }

    deviceSums[device] = sum;
  }
  let roundedObject = {};
  for (const key in deviceSums) {
    if (deviceSums.hasOwnProperty(key)) {
      const originalValue = deviceSums[key];
      const roundedValue = parseFloat(originalValue.toFixed(2)); // Round to 2 decimal places
      roundedObject[key] = roundedValue;
    }
  }
  return roundedObject;
}

function calculateDeviceSumCost(data, devices, multiplier) {
  const deviceSums = {};

  // Iterate over each device
  for (const device in data) {
    let sum = 0;

    // Iterate over the dates for the current device
    for (const date in data[device]) {
      sum += (data[device][date] / 1000) * multiplier;
    }

    deviceSums[device] = sum;
  }
  let roundedObject = {};
  for (const key in deviceSums) {
    if (deviceSums.hasOwnProperty(key)) {
      const originalValue = deviceSums[key] * devices[key]?.oilCostPerLitre;
      const roundedValue = parseFloat(originalValue.toFixed(2)); // Round to 2 decimal places
      roundedObject[key] = roundedValue;
    }
  }
  return roundedObject;
}

function calculateDeviceUsesSum(data) {
  const deviceSums = {};

  // Iterate over each device
  for (const device in data) {
    let sum = 0;
    // Iterate over the dates for the current device
    for (const date in data[device]) {
      sum += data[device][date];
    }

    deviceSums[device] = sum;
  }

  return deviceSums;
}

function summarizeObject(data, multiplier) {
  const summarizedData = {};

  for (const key in data) {
    const values = data[key];
    for (const date in values) {
      if (summarizedData[date]) {
        (summarizedData[date] += (values[date] / 1000) * multiplier), 2;
      } else {
        (summarizedData[date] = (values[date] / 1000) * multiplier), 2;
      }
    }
  }

  const roundedObject = {};

  for (const key in summarizedData) {
    if (summarizedData.hasOwnProperty(key)) {
      const originalValue = summarizedData[key];
      const roundedValue = parseFloat(originalValue.toFixed(2)); // Round to 2 decimal places
      roundedObject[key] = roundedValue;
    }
  }

  // Sort the keys (dates) in ascending order
  const sortedKeys = Object.keys(roundedObject).sort();

  // Create a new object with sorted keys
  const sortedObject = {};
  for (const key of sortedKeys) {
    sortedObject[key] = roundedObject[key];
  }
  return sortedObject;
}

function summarizeObjectCost(data, devices, multiplier) {
  const summarizedData = {};

  for (const key in data) {
    const values = data[key];
    for (const date in values) {
      if (summarizedData[date]) {
        (summarizedData[date] +=
          (values[date] / 1000) * multiplier * devices[key].oilCostPerLitre),
          2;
      } else {
        (summarizedData[date] =
          (values[date] / 1000) * multiplier * devices[key].oilCostPerLitre),
          2;
      }
    }
  }

  const roundedObject = {};

  for (const key in summarizedData) {
    if (summarizedData.hasOwnProperty(key)) {
      const originalValue = summarizedData[key];
      const roundedValue = parseFloat(originalValue.toFixed(2)); // Round to 2 decimal places
      roundedObject[key] = roundedValue;
    }
  }

  // Sort the keys (dates) in ascending order
  const sortedKeys = Object.keys(roundedObject).sort();

  // Create a new object with sorted keys
  const sortedObject = {};
  for (const key of sortedKeys) {
    sortedObject[key] = roundedObject[key];
  }
  return sortedObject;
}

function summarizeObjectForAnalytics(data, devices, multiplier) {
  let result = [];

  const sumByDate = {};
  const sumByDateCost = {};
  for (const deviceId in data) {
    const deviceData = data[deviceId];
    for (const date in deviceData) {
      if (!sumByDate[date]) {
        sumByDate[date] = deviceData[date];
        sumByDateCost[date] =
          deviceData[date] * devices?.[deviceId]?.oilCostPerLitre;
      } else {
        sumByDate[date] += deviceData[date];
        sumByDateCost[date] +=
          deviceData[date] * devices?.[deviceId]?.oilCostPerLitre;
      }
    }
  }

  for (let key in sumByDate) {
    let litresSaved = (sumByDate[key] * multiplier) / 1000;
    let newObj = {
      Date: key,
      litresSaved: parseFloat(litresSaved).toFixed(2),
      savingsCarbon: parseFloat(litresSaved * 3.81).toFixed(2),
      savings: parseFloat((sumByDateCost[key] * multiplier) / 1000).toFixed(2),
    };
    result.push(newObj);
  }

  return result.sort((a, b) => (a.Date > b.Date ? 1 : -1));
}

function calculateTotalSum(inputObject) {
  let totalSum = 0;

  for (const device in inputObject) {
    for (const date in inputObject[device]) {
      totalSum += inputObject[device][date];
    }
  }

  return totalSum;
}

function calculateTotalSumCost(inputObject, devices, multiplier) {
  let totalTime = 0;
  let totalSavings = 0;

  for (const device in inputObject) {
    for (const date in inputObject[device]) {
      totalTime += inputObject[device][date];
      totalSavings +=
        (inputObject[device][date] *
          devices[device].oilCostPerLitre *
          multiplier) /
        1000;
    }
  }

  return {
    totalSavings: parseFloat(totalSavings.toFixed(2)),
    totalTime,
  };
}

async function fetchUsageTime(deviceIds, toDT, fromDT, freq, tz) {
  const headers = {
    Accept: "application/json",
    "X-Auth": process.env.USAGE_API_KEY,
  };

  const url = `${process.env.USAGE_API_URL}/usage_time`;

  queryParams = new URLSearchParams({
    device_ids: deviceIds,
    to_dt: toDT,
    from_dt: fromDT,
    freq,
    tz,
  });

  fullUrl = `${url}?${queryParams.toString()}`;

  let response = await fetch(fullUrl, { method: "GET", headers });

  if (!response.ok) {
    return {};
  } else {
    const data = await response.json(); // Assuming the response is JSON dat
    return data;
  }
}

async function fetchNumUses(deviceIds, toDT, fromDT, freq, tz, minHold) {
  const headers = {
    Accept: "application/json",
    "X-Auth": "efbdf847-bab2-43d1-b9d0-228ca6f8643f",
  };

  const url = `${process.env.USAGE_API_URL}/trigger_pulls`;

  queryParams = new URLSearchParams({
    device_ids: deviceIds,
    from_dt: fromDT,
    to_dt: toDT,
    freq,
    min_hold: minHold,
    tz,
  });

  fullUrl = `${url}?${queryParams.toString()}`;

  let response = await fetch(fullUrl, { method: "GET", headers });

  if (!response.ok) {
    return 0;
  } else {
    const data = await response.json(); // Assuming the response is JSON dat
    return data;
  }
}

function mergeArraysDeviceAnalytics(
  devices,
  last7DaysResponse,
  totalDeviceSum,
  usesLast7Days,
  multiplier
) {
  const groupedData = devices.reduce((result, item) => {
    const locationId = item.location_id || item.id;

    if (!result[locationId]) {
      result[locationId] = {
        location_id: locationId,
        location_name: item.location_name || item.name,
        address1: item.address1,
        lat: item.lat,
        long: item.long,
        city: item.city,
        country: item.country,
        organization_id: item.organization_id,
        organization_name: item.organization_name || "",
        savings: 0,
        usesLast7Days: usesLast7Days[item?.id] || 0,
        dataEachLocationByDaysInLiters: {},
      };
    }

    // Summing up the savings
    result[locationId].savings += totalDeviceSum[item?.id] || 0;
    result[locationId].currency = item?.local_currency || item?.currency;

    // Summing up the usesLast7Days
    result[locationId].usesLast7Days += usesLast7Days[item?.id] || 0;

    // Summing up the last7DaysResponse
    const dataEachLocationByDaysInLiters = last7DaysResponse[item.id] || {};
    for (const date in dataEachLocationByDaysInLiters) {
      const dayOfWeek = dayjs(date).format("dddd");
      if (result[locationId].dataEachLocationByDaysInLiters[date]) {
        result[locationId].dataEachLocationByDaysInLiters[dayOfWeek] +=
          (dataEachLocationByDaysInLiters[date] / 1000) *
          multiplier *
          item?.oil_Cost_liter;
      } else {
        result[locationId].dataEachLocationByDaysInLiters[dayOfWeek] =
          (dataEachLocationByDaysInLiters[date] / 1000) *
          multiplier *
          item?.oil_Cost_liter;
      }
    }

    return result;
  }, {});

  const finalResult = Object.values(groupedData);

  return finalResult;
}

function mergeArraysDevicesForOneLocation(
  devices,
  last7DaysResponse,
  multiplier
) {
  const groupedData = devices.reduce((result, item) => {
    const deviceId = item.id;

    result[deviceId] = {
      ...item,
      dataEachLocationByDaysInLiters: {},
      savings: 0,
    };

    // Summing up the savings
    result[deviceId].savings += item.savings || 0;

    // Summing up the usesLast7Days
    if (typeof item.usesLast7Days === "number") {
      result[deviceId].usesLast7Days += item.usesLast7Days;
    }

    // Summing up the last7DaysResponse
    const dataEachLocationByDaysInLiters = last7DaysResponse[item.id] || {};
    for (const date in dataEachLocationByDaysInLiters) {
      const dayOfWeek = dayjs(date).format("dddd");
      if (result[deviceId].dataEachLocationByDaysInLiters[date]) {
        result[deviceId].dataEachLocationByDaysInLiters[dayOfWeek] +=
          (dataEachLocationByDaysInLiters[date] / 1000) * multiplier;
      } else {
        result[deviceId].dataEachLocationByDaysInLiters[dayOfWeek] =
          (dataEachLocationByDaysInLiters[date] / 1000) * multiplier;
      }
    }

    return result;
  }, {});

  const finalResult = Object.values(groupedData);

  return finalResult;
}

module.exports = {
  mergeArraysDeviceAnalytics,
  mergeArraysDevicesForOneLocation,
  addMissingDatesAndDefaults,
  summarizeObject,
  summarizeObjectForAnalytics,
  calculateTotalSum,
  calculateTotalSumCost,
  fetchUsageTime,
  calculateDeviceSum,
  calculateDeviceSumCost,
  calculateDeviceUsesSum,
  fetchNumUses,
  summarizeObjectCost,
};
