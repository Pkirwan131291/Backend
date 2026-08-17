const statsServices = require("../services/statsService");
const deviceServices = require("../services/deviceService");
const messageUtil = require("../utilities/message");

const {
  successResponse,
  notFoundResponse,
  serverErrorResponse,
} = require("../utilities/response");

// Check if user is authorized to add raw data
const allowedEmails = [
  "martin.clowry@halcyongroup.ie",
  "john.coleman@halcyongroup.ie",
  "conordisigns@gmail.com",
];

class Stats {
  CreateStats = async (req, res) => {
    try {
      const device_id = req.query.id;
      const start_sess = req.query.start_sess;
      const tot_relay = req.query.tot_relay;
      const relay_on = req.query.relay_on;
      const now = req.query.now;

      // Check if device_id, tot_relay, and relay_on are provided
      if (!device_id || !tot_relay || relay_on === undefined) {
        return notFoundResponse(res, messageUtil.RecordNotCreated);
      }

      const device = await deviceServices.getDevice({ id: device_id });

      if (!device) {
        await deviceServices.createDevice({
          id: device_id,
          name: "Unregistered",
        });
      }

      const start_sessDate = new Date(start_sess * 1000);
      const recorded_atDate = new Date(now * 1000);

      const createdStat = await statsServices.createStats({
        device_id: device_id,
        recorded_at: recorded_atDate,
        start_sess: start_sessDate,
        tot_relay: tot_relay,
        relay_on: relay_on,
      });

      if (!createdStat) {
        return notFoundResponse(res, messageUtil.RecordNotCreated);
      }

      res.status(201).json({ message: "stats recorded" });
    } catch (error) {
      console.error(error);
      res.status(500).json({ message: "record failure" });
    }
  };

  addRawData = async (req, res) => {
    try {
      if (!allowedEmails.includes(req.email)) {
        return notFoundResponse(res, "You are not authorized to add raw data");
      }

      const records = req.body;

      if (!Array.isArray(records)) {
        return notFoundResponse(
          res,
          "Request body must be an array of records"
        );
      }

      const result = await statsServices.addRawData(records);
      return successResponse(res, result);
    } catch (error) {
      console.error("Error in addRawData:", error);
      return serverErrorResponse(res, error.message);
    }
  };

  deleteRawData = async (req, res) => {
    try {
      const { device_ids, from_dt, to_dt } = req.query;

      if (!allowedEmails.includes(req.email)) {
        return notFoundResponse(res, "You are not authorized to add raw data");
      }

      if (!device_ids || !from_dt || !to_dt) {
        return notFoundResponse(
          res,
          "Missing required parameters: device_ids, from_dt, and to_dt are required"
        );
      }

      const deviceIdList = device_ids.split(",").map((id) => id.trim());
      const result = await statsServices.deleteRawData(
        deviceIdList,
        parseInt(from_dt),
        parseInt(to_dt)
      );

      return successResponse(res, result);
    } catch (error) {
      console.error("Error in deleteRawData:", error);
      return serverErrorResponse(res, error.message);
    }
  };
}

module.exports = new Stats();
