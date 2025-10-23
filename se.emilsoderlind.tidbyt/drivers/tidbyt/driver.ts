/* eslint-disable node/no-unsupported-features/es-syntax */
import Homey, { Driver } from "homey";
// eslint-disable-next-line
import { fetchDevice, initialTidbytCall } from "./api";

module.exports = class tidbytDriver extends Homey.Driver {
  /**
   * onInit is called when the driver is initialized.
   */
  async onInit() {
    this.log("tidbytDriver has been initialized");

    // Doing this initial call to Tidbyt's API just to make sure the API is working (DNS, etc)
    try {
      await initialTidbytCall();
    } catch (error) {
      this.getDevices().forEach((device) => {
        device.setUnavailable().catch(this.error);
      });
    }

    const updateSettingCard = this.homey.flow.getActionCard("update-setting");
    updateSettingCard.registerRunListener(
      async ({ settingId, valueToSet, device }) => {
        this.log(
          "🔋 ~ updateSettingCard.registerRunListener ~ args:",
          settingId,
          valueToSet
        );

        await device.updateSettings({
          [settingId]: valueToSet,
        });
      }
    );

    const updateColorCard = this.homey.flow.getActionCard("update-color");
    updateColorCard.registerRunListener(
      async ({ settingId, colorToSet, device }) => {
        await device.updateSettings({
          [settingId]: colorToSet,
        });
      }
    );

    const updateLineSizeCard =
      this.homey.flow.getActionCard("update-line-size");
    updateLineSizeCard.registerRunListener(
      async ({ settingId, lineSizeToSet, device }) => {
        await device.updateSettings({
          [settingId]: lineSizeToSet,
        });
      }
    );
  }

  async onPair(session: Driver.PairSession) {
    this.log("onPair");

    let dataFromLogin: { username: string; password: string };

    session.setHandler("login", async (data) => {
      this.log("login!");

      try {
        await fetchDevice(data.username, data.password);
        dataFromLogin = data;
        this.log("Login succeeded");

        return true;
      } catch (error) {
        this.log(`Failed -> ${JSON.stringify(error)}`);
        return false;
      }
    });

    session.setHandler("list_devices", async () => {
      const tidbytDevice = await fetchDevice(
        dataFromLogin.username,
        dataFromLogin.password
      );
      this.log("🔋 ~ session.setHandler ~ tidbytDevices:", tidbytDevice);

      const devices = [
        {
          name: `Messages on ${tidbytDevice.displayName}`,
          data: {
            id: tidbytDevice.id,
            apiToken: dataFromLogin.password,
          },
        },
      ];

      return devices;
    });
  }
};
