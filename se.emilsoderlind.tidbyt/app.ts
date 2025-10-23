"use strict";

import Homey from "homey";

module.exports = class HomeyTidbytAwesome extends Homey.App {
  /**
   * onInit is called when the app is initialized.
   */
  async onInit() {
    this.log("HomeyTidbytAwesome has been initialized");
  }
};
