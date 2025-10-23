/* eslint-disable node/no-unsupported-features/es-syntax */
import Homey from "homey";
import {
  deleteInstallation,
  installMessagesTidbytApp,
  updateDeviceDetails,
  updateInstallation,
  // eslint-disable-next-line
} from "./api";

export type ConfigType = {
  color1?: string;
  color2?: string;
  color3?: string;
  font1?: string;
  font2?: string;
  font3?: string;
  scroll?: string;
  separator?: string;
  speed?: string;
  text1?: string;
  text2?: string;
  text3?: string;
};

const BOILERPLATE_CONFIG: ConfigType = {
  color1: "#fff",
  color2: "#fff",
  color3: "#fff",
  font1: "tb-8",
  font2: "Dina_r400-6",
  font3: "6x13",
  scroll: "false",
  separator: "false",
  speed: "slow",
  text1: "Homey +",
  text2: "Tidbyt",
  text3: "= AWESOME",
};

module.exports = class TidbytDevice extends Homey.Device {
  async onInit() {
    this.log("TidbytDevice has been initialized");

    this.registerCapabilityListener("dim", async (value) => {
      const deviceData = this.getData();
      const payload = {
        brightness: value > 0 ? String(Math.round(value * 100)) : 1,
      };
      try {
        await updateDeviceDetails(deviceData.id, deviceData.apiToken, payload);
      } catch (error) {
        this.error("🔋 ~ updateValue ~ error:", error);
      }
    });
  }

  updateTimeout: NodeJS.Timeout | null = null; // This will track the timeout for the 5-second delay
  queuedSettings: ConfigType = {}; // Store the queued settings changes

  DEBOUNCE_DELAY = 1000;

  async updateSettings(config: ConfigType, saveSettings: boolean = true) {
    const deviceData = this.getData();
    const installation = await this.getStoreValue("appInstallation");

    this.log("🔋 ~ updateValue ~ config:", config);

    this.queuedSettings = { ...this.queuedSettings, ...config };
    this.log("🔋 ~ updateConfig ~ queuedSettings:", this.queuedSettings);

    // Clear the existing timeout if there's a pending update
    if (this.updateTimeout) {
      clearTimeout(this.updateTimeout);
    }

    // Set a new timeout to apply the settings after x seconds of inactivity
    // eslint-disable-next-line homey-app/global-timers, @typescript-eslint/no-misused-promises
    this.updateTimeout = setTimeout(async () => {
      try {
        const oldSettings = await this.getSettings();
        const newConfig = { ...oldSettings, ...this.queuedSettings };
        await updateInstallation(
          deviceData.id,
          deviceData.apiToken,
          installation.id,
          newConfig
        );

        if (saveSettings) {
          await this.setSettings(newConfig);
        }

        // Reset the queue once the update is done
        this.queuedSettings = {};
      } catch (error) {
        this.error("Error updating config after 5 seconds:", error);
        // Revert to the previous settings if update failed
        await this.setSettings(await this.getSettings());
      }
    }, this.DEBOUNCE_DELAY);
  }

  /**
   * onAdded is called when the user adds the device, called just after pairing.
   */
  async onAdded() {
    this.log("TidbytDevice has been added");
    const deviceData = this.getData();

    const installation = await installMessagesTidbytApp(
      deviceData.id,
      deviceData.apiToken,
      BOILERPLATE_CONFIG
    );

    await this.setStoreValue("appInstallation", installation);
    await this.updateSettings(BOILERPLATE_CONFIG);
  }

  basicSettingsParser = (newSettings: {
    [key: string]: boolean | string | number | undefined | null;
  }) => {
    const parseColor = (
      color: boolean | string | number | undefined | null
    ) => {
      if (typeof color === "string" && color.startsWith("#")) {
        return color;
      }
      return `#${color}`;
    };

    return {
      ...newSettings,
      color1: parseColor(newSettings.color1),
      color2: parseColor(newSettings.color2),
      color3: parseColor(newSettings.color3),
    };
  };

  /**
   * onSettings is called when the user updates the device's settings.
   * @param {object} event the onSettings event data
   * @param {object} event.oldSettings The old settings object
   * @param {object} event.newSettings The new settings object
   * @param {string[]} event.changedKeys An array of keys changed since the previous version
   * @returns {Promise<string|void>} return a custom message that will be displayed
   */
  async onSettings({
    oldSettings,
    newSettings,
    changedKeys,
  }: {
    oldSettings: {
      [key: string]: boolean | string | number | undefined | null;
    };
    newSettings: {
      [key: string]: boolean | string | number | undefined | null;
    };
    changedKeys: string[];
  }): Promise<string | void> {
    const basicParsedSettings = this.basicSettingsParser(newSettings);

    try {
      await this.updateSettings(basicParsedSettings, false);

      return "Settings updated";
    } catch (error) {
      this.error("🔋 ~ updateConfig ~ error:", error);

      // Revert settings
      await this.setSettings(oldSettings);
      return "Failed to update settings";
    }
  }

  /**
   * onRenamed is called when the user updates the device's name.
   * This method can be used this to synchronise the name to the device.
   * @param {string} name The new name
   */
  async onRenamed(name: string) {
    this.log("TidbytDevice was renamed");
  }

  /**
   * onDeleted is called when the user deleted the device.
   */
  async onDeleted() {
    const deviceData = this.getData();
    const installation = await this.getStoreValue("appInstallation");

    try {
      await deleteInstallation(
        deviceData.id,
        deviceData.apiToken,
        installation.id
      );
    } catch (error) {
      this.error("Could not delete device", error);
    }
    this.log("TidbytDevice has been deleted");
  }
};
